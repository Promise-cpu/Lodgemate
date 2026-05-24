import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, sendPasswordResetEmail, verifyPasswordResetCode, confirmPasswordReset } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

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

// Elements
const step1Container = document.getElementById('step1');
const step2Container = document.getElementById('step2');
const requestForm = document.getElementById('requestForm');
const newPasswordForm = document.getElementById('newPasswordForm');
const formTitle = document.getElementById('formTitle');
const formSubtitle = document.getElementById('formSubtitle');
const errorDiv = document.getElementById('resetError');

// Helper functions
function showError(message) {
    if (errorDiv) {
        errorDiv.style.display = "block";
        errorDiv.textContent = message;
    }
}

function clearError() {
    if (errorDiv) {
        errorDiv.style.display = "none";
        errorDiv.textContent = "";
    }
}

// Global Password Visibility Toggle (for when new elements are injected)
document.addEventListener('click', (e) => {
    if (e.target.closest('.toggle-password')) {
        const button = e.target.closest('.toggle-password');
        const targetId = button.getAttribute('data-target');
        const inputField = document.getElementById(targetId);
        if (inputField) {
            inputField.type = inputField.type === 'password' ? 'text' : 'password';
        }
    }
});

// Routing Logic
const urlParams = new URLSearchParams(window.location.search);
const actionCode = urlParams.get('oobCode');

if (!actionCode) {
    if (step1Container) step1Container.style.display = 'block';
    requestForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('resetEmail').value.trim();
        clearError();
        try {
            await sendPasswordResetEmail(auth, email);
            requestForm.innerHTML = `
                <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; padding: 1.25rem; border-radius: 12px; text-align: center; margin-bottom: 1.5rem;">
                    <strong>Check your inbox!</strong><br>Recovery link sent to ${email}.
                </div>`;
        } catch (error) {
            showError(error.message);
        }
    });
} else {
    verifyPasswordResetCode(auth, actionCode).then(() => {
        if (step2Container) step2Container.style.display = 'block';
    }).catch(() => {
        showError("This link has expired or is invalid.");
    });

    newPasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newPass = document.getElementById('newPassword').value;
        const confirmPass = document.getElementById('confirmNewPassword').value;

        if (newPass !== confirmPass) return showError("Passwords do not match.");

        try {
            await confirmPasswordReset(auth, actionCode, newPass);
            newPasswordForm.innerHTML = `
                <div style="background-color: #f0fdf4; color: #166534; padding: 1rem; border-radius: 12px; text-align: center;">
                    Password updated successfully!
                </div>
                <a href="sign-in.html" style="display:block; margin-top:1rem; text-align:center; color:#4f46e5;">Sign In Now</a>`;
        } catch (error) {
            showError(error.message);
        }
    });
}

// Initial icon render
lucide.createIcons();