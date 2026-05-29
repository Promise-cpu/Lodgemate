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

// Updated South East universities and polytechnics data
const universityData = {
    "ABSU": ["Uturu Main", "Okigwe Campus"],
    "COOU": ["Uli Campus", "Igbariam Campus", "Awka Campus"],
    "EBSU": ["Abakaliki Main", "Presco Campus", "Izzi Campus"],
    "ESUT": ["Agbani Main", "Enugu City", "Parklane Campus"],
    "IMSU": ["Owerri Main", "Orlu Campus", "Okigwe Campus"],
    "FEDPOLYNEK": ["Nekede Main", "Ibagwa Annex"],
    "FEDPOLYOKO": ["Oko Main", "Atani Campus"],
    "FEDPOLYUNWANA": ["Unwana Main"],
    "FUNAI": ["Ebonyi Main", "Presco Campus"],
    "FUTO": ["Owerri Main", "Ogboko Campus"],
    "UNIZIK": ["Awka Main", "Nnewi Campus", "Agulu Campus"],
    "UNN": ["Nsukka Campus", "Enugu Campus", "Ituku-Ozalla"]
};

let localAgentsCache = [];
let currentUniversity = "";

const agentsGrid = document.getElementById('agentsGrid');
const searchInput = document.getElementById('searchInput');
const universitySelect = document.getElementById('universitySelect');
const campusFilter = document.getElementById('campusFilter');
const contentArea = document.getElementById('contentArea');
const header = document.getElementById('header');
const bottomNav = document.getElementById('bottomNav');

// Smart Navbar Auto-Hide on Scroll Setup
let lastScrollTop = 0;
if (contentArea) {
    contentArea.addEventListener('scroll', () => {
        let scrollTop = contentArea.scrollTop;
        
        // Ensure scrolling past a tiny threshold to prevent twitching
        if (Math.abs(lastScrollTop - scrollTop) <= 5) return;

        if (scrollTop > lastScrollTop && scrollTop > 60) {
            // Scrolling down - hide navbars
            header.classList.add('header-hidden');
            if (bottomNav) bottomNav.classList.add('nav-hidden');
        } else {
            // Scrolling up - show navbars
            header.classList.remove('header-hidden');
            if (bottomNav) bottomNav.classList.remove('nav-hidden');
        }
        lastScrollTop = scrollTop;
    });
}

// Load user's selected university from localStorage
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

// Search input handler
searchInput.addEventListener('input', applyCombinedFilters);

// Listen to Firestore agents collection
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
        
        // Search evaluation logic
        let matchesSearch = true;
        if (queryText) {
            const searchWords = queryText.split(/\s+/);
            matchesSearch = searchWords.some(searchWord => {
                return agentName.includes(searchWord);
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
        
        // Use an inline SVG fallback path rather than a FontAwesome string 
        const avatarLayout = imageSource 
            ? `<img src="${imageSource}" alt="${escapeHtml(agent.displayName || 'Agent')}">`
            : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" fill="var(--text-muted)" style="width:20px; height:20px;"><path d="M224 256A128 128 0 1 0 224 0a128 128 0 1 0 0 256zm-45.7 48C79.8 304 0 383.8 0 482.3C0 498.7 13.3 512 29.7 512H418.3c16.4 0 29.7-13.3 29.7-29.7C448 383.8 368.2 304 269.7 304H178.3z"/></svg>`;

        card.innerHTML = `
            <div class="agent-avatar-frame">
                ${avatarLayout}
            </div>
            <div class="agent-details">
                <div class="agent-fullname">${escapeHtml(agent.displayName || 'Unnamed Agent')}</div>
                <div class="agent-subtext">
                    ${escapeHtml(agent.university || 'General')} • ${escapeHtml(agent.campus || 'Main Campus')}
                </div>
            </div>
            <div class="chevron-action">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 512" fill="currentColor" style="width: 10px; height: 10px;"><path d="M310.6 233.4c12.5 12.5 12.5 32.8 0 45.3l-192 192c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L242.7 256 73.4 86.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l192 192z"/></svg>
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

function init() {
    loadUserUniversity();
    listenToCloudAgents();
}

init();