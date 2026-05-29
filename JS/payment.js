// FILE: JS/payment.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";

const PAYSTACK_PUBLIC_KEY = 'pk_test_c62e1ccb203787ed1a9077507e432999a109e988';

// Fallback staging amount variable configuration
let verificationAmount = parseFloat(localStorage.getItem('verificationAmount')) || 499.00; 

let agentEmail = ""; 
let currentUserId = "";

const firebaseConfig = {
    apiKey: "AIzaSyBfl2svH2fgjsB8pKgVQ6o-hnLYG7hi_Wc",
    authDomain: "lodgemate-c5cd7.firebaseapp.com",
    projectId: "lodgemate-c5cd7",
    storageBucket: "lodgemate-c5cd7.firebasestorage.app",
    messagingSenderId: "615084524424",
    appId: "1:615084524424:web:2d1d12e81ef52d1278703d"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

document.addEventListener("DOMContentLoaded", () => {
    const displayAmount = document.getElementById('displayAmount');
    const payButton = document.getElementById('payButton');
    const cancelButton = document.getElementById('cancelButton');
    const infoButton = document.getElementById('infoButton');

    // Monitor Auth State & Cross-reference Firestore histories
    onAuthStateChanged(auth, async (user) => {
        const displayEmail = document.getElementById('displayEmail');
        
        if (user) {
            agentEmail = user.email;
            currentUserId = user.uid;
            if (displayEmail) displayEmail.innerText = agentEmail;

            try {
                const agentRef = doc(db, "agents", currentUserId);
                const agentSnap = await getDoc(agentRef);

                if (agentSnap.exists()) {
                    const agentData = agentSnap.data();

                    // Check if the 1-minute client window has completely expired
                    const paymentTimestamp = localStorage.getItem('paymentSuccessTime');
                    let timeWindowExpired = true;
                    if (paymentTimestamp) {
                        timeWindowExpired = (Date.now() - parseInt(paymentTimestamp, 10)) >= 60000;
                    }

                    // Strict pricing verification enforcement rule
                    if (agentData.hasPaidBefore === true && timeWindowExpired) {
                        verificationAmount = 1200.00;
                    }
                }
            } catch (err) {
                console.error("Database check failed, using fallback tracking:", err);
            }

            // Render final, safe values to the UI
            updatePaymentUI(displayAmount, payButton);

        } else {
            if (payButton) {
                payButton.disabled = true;
                payButton.innerText = "Please log in to pay";
            }
            alert("No active session found. Redirecting...");
            setTimeout(() => { window.location.href = "sign-up.html"; }, 1500);
        }
    });

    if (payButton) payButton.addEventListener('click', initializePaystackCheckout);
    if (cancelButton) cancelButton.addEventListener('click', handleCancellation);
});

function updatePaymentUI(displayAmount, payButton) {
    if (displayAmount) {
        displayAmount.innerText = `NGN ${verificationAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    if (payButton) {
        payButton.disabled = false;
        payButton.innerHTML = `
            <svg class="btn-svg" viewBox="0 0 24 24">
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
            </svg> Pay NGN ${verificationAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
}

function initializePaystackCheckout() {
    const payButton = document.getElementById('payButton');
    payButton.disabled = true;
    payButton.innerText = "Initializing Checkout...";

    const handler = PaystackPop.setup({
        key: PAYSTACK_PUBLIC_KEY,
        email: agentEmail, 
        amount: Math.round(verificationAmount * 100), 
        currency: 'NGN',
        ref: 'LM-VERIFY-' + Date.now() + '-' + Math.floor(Math.random() * 1000000),
        
        callback: function(response) {
            const agentRef = doc(db, "agents", currentUserId);
            
            setDoc(agentRef, {
                is_verified: true,
                isVerified: true,
                payment_status: "paid",
                payment_ref: response.reference,
                verified_at: serverTimestamp(),
                verificationDate: serverTimestamp(),
                hasPaidBefore: true, 
                verificationInfoCompleted: false 
            }, { merge: true })
            .then(() => {
                localStorage.setItem('paymentSuccessTime', Date.now().toString());
                localStorage.removeItem('verificationAmount');
                
                alert('✅ Payment successful!');
                window.location.href = 'verification.html';
            })
            .catch((error) => {
                console.error("Database update failure:", error);
                payButton.disabled = false;
            });
        },
        onClose: function() {
            updatePaymentUI(document.getElementById('displayAmount'), payButton);
        }
    });
    handler.openIframe();
}

function handleCancellation() {
    if(confirm("Cancel transaction?")) { window.location.href = "verification.html"; }
}