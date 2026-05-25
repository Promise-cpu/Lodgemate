// FILE: verification.js

// Get DOM elements
const backBtn = document.getElementById('backBtn');
const paymentBtn = document.getElementById('paymentBtn');

// Go back function
if (backBtn) {
    backBtn.addEventListener('click', () => {
        window.location.href = 'account.html';
    });
}

// Payment button functionality
if (paymentBtn) {
    paymentBtn.addEventListener('click', (e) => {
        e.preventDefault();
        
        // Disable button and show loading state
        paymentBtn.disabled = true;
        const originalText = paymentBtn.innerHTML;
        paymentBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Redirecting...';
        
        // Store verification intent
        localStorage.setItem('verificationIntent', 'true');
        localStorage.setItem('verificationAmount', '499');
        
        // Redirect to payment page
        setTimeout(() => {
            window.location.href = 'payment.html';
        }, 500);
        
        // Fallback - re-enable button if redirect doesn't happen
        setTimeout(() => {
            if (paymentBtn.disabled) {
                paymentBtn.disabled = false;
                paymentBtn.innerHTML = originalText;
            }
        }, 3000);
    });
} else {
    console.error("Payment button not found!");
}

// Optional: Check if user is logged in
// Uncomment and modify based on your auth system
/*
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";

const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    projectId: "YOUR_PROJECT_ID",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.href = 'sign-up.html';
    }
});
*/