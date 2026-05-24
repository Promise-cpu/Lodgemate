import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getFirestore, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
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

// Complete university data with all campuses
const universityData = {
    "UNN": ["Nsukka Main", "Enugu Campus"],
    "UNIZIK": ["Awka Main", "Nnewi Campus", "Ifite-Ogwari Campus", "Agulu Campus"],
    "COOU": ["Uli", "Igbariam", "Awka Campus"],
    "FUTO": ["Owerri Main"],
    "IMSU": ["Owerri Main", "Orlu Campus"],
    "UNILAG": ["Akoka", "IDI-ARABA"],
    "UI": ["Ibadan Main"],
    "OAU": ["Ile-Ife"],
    "UNIBEN": ["Ugbowo", "Ekenhuan"],
    "UNIELIZADE": ["Ilara-Mokin"]
};

let localAgentsCache = [];
let currentUniversity = "";

const agentsGrid = document.getElementById('agentsGrid');
const searchInput = document.getElementById('searchInput');
const universitySelect = document.getElementById('universitySelect');
const campusFilter = document.getElementById('campusFilter');
const authNav = document.getElementById('authNav');

// Load user's selected university from localStorage (set in index.html)
function loadUserUniversity() {
    const savedUni = localStorage.getItem('userUniversity');
    if (savedUni) {
        currentUniversity = savedUni;
        universitySelect.value = savedUni;
        updateCampusDropdown(savedUni);
    } else {
        currentUniversity = "";
        universitySelect.value = "";
        campusFilter.innerHTML = '<option value="all">Campus</option>';
    }
}

// Update campus dropdown based on selected university
function updateCampusDropdown(university) {
    campusFilter.innerHTML = '<option value="all">Campus</option>';
    if (university && universityData[university]) {
        universityData[university].forEach(campus => {
            const opt = document.createElement('option');
            opt.value = campus;
            opt.textContent = campus;
            campusFilter.appendChild(opt);
        });
        campusFilter.value = "all";
    }
}

// University selection change handler
universitySelect.addEventListener('change', () => {
    const uni = universitySelect.value;
    if (uni) {
        currentUniversity = uni;
        updateCampusDropdown(uni);
        localStorage.setItem('userUniversity', uni);
    } else {
        currentUniversity = "";
        campusFilter.innerHTML = '<option value="all">Campus</option>';
        localStorage.removeItem('userUniversity');
    }
    applyCombinedFilters();
});

// Campus filter change handler
campusFilter.addEventListener('change', applyCombinedFilters);

// Search input handler with improved logic
searchInput.addEventListener('input', applyCombinedFilters);

// Listen to Firestore agents collection (loads data regardless of auth status)
function listenToCloudAgents() {
    onSnapshot(collection(db, "agents"), (snapshot) => {
        localAgentsCache = [];
        snapshot.forEach((doc) => {
            const data = doc.data();
            if (data.status === "verified") {
                localAgentsCache.push({ id: doc.id, ...data });
            }
        });
        applyCombinedFilters();
    }, (error) => {
        console.error("Error loading agents:", error);
        agentsGrid.innerHTML = '<div class="no-results">Error loading agents. Please refresh the page.</div>';
    });
}

// Apply all filters (university, campus, search)
function applyCombinedFilters() {
    const queryText = searchInput.value.toLowerCase().trim();
    const selectedUni = currentUniversity || universitySelect.value;
    const selectedCampus = campusFilter.value;

    const filtered = localAgentsCache.filter(agent => {
        const agentName = (agent.displayName || '').toLowerCase();
        
        // Improved search: exact alphabetical matching from start
        let matchesSearch = true;
        if (queryText) {
            // Split search into words and check if name starts with any search word
            const searchWords = queryText.split(/\s+/);
            matchesSearch = searchWords.some(searchWord => {
                // Check if agent name starts with the search word
                return agentName.startsWith(searchWord);
            });
        }
        
        const matchesUni = !selectedUni || (agent.university === selectedUni);
        const matchesCampus = (selectedCampus === 'all' || selectedCampus === 'Campus') || 
                              (agent.campus === selectedCampus);
        
        return matchesSearch && matchesUni && matchesCampus;
    });

    renderAgents(filtered);
}

// Render agent cards
function renderAgents(list) {
    if (list.length === 0) {
        agentsGrid.innerHTML = '<div class="no-results">No agents found matching your criteria.</div>';
        return;
    }

    agentsGrid.innerHTML = '';
    
    list.forEach(agent => {
        const card = document.createElement('div');
        card.className = 'agent-rectangular-card';
        
        const imageSource = agent.photoURL || null;
        
        const avatarLayout = imageSource 
            ? `<img src="${imageSource}" alt="${escapeHtml(agent.displayName || 'Agent')}">`
            : `<i class="fas fa-user"></i>`;

        card.innerHTML = `
            <div class="agent-avatar-frame">
                ${avatarLayout}
            </div>
            <div class="agent-details">
                <div class="agent-fullname">${escapeHtml(agent.displayName || 'Unnamed Agent')}</div>
                <div class="agent-subtext">
                    <i class="fas fa-graduation-cap" style="color: #818cf8; margin-right: 4px;"></i> 
                    ${escapeHtml(agent.university || 'General')} • ${escapeHtml(agent.campus || 'Main Campus')}
                </div>
            </div>
            <div class="chevron-action">
                <i class="fas fa-chevron-right"></i>
            </div>
        `;
        
        card.onclick = () => {
            window.location.href = `carddisplay.html?id=${agent.id}`;
        };

        agentsGrid.appendChild(card);
    });
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// Auth state handler - only affects the auth button, not agent loading
onAuthStateChanged(auth, (user) => {
    if (user) {
        authNav.href = "account.html";
        authNav.innerHTML = '<i class="fas fa-user-circle"></i><br>Account';
    } else {
        authNav.href = "sign-up.html";
        authNav.innerHTML = '<i class="fas fa-user-plus"></i><br>Agent';
    }
});

function init() {
    loadUserUniversity();
    listenToCloudAgents();
}

init();