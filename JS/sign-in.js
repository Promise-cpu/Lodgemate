// ============================================================================
// PAGE CONTROLLER MODULE: sign-in.js
// Description: Handles password visibility toggles and Firebase logins.
// ============================================================================

// Moving back up one level out of /JS directory to grab the core script config safely
import { auth } from "../firebase.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// Native eye vector assets for stable rendering (zero network dependencies)
const EYE_OPEN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EYE_CLOSED_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`;

const togglePasswordBtn = document.getElementById('togglePasswordBtn');
const passwordInput = document.getElementById('password');

// Build eye toggle interface cleanly on document load
if (togglePasswordBtn && passwordInput) {
    togglePasswordBtn.innerHTML = EYE_OPEN_SVG;

    togglePasswordBtn.addEventListener('click', function (e) {
        e.preventDefault(); // Stop accidental target page behavior
        
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            this.innerHTML = EYE_CLOSED_SVG;
        } else {
            passwordInput.type = 'password';
            this.innerHTML = EYE_OPEN_SVG;
        }
    });
}

// Form Submission login processing workflow
const loginForm = document.getElementById('loginForm');
const errorDiv = document.getElementById('loginError');

if (loginForm) {
    loginForm.addEventListener('submit', async function (e) {
        e.preventDefault(); 

        if (errorDiv) {
            errorDiv.style.display = "none";
            errorDiv.textContent = "";
        }

        const emailInput = document.getElementById('email');
        
        if (!emailInput || !passwordInput) {
            if (errorDiv) {
                errorDiv.textContent = "Required input elements are missing from the page layout.";
                errorDiv.style.display = "block";
            }
            return;
        }

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            console.log("Logged In Successfully:", userCredential.user.email);
            
            // Advance authenticated user straight to the active dashboard
            window.location.href = "home.html";
        } catch (error) {
            console.error("Firebase Login Error Code:", error.code);
            
            if (errorDiv) {
                errorDiv.style.display = "block";
                
                // Unified user error strings to prevent directory probing attacks
                switch (error.code) {
                    case 'auth/user-not-found':
                    case 'auth/wrong-password':
                    case 'auth/invalid-credential':
                        errorDiv.textContent = "Invalid email address or password combination.";
                        break;
                    case 'auth/invalid-email':
                        errorDiv.textContent = "Please input a valid email address style layout.";
                        break;
                    case 'auth/too-many-requests':
                        errorDiv.textContent = "Access temporarily blocked due to multiple failed login attempts. Try resetting your password.";
                        break;
                    default:
                        errorDiv.textContent = error.message.replace("Firebase: ", "");
                }
            }
        }
    });
}