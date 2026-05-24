// carddisplay.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";

// Firebase Configuration (same as agent.js)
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
const db = getFirestore(app);
const auth = getAuth(app);

// DOM Elements
const profileAvatar = document.getElementById('profileAvatar');
const agentNameEl = document.getElementById('agentName');
const locationTextSpan = document.getElementById('locationText');
const agentDescriptionEl = document.getElementById('agentDescription');

// Contact Action Elements
const contactBtn = document.getElementById('contactBtn');
const modalOverlay = document.getElementById('modalOverlay');
const actionSheet = document.getElementById('actionSheet');
const whatsappLink = document.getElementById('whatsappLink');
const callLink = document.getElementById('callLink');
const inAppChatBtn = document.getElementById('inAppChatBtn');
const closeSheetBtn = document.getElementById('closeSheetBtn');

// Store agent data for contact functions
let currentAgentData = {
    whatsapp: '',
    phoneCall: '',
    displayName: ''
};

// Helper: Extract URL parameter
function getUrlParameter(name) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
}

// Helper: Format phone number for WhatsApp (remove non-digits, ensure international format)
function formatWhatsAppNumber(number) {
    let cleaned = number.replace(/\D/g, '');
    // If number starts with 0, replace with 234 (Nigeria code)
    if (cleaned.startsWith('0')) {
        cleaned = '234' + cleaned.substring(1);
    }
    // If number starts with 234, keep as is
    // If number has neither, assume it's local and add 234
    if (!cleaned.startsWith('234') && cleaned.length === 10) {
        cleaned = '234' + cleaned;
    }
    return cleaned;
}

// Helper: Format phone number for calling (keep as is for tel: link)
function formatCallNumber(number) {
    // Remove spaces and special chars, keep digits and plus
    let cleaned = number.replace(/\s/g, '');
    if (!cleaned.startsWith('+') && !cleaned.startsWith('0') && cleaned.length === 10) {
        cleaned = '0' + cleaned;
    }
    return cleaned;
}

// Load agent data from Firestore
async function loadAgentProfile(agentId) {
    if (!agentId) {
        agentNameEl.textContent = 'Invalid Agent';
        agentDescriptionEl.textContent = 'Agent information not available.';
        locationTextSpan.textContent = 'Unknown Campus';
        return;
    }

    try {
        const agentRef = doc(db, "agents", agentId);
        const agentSnap = await getDoc(agentRef);

        if (agentSnap.exists()) {
            const data = agentSnap.data();
            
            // Store for contact actions
            currentAgentData = {
                whatsapp: data.whatsapp || '',
                phoneCall: data.phoneCall || '',
                displayName: data.displayName || 'Agent'
            };
            
            // Display Name
            agentNameEl.textContent = data.displayName || 'Anonymous Agent';
            
            // Campus / Location Display
            const campus = data.campus || '';
            const university = data.university || '';
            if (campus && university) {
                locationTextSpan.textContent = `${campus}, ${university}`;
            } else if (campus) {
                locationTextSpan.textContent = campus;
            } else if (university) {
                locationTextSpan.textContent = university;
            } else {
                locationTextSpan.textContent = 'Campus not specified';
            }
            
            // Work Description
            agentDescriptionEl.textContent = data.description || 'No description provided by this agent.';
            
            // Profile Image
            if (data.photoURL) {
                // Clear default icon, add image
                profileAvatar.innerHTML = '';
                const img = document.createElement('img');
                img.src = data.photoURL;
                img.alt = data.displayName || 'Agent';
                img.style.width = '100%';
                img.style.height = '100%';
                img.style.objectFit = 'cover';
                profileAvatar.appendChild(img);
            } else {
                // Keep default icon
                profileAvatar.innerHTML = '<i class="fas fa-user"></i>';
            }
        } else {
            agentNameEl.textContent = 'Agent Not Found';
            agentDescriptionEl.textContent = 'The requested agent profile does not exist.';
            locationTextSpan.textContent = 'Unknown';
            profileAvatar.innerHTML = '<i class="fas fa-user"></i>';
        }
    } catch (error) {
        console.error("Error loading agent profile:", error);
        agentNameEl.textContent = 'Error Loading Profile';
        agentDescriptionEl.textContent = 'Unable to load agent information. Please try again later.';
        locationTextSpan.textContent = 'Error';
        profileAvatar.innerHTML = '<i class="fas fa-user"></i>';
    }
}

// Action Sheet Controls
function openActionSheet() {
    modalOverlay.classList.add('active');
    actionSheet.classList.add('active');
}

function closeActionSheet() {
    modalOverlay.classList.remove('active');
    actionSheet.classList.remove('active');
}

// Setup contact action handlers
function setupContactHandlers() {
    // WhatsApp handler
    whatsappLink.addEventListener('click', (e) => {
        e.preventDefault();
        if (currentAgentData.whatsapp) {
            const formattedNumber = formatWhatsAppNumber(currentAgentData.whatsapp);
            const message = encodeURIComponent(`Hello! I'm interested in your lodge listings on Lodgemate.`);
            window.open(`https://wa.me/${formattedNumber}?text=${message}`, '_blank');
        } else {
            alert('WhatsApp number not available for this agent.');
        }
        closeActionSheet();
    });
    
    // Call handler
    callLink.addEventListener('click', (e) => {
        e.preventDefault();
        if (currentAgentData.phoneCall) {
            const formattedNumber = formatCallNumber(currentAgentData.phoneCall);
            window.location.href = `tel:${formattedNumber}`;
        } else {
            alert('Phone number not available for this agent.');
        }
        closeActionSheet();
    });
    
    // In-App Chat handler
    inAppChatBtn.addEventListener('click', () => {
        closeActionSheet();
        // Redirect to chat.html with agent ID in URL
        const agentId = getUrlParameter('id');
        if (agentId) {
            window.location.href = `chat.html?agentId=${agentId}&agentName=${encodeURIComponent(currentAgentData.displayName)}`;
        } else {
            window.location.href = 'chat.html';
        }
    });
    
    // Close sheet handlers
    closeSheetBtn.addEventListener('click', closeActionSheet);
    modalOverlay.addEventListener('click', closeActionSheet);
}

// Initialize page
function init() {
    // Get agent ID from URL parameter
    const agentId = getUrlParameter('id');
    
    if (!agentId) {
        agentNameEl.textContent = 'No Agent Selected';
        agentDescriptionEl.textContent = 'Please select an agent from the home page.';
        locationTextSpan.textContent = 'Unknown';
        profileAvatar.innerHTML = '<i class="fas fa-user"></i>';
        return;
    }
    
    // Load the agent data
    loadAgentProfile(agentId);
    
    // Setup contact button
    contactBtn.addEventListener('click', openActionSheet);
    
    // Setup contact action handlers
    setupContactHandlers();
}

// Wait for auth to be ready (optional, but good practice)
onAuthStateChanged(auth, (user) => {
    // Auth not strictly needed for viewing, but we can proceed regardless
    init();
});