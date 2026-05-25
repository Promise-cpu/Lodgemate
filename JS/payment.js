// FILE: payment.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getFirestore, doc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";

// 1. Configuration Variables
const PAYSTACK_PUBLIC_KEY = 'pk_live_9ea11df3fc62d5ccce55d700b7cb78fd9d1c70c9';
const verificationAmount = 100.00;  // Changed from 499 to 100
let agentEmail = ""; 
let currentUserId = "";

// Initialize Firebase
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
const db = getFirestore(app);
const auth = getAuth(app);

// 2. Initialize Page Elements & Firebase Auth Listener
document.addEventListener("DOMContentLoaded", () => {
    // Setup initial price elements on the page
    const displayAmount = document.getElementById('displayAmount');
    const payButton = document.getElementById('payButton');
    const cancelButton = document.getElementById('cancelButton');
    
    if (displayAmount) {
        displayAmount.innerText = `NGN ${verificationAmount.toFixed(2)}`;
    }
    if (payButton) {
        payButton.innerText = `Pay NGN ${verificationAmount.toFixed(2)}`;
    }
    
    // Attach event listeners to buttons
    if (payButton) {
        payButton.addEventListener('click', initializePaystackCheckout);
    }
    if (cancelButton) {
        cancelButton.addEventListener('click', handleCancellation);
    }

    // Monitor the live Firebase Authentication state
    onAuthStateChanged(auth, (user) => {
        const displayEmail = document.getElementById('displayEmail');
        const payButton = document.getElementById('payButton');
        
        if (user) {
            // Agent is logged in successfully
            agentEmail = user.email;
            currentUserId = user.uid;
            
            // Display their account email dynamically
            if (displayEmail) {
                displayEmail.innerText = agentEmail;
            }
            
            // Activate the pay button now that user context is verified
            if (payButton) {
                payButton.disabled = false;
            }
        } else {
            // No active agent login session found
            if (displayEmail) {
                displayEmail.innerText = "Not logged in";
            }
            if (payButton) {
                payButton.disabled = true;
                payButton.innerText = "Please log in to pay";
            }
            
            alert("No active session found. Redirecting to login...");
            setTimeout(() => {
                window.location.href = "sign-up.html";
            }, 1500);
        }
    });
});

// 3. Primary Checkout Functionality
function initializePaystackCheckout() {
    if (!agentEmail || !currentUserId) {
        alert("Authentication data is still loading. Please wait a moment.");
        return;
    }

    const payButton = document.getElementById('payButton');
    payButton.disabled = true;
    payButton.innerText = "Initializing Checkout...";

    // Initialize the Paystack Inline Pop Frame
    const handler = PaystackPop.setup({
        key: PAYSTACK_PUBLIC_KEY,
        email: agentEmail, 
        amount: Math.round(verificationAmount * 100), // Converts to kobo: 100 * 100 = 10000 kobo = ₦100
        currency: 'NGN',
        ref: 'LM-VERIFY-' + Date.now() + '-' + Math.floor(Math.random() * 1000000),
        
        callback: function(response) {
            payButton.innerText = "Updating profile...";
            
            // Update the specific logged-in user's document in Firestore
            const agentRef = doc(db, "agents", currentUserId);
            
            updateDoc(agentRef, {
                is_verified: true,
                isVerified: true,
                payment_status: "paid",
                payment_ref: response.reference,
                verified_at: serverTimestamp(),
                verificationDate: serverTimestamp()
            })
            .then(() => {
                alert('✅ Verification complete! Your account is now verified. Welcome to LodgeMate Premium!');
                // Redirect back to account page
                window.location.href = "account.html";
            })
            .catch((error) => {
                console.error("Error updating verification status in database: ", error);
                alert("⚠️ Payment was successful, but profile update failed. Please contact LodgeMate support with your Reference ID: " + response.reference);
                payButton.disabled = false;
                payButton.innerText = "Retry Update";
            });
        },
        onClose: function() {
            // Handles user exiting the paystack screen frame mid-transaction
            payButton.disabled = false;
            payButton.innerText = `Pay NGN ${verificationAmount.toFixed(2)}`;
        }
    });

    handler.openIframe();
}

function handleCancellation() {
    if(confirm("Cancel current verification payment transaction?")) {
        window.location.href = "verification.html";
    }
}