import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getAuth, signOut, deleteUser, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { toggleTheme } from './theme.js';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBfl2svH2fgjsB8pKgVQ6o-hnLYG7hi_Wc",
  authDomain: "lodgemate-c5cd7.firebaseapp.com",
  projectId: "lodgemate-c5cd7",
  storageBucket: "lodgemate-c5cd7.firebasestorage.app",
  messagingSenderId: "615084524424",
  appId: "1:615084524424:web:2d1d12e81ef52d1278703d",
  measurementId: "G-077G6FZ4VM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const userNameEl = document.getElementById("userName");

// Theme Toggle Button Event Listener
document.getElementById('themeToggleBtn').addEventListener('click', () => {
    toggleTheme();
});

// Monitor Auth State & Sync Shared Bottom Nav System
onAuthStateChanged(auth, async (user) => {
    // Dynamic bottom nav links (Injected by navigation.js)
    const authNav = document.getElementById('authNav');
    const authLabel = document.getElementById('authLabel');
    const iconLoggedIn = document.getElementById('icon-logged-in');
    const iconLoggedOut = document.getElementById('icon-logged-out');

    if (user) {
        // 1. Keep dynamic tab values matched and active on account screen
        if (authNav) authNav.href = "account.html";
        if (authLabel) authLabel.textContent = "Account";
        if (iconLoggedIn) iconLoggedIn.style.display = "inline-block";
        if (iconLoggedOut) iconLoggedOut.style.display = "none";

        try {
            // Fetch user display name from Firestore collection 'users'
            const userDocRef = doc(db, "users", user.uid);
            const userDoc = await getDoc(userDocRef);
            
            if (userDoc.exists() && userDoc.data().fullName) {
                userNameEl.textContent = userDoc.data().fullName;
            } else {
                // Fallback to email or native displayName if Firestore field is empty
                userNameEl.textContent = user.displayName || user.email;
            }
        } catch (error) {
            console.error("Error fetching user data:", error);
            userNameEl.textContent = user.email; 
        }
    } else {
        // 2. Adjust navigation labels and break session to sign up if logged out
        if (authNav) authNav.href = "sign-up.html";
        if (authLabel) authLabel.textContent = "Agent";
        if (iconLoggedIn) iconLoggedIn.style.display = "none";
        if (iconLoggedOut) iconLoggedOut.style.display = "inline-block";

        window.location.href = "sign-up.html";
    }
});

// Sign Out System
document.getElementById("signOutBtn").onclick = async () => {
    try {
        await signOut(auth);
        window.location.href = "sign-up.html";
    } catch (error) {
        alert("Error signing out. Please try again.");
        console.error(error);
    }
};

// Permanent Account Deletion
document.getElementById("deleteAccountBtn").onclick = async () => {
    if (confirm("Are you sure? This action is permanent and cannot be undone.")) {
        const user = auth.currentUser;
        if (user) {
            try {
                await deleteUser(user);
                window.location.href = "sign-up.html";
            } catch (error) {
                console.error("Deletion error:", error);
                // Firebase forces a recent login session for security-sensitive operations like account deletion
                if (error.code === 'auth/requires-recent-login') {
                    alert("Security Check: Please log out and log back in before deleting your account.");
                } else {
                    alert("Error: " + error.message);
                }
            }
        }
    }
};