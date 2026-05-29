import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";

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

// DOM Elements
const profileAvatar = document.getElementById('profileAvatar');
const agentNameEl = document.getElementById('agentName');
const locationTextSpan = document.getElementById('locationText');
const agentDescriptionEl = document.getElementById('agentDescription');
const contactBtn = document.getElementById('contactBtn');
const footerContainer = document.getElementById('footerContainer'); // Ensure this matches your HTML
const modalOverlay = document.getElementById('modalOverlay');
const actionSheet = document.getElementById('actionSheet');
const whatsappLink = document.getElementById('whatsappLink');
const callLink = document.getElementById('callLink');
const inAppChatBtn = document.getElementById('inAppChatBtn');
const closeSheetBtn = document.getElementById('closeSheetBtn');

let currentAgentData = { whatsapp: '', phoneCall: '', displayName: '' };

// Helper: Check status
async function isUserVerified(uid) {
    try {
        const userRef = doc(db, "agents", uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
            const data = userSnap.data();
            return data.is_verified === true || data.payment_status === "paid";
        }
        return false;
    } catch (error) {
        return false;
    }
}

// Helper: UI Logic
async function updateContactVisibility(user) {
    // 1. Reset state
    contactBtn.style.display = 'none';
    const existingPrompt = document.querySelector('.verification-prompt');
    if (existingPrompt) existingPrompt.remove();

    // 2. Check status
    const verified = await isUserVerified(user.uid);
    
    if (verified) {
        contactBtn.style.display = 'flex';
    } else {
        const promptDiv = document.createElement('div');
        promptDiv.className = 'verification-prompt';
        promptDiv.style.textAlign = 'center';
        promptDiv.style.padding = '10px';
        promptDiv.innerHTML = `
            <p style="font-size: 0.85rem; color: #64748b; margin-bottom: 5px;">Verify to contact agents</p>
            <a href="verification.html" style="color: #4f46e5; font-weight: 600; text-decoration: none; font-size: 0.9rem;">Verify Now</a>
        `;
        footerContainer.appendChild(promptDiv);
    }
}

// Existing helper functions...
function getUrlParameter(name) { return new URLSearchParams(window.location.search).get(name); }
function formatWhatsAppNumber(number) { let cleaned = number.replace(/\D/g, ''); if (cleaned.startsWith('0')) cleaned = '234' + cleaned.substring(1); return cleaned; }
function formatCallNumber(number) { let cleaned = number.replace(/\s/g, ''); if (!cleaned.startsWith('+') && !cleaned.startsWith('0') && cleaned.length === 10) cleaned = '0' + cleaned; return cleaned; }

async function loadAgentProfile(agentId) {
    if (!agentId) return;
    try {
        const agentSnap = await getDoc(doc(db, "agents", agentId));
        if (agentSnap.exists()) {
            const data = agentSnap.data();
            currentAgentData = { whatsapp: data.whatsapp || '', phoneCall: data.phoneCall || '', displayName: data.displayName || 'Agent' };
            agentNameEl.textContent = data.displayName || 'Anonymous Agent';
            locationTextSpan.textContent = `${data.campus || ''}, ${data.university || ''}`.replace(/^, |, $/g, '') || 'Campus not specified';
            agentDescriptionEl.textContent = data.description || 'No description provided.';
            if (data.photoURL) profileAvatar.innerHTML = `<img src="${data.photoURL}" style="width:100%; height:100%; object-fit:cover;">`;
        }
    } catch (error) { console.error(error); }
}

function openActionSheet() { modalOverlay.classList.add('active'); actionSheet.classList.add('active'); }
function closeActionSheet() { modalOverlay.classList.remove('active'); actionSheet.classList.remove('active'); }

function setupContactHandlers() {
    whatsappLink.onclick = (e) => { e.preventDefault(); if (currentAgentData.whatsapp) window.open(`https://wa.me/${formatWhatsAppNumber(currentAgentData.whatsapp)}?text=Hello!`, '_blank'); closeActionSheet(); };
    callLink.onclick = (e) => { e.preventDefault(); if (currentAgentData.phoneCall) window.location.href = `tel:${formatCallNumber(currentAgentData.phoneCall)}`; closeActionSheet(); };
    inAppChatBtn.onclick = () => { closeActionSheet(); window.location.href = `chat.html?agentId=${getUrlParameter('id')}`; };
    closeSheetBtn.onclick = closeActionSheet;
    modalOverlay.onclick = closeActionSheet;
}

// --- Main Init ---
async function init(user) {
    const agentId = getUrlParameter('id');
    
    // Always handle button visibility
    if (user) {
        await updateContactVisibility(user);
    } else {
        contactBtn.style.display = 'none';
    }

    if (agentId) {
        await loadAgentProfile(agentId);
        contactBtn.removeEventListener('click', openActionSheet); // Prevent duplicate listeners
        contactBtn.addEventListener('click', openActionSheet);
        setupContactHandlers();
    }
}

onAuthStateChanged(auth, (user) => {
    init(user);
});