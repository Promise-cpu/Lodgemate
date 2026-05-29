// FILE: JS/verification.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";

// Initialize Firebase Context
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

const backBtn = document.getElementById('backBtn');
const paymentBtn = document.getElementById('paymentBtn');
const promoBadge = document.getElementById('promoBadge');
const oldPriceText = document.getElementById('oldPriceText');
const currentPriceText = document.getElementById('currentPriceText');
const priceNote = document.getElementById('priceNote');
const priceSection = document.getElementById('priceSection');

let currentAmount = "499"; 

if (backBtn) {
    backBtn.addEventListener('click', () => { window.location.href = 'account.html'; });
}

// Evaluate Authentication State & Payment Records
onAuthStateChanged(auth, async (user) => {
    if (user) {
        try {
            const agentRef = doc(db, "agents", user.uid);
            const agentSnap = await getDoc(agentRef);

            if (agentSnap.exists()) {
                const agentData = agentSnap.data();
                
                // NEW LOGIC: Check if this is a returning user whose verification has expired
                // If they have paid before AND their verification has expired, show standard pricing (₦1,200)
                if (agentData.hasPaidBefore === true) {
                    // Check if verification has expired
                    const verificationExpiry = agentData.verificationExpiry;
                    const currentTime = Date.now();
                    
                    // If expiry exists and has passed, or no expiry timestamp exists (treated as expired)
                    if (!verificationExpiry || currentTime > verificationExpiry) {
                        // Verification has expired - show standard pricing without data pack
                        applyStandardPricing();
                        return;
                    }
                }
            }
        } catch (err) {
            console.error("Error fetching database ledger info:", err);
        }
    }
    
    // Default: First-time users or users with active verification see the data pack
    resetToStarterPricing();
});

function applyStandardPricing() {
    currentAmount = "1200";
    if (currentPriceText) currentPriceText.textContent = "1,200";
    if (promoBadge) promoBadge.style.display = "none";
    if (oldPriceText) oldPriceText.style.display = "none";
    if (priceNote) priceNote.textContent = "Standard tier verification rate";
    
    const existingNotice = document.getElementById('timerNotice');
    if (existingNotice) existingNotice.remove();
}

function resetToStarterPricing() {
    currentAmount = "499";
    if (currentPriceText) currentPriceText.textContent = "499";
    if (promoBadge) promoBadge.style.display = "inline-block";
    if (oldPriceText) oldPriceText.style.display = "inline";
    if (priceNote) priceNote.textContent = "Starter pack promotional rate";
}

function showCountdownNotice(secondsLeft) {
    let noticeBanner = document.getElementById('timerNotice');
    if (!noticeBanner) {
        noticeBanner = document.createElement('div');
        noticeBanner.id = 'timerNotice';
        noticeBanner.style.cssText = `background:#000; color:#fff; font-size:0.75rem; font-weight:600; padding:0.5rem; border-radius:8px; margin-bottom:1rem; text-align:center;`;
        priceSection.insertBefore(noticeBanner, priceSection.firstChild);
    }

    const countdownInterval = setInterval(() => {
        const paymentTimestamp = localStorage.getItem('paymentSuccessTime');
        if (!paymentTimestamp) { clearInterval(countdownInterval); return; }
        
        const timePassed = Date.now() - parseInt(paymentTimestamp, 10);
        const timeLeft = Math.max(0, Math.ceil((60000 - timePassed) / 1000));

        if (timeLeft <= 0) {
            clearInterval(countdownInterval);
            applyStandardPricing();
        } else {
            noticeBanner.textContent = `Starter pack pricing expires in ${timeLeft}s`;
        }
    }, 1000);
    
    noticeBanner.textContent = `Starter pack pricing expires in ${secondsLeft}s`;
}

if (paymentBtn) {
    paymentBtn.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.setItem('verificationAmount', currentAmount);
        window.location.href = 'payment.html';
    });
}