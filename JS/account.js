// FILE: JS/account.js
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

// View containers
const guestView     = document.getElementById("guestView");
const signedInView  = document.getElementById("signedInView");

// Signed-in elements
const userNameEl            = document.getElementById("userName");
const themeToggleBtn        = document.getElementById("themeToggleBtn");
const alertContainer        = document.getElementById("verificationAlertContainer");
const getVerifiedBtn        = document.getElementById("getVerifiedBtn");
const getVerifiedContent    = document.getElementById("getVerifiedContent");

// Guest elements
const guestNameEl           = document.getElementById("guestName");
const themeToggleBtnGuest   = document.getElementById("themeToggleBtnGuest");

// ── Helpers ──────────────────────────────────────────────────────────────────

function showGuestView() {
    guestView.classList.remove("hidden");
    signedInView.classList.add("hidden");
}

function showSignedInView() {
    signedInView.classList.remove("hidden");
    guestView.classList.add("hidden");
}

// Read the guest's chosen name from localStorage (set on the index page)
function loadGuestName() {
    const savedName = localStorage.getItem("guestName") || "there";
    if (guestNameEl) guestNameEl.textContent = savedName;
}

// ── Theme toggles (both views share the same toggleTheme function) ────────────

if (themeToggleBtn) {
    themeToggleBtn.addEventListener('change', () => toggleTheme());
}
if (themeToggleBtnGuest) {
    themeToggleBtnGuest.addEventListener('change', () => toggleTheme());
}

// ── Auth State ────────────────────────────────────────────────────────────────

onAuthStateChanged(auth, async (user) => {
    const authNav       = document.getElementById('authNav');
    const authLabel     = document.getElementById('authLabel');
    const iconLoggedIn  = document.getElementById('icon-logged-in');
    const iconLoggedOut = document.getElementById('icon-logged-out');

    if (user) {
        // ── Signed-in user ──
        if (authNav)        authNav.href = "account.html";
        if (authLabel)      authLabel.textContent = "Account";
        if (iconLoggedIn)   iconLoggedIn.style.display  = "inline-block";
        if (iconLoggedOut)  iconLoggedOut.style.display = "none";

        showSignedInView();

        // Fetch display name
        try {
            const userDocRef = doc(db, "users", user.uid);
            const userDoc    = await getDoc(userDocRef);
            
            if (userDoc.exists() && userDoc.data().fullName) {
                userNameEl.textContent = userDoc.data().fullName;
            } else {
                userNameEl.textContent = user.displayName || user.email;
            }
        } catch (error) {
            console.error("Error fetching user data:", error);
            userNameEl.textContent = user.email;
        }

        // ── Verification & Blue Tick Engine ──────────────────────────────────
        try {
            const agentDocRef  = doc(db, "agents", user.uid);
            const agentDocSnap = await getDoc(agentDocRef);

            if (agentDocSnap.exists()) {
                const agentData = agentDocSnap.data();

                // CHECK: If user has already submitted verification info, NEVER show payment success message
                const hasSubmittedVerificationInfo = agentData.hasSubmittedVerificationInfo === true;
                const hasPaidBefore = agentData.hasPaidBefore === true;
                
                // NEW LOGIC: If user has paid at least once, change button to "Renew Monthly Subscription"
                if (hasPaidBefore) {
                    if (getVerifiedContent) {
                        getVerifiedContent.innerHTML = `<i class="fas fa-sync-alt"></i> Renew Monthly Subscription`;
                    }
                } else if (agentData.verificationInfoCompleted === true) {
                    if (getVerifiedContent) {
                        getVerifiedContent.innerHTML = `<i class="fas fa-check-circle"></i> Get Verified`;
                    }
                }
                
                // Show blue tick only if verification is completed
                if (agentData.verificationInfoCompleted === true) {
                    if (getVerifiedBtn && !document.getElementById("blueTickIcon")) {
                        const tickIcon    = document.createElement("i");
                        tickIcon.className = "fa-solid fa-circle-check verification-tick";
                        tickIcon.id        = "blueTickIcon";
                        getVerifiedBtn.appendChild(tickIcon);
                    }
                } else {
                    // Remove blue tick if verification is not completed
                    const existingTick = document.getElementById("blueTickIcon");
                    if (existingTick) existingTick.remove();
                }

                // ONLY show alerts if user has NOT submitted verification info before
                if (!hasSubmittedVerificationInfo) {
                    if (alertContainer) {
                        if (agentData.verificationInfoCompleted === false && agentData.verificationRejectReason) {
                            alertContainer.innerHTML = `
                                <div class="verification-alert reject" onclick="window.location.href='verificationinfo.html'">
                                    <i class="fas fa-exclamation-triangle"></i>
                                    <div>
                                        <strong>ID Update Needed:</strong> ${agentData.verificationRejectReason} Click here to re-upload.
                                    </div>
                                </div>
                            `;
                        } else if (agentData.payment_status === "paid" && agentData.verificationInfoCompleted !== true) {
                            const paymentTimestamp = agentData.verified_at || agentData.verificationDate;
                            
                            if (paymentTimestamp) {
                                const paymentDate    = paymentTimestamp.toDate();
                                const expirationDate = new Date(paymentDate.getTime() + (1 * 60 * 1000));
                                const rightNow       = new Date();
                                const timeDifference = expirationDate - rightNow;
                                
                                if (timeDifference > 0) {
                                    const secondsRemaining = Math.ceil(timeDifference / 1000);
                                    alertContainer.innerHTML = `
                                        <div class="verification-alert warning" onclick="window.location.href='verificationinfo.html'">
                                            <i class="fas fa-hourglass-half"></i>
                                            <div>
                                                <strong>Action Required:</strong> Payment successful! Please submit your identity verification documents within <strong>${secondsRemaining} seconds</strong> before your checkout transaction token expires.
                                            </div>
                                        </div>
                                    `;
                                } else {
                                    alertContainer.innerHTML = ``;
                                }
                            }
                        } else {
                            alertContainer.innerHTML = ``;
                        }
                    }
                } else {
                    // User has already submitted verification info - clear all alerts
                    if (alertContainer) {
                        alertContainer.innerHTML = ``;
                    }
                }
            }
        } catch (err) {
            console.error("Error running verification status engine evaluation: ", err);
        }
        // ─────────────────────────────────────────────────────────────────────

    } else {
        // ── Guest (not signed in) ──
        if (authNav)        authNav.href = "sign-up.html";
        if (authLabel)      authLabel.textContent = "Agent";
        if (iconLoggedIn)   iconLoggedIn.style.display  = "none";
        if (iconLoggedOut)  iconLoggedOut.style.display = "inline-block";

        loadGuestName();
        showGuestView();
        // No redirect — guest is allowed to view this page
    }
});

// ── Signed-in actions ─────────────────────────────────────────────────────────

document.getElementById("signOutBtn").onclick = async () => {
    if (confirm("Are you sure you want to log out?")) {
        try {
            await signOut(auth);
            window.location.href = "sign-up.html";
        } catch (error) {
            alert("Error logging out. Please try again.");
        }
    }
};

document.getElementById("deleteAccountBtn").onclick = async () => {
    if (confirm("Are you sure? This action is permanent and cannot be undone.")) {
        const user = auth.currentUser;
        if (user) {
            try {
                await deleteUser(user);
                window.location.href = "sign-up.html";
            } catch (error) {
                if (error.code === 'auth/requires-recent-login') {
                    alert("Security Check: Please log out and log back in before deleting your account.");
                } else {
                    alert("Error: " + error.message);
                }
            }
        }
    }
};

// ── Modals (shared — both views open the same overlays) ──────────────────────

function openModal(id) {
    document.getElementById(id).style.display = 'flex';
}

// Signed-in modal triggers
const termsBtn   = document.getElementById("termsBtn");
const privacyBtn = document.getElementById("privacyBtn");
if (termsBtn)   termsBtn.onclick   = () => openModal('termsModal');
if (privacyBtn) privacyBtn.onclick = () => openModal('privacyModal');

// Guest modal triggers
const termsBtnGuest   = document.getElementById("termsBtnGuest");
const privacyBtnGuest = document.getElementById("privacyBtnGuest");
if (termsBtnGuest)   termsBtnGuest.onclick   = () => openModal('termsModal');
if (privacyBtnGuest) privacyBtnGuest.onclick = () => openModal('privacyModal');

// Close modals by clicking the backdrop
window.onclick = (event) => {
    const termsModal   = document.getElementById('termsModal');
    const privacyModal = document.getElementById('privacyModal');
    if (event.target === termsModal)   termsModal.style.display   = 'none';
    if (event.target === privacyModal) privacyModal.style.display = 'none';
};