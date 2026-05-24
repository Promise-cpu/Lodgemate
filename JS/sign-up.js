import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBfl2svH2fgjsB8pKgVQ6o-hnLYG7hi_Wc",
  authDomain: "lodgemate-c5cd7.firebaseapp.com",
  projectId: "lodgemate-c5cd7",
  storageBucket: "lodgemate-c5cd7.firebasestorage.app",
  messagingSenderId: "615084524424",
  appId: "1:615084524424:web:2d1d12e81ef52d1278703d",
  measurementId: "G-077G6FZ4VM"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Toggle Password Visibility Logic
document.querySelectorAll('.toggle-password').forEach(button => {
    button.addEventListener('click', () => {
        const input = document.getElementById(button.getAttribute('data-target'));
        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';
    });
});

const signupForm = document.getElementById('signupForm');
const errorDisplay = document.getElementById('signupError');

function showAlert(message, type = 'error') {
    errorDisplay.innerText = message;
    errorDisplay.style.display = 'block';
    errorDisplay.style.backgroundColor = type === 'success' ? '#ecfdf5' : '#fef2f2';
    errorDisplay.style.color = type === 'success' ? '#065f46' : '#991b1b';
}

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (password !== confirmPassword) {
        showAlert('Passwords do not match.');
        return;
    }

    try {
        await createUserWithEmailAndPassword(auth, email, password);
        showAlert('Account created successfully!', 'success');
        setTimeout(() => { window.location.href = 'home.html'; }, 2000);
    } catch (error) {
        // Handle specific Firebase errors
        if (error.code === 'auth/email-already-in-use') {
            showAlert('This email is already registered. Please sign in instead.');
        } else if (error.code === 'auth/invalid-email') {
            showAlert('Please enter a valid email address.');
        } else if (error.code === 'auth/weak-password') {
            showAlert('Password should be at least 6 characters.');
        } else {
            showAlert('Error: ' + error.message);
        }
    }
});

// Initialize Lucide icons
lucide.createIcons();