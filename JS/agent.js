import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-storage.js";
import { getFirestore, doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";

// Firebase Configuration Block
const firebaseConfig = {
  apiKey: "AIzaSyBfl2svH2fgjsB8pKgVQ6o-hnLYG7hi_Wc",
  authDomain: "lodgemate-c5cd7.firebaseapp.com",
  projectId: "lodgemate-c5cd7",
  storageBucket: "lodgemate-c5cd7.firebasestorage.app",
  messagingSenderId: "615084524424",
  appId: "1:615084524424:web:2d1d12e81ef52d1278703d",
  measurementId: "G-077G6FZ4VM"
};

// Initialize Firebase instances
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Dom Element Registry
const fileInput = document.getElementById('fileInput');
const previewImg = document.getElementById('previewImg');
const uploadPlaceholder = document.getElementById('uploadPlaceholder');
const finishBtn = document.getElementById('finishBtn');
const uploadTrigger = document.getElementById('uploadTrigger'); 

// New UI Registries for Campus Matrix
const universitySelect = document.getElementById('universitySelect');
const campusSelect = document.getElementById('campusSelect');
const campusGroup = document.getElementById('campusGroup');

// Database Mapping of Nigerian University Campuses
const campusMap = {
    "UNN": ["Nsukka Campus", "Enugu Campus (UNEC)", "Ituku-Ozalla Campus"],
    "UNIZIK": ["Awka Campus", "Nnewi Campus", "Agulu Campus"],
    "COOU": ["Uli Campus", "Igbariam Campus", "Awka Campus"],
    "FUTO": ["Owerri Main Campus"],
    "IMSU": ["Owerri Main Campus"],
    "UNILAG": ["Akoka Main Campus", "Idi-Araba (Medical)", "Yaba Campus"],
    "UI": ["Ibadan Main Campus"],
    "OAU": ["Ile-Ife Main Campus"],
    "UNIBEN": ["Ugbowo Campus", "Ekenwan Campus"],
    "UNIELIZADE": ["Ilara-Mokin Campus"]
};

// 1. Session Setup Listener
let activeUid = "test_user_id_123";
onAuthStateChanged(auth, (user) => {
    if (user) {
        activeUid = user.uid;
    } else {
        console.warn("No active authenticated user session discovered. Using temporary local fallback profile ID.");
    }
});

// Watch for University dropdown selection updates
universitySelect.addEventListener('change', (e) => {
    const selectedUni = e.target.value;
    const campuses = campusMap[selectedUni] || [];
    
    // Wipe previous drop-down option elements clean
    campusSelect.innerHTML = '';
    
    if (campuses.length > 0) {
        // Hydrate choices dynamically
        campuses.forEach(campus => {
            const option = document.createElement('option');
            option.value = campus;
            option.textContent = campus;
            campusSelect.appendChild(option);
        });
        
        // Remove structural hidden tag layout state safely
        campusGroup.classList.remove('hidden');
    } else {
        campusGroup.classList.add('hidden');
    }
});

// Bridge the isolated script layout context directly back to the DOM element container
uploadTrigger.addEventListener('click', () => {
    fileInput.click();
});

// 2. Image Selection & Local Preview Display Logic
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        if (!file.type.startsWith('image/')) {
            alert('Please select a valid image file');
            fileInput.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            previewImg.src = event.target.result;
            previewImg.style.display = 'block';
            uploadPlaceholder.style.display = 'none';
        };
        reader.readAsDataURL(file);
    }
});

// 3. Form Submission Handling with Fixed Live Stream Engine
finishBtn.addEventListener('click', async (e) => {
    e.preventDefault(); 

    const file = fileInput.files[0];
    if (!file) return alert("Please upload a profile photo before submitting!");

    // Capture input parameters safely
    const displayName = document.getElementById('displayName').value.trim();
    const university = universitySelect.value;
    const campus = campusSelect.value;
    const whatsapp = document.getElementById('whatsapp').value.trim();
    const phoneCall = document.getElementById('phoneCall').value.trim();
    const description = document.getElementById('description').value.trim();

    // Field check validation logic
    if (!university || !campus) {
        return alert("Please pick your associated University and Campus location.");
    }
    if (!whatsapp || !phoneCall) {
        return alert("Please fill out your WhatsApp Number and Phone Call Number.");
    }

    // Give visual upload feedback state to user
    finishBtn.disabled = true;
    finishBtn.textContent = "Uploading Data directly to Live Feed...";

    try {
        // Appends timestamp to prevent cache collision bugs
        const storageRef = ref(storage, `agents/${activeUid}/profile_${Date.now()}.jpg`);
        
        // Stream raw bytes up to Storage Bucket target location
        const uploadSnapshot = await uploadBytes(storageRef, file);
        
        // Grab live download link location path string from storage
        const photoURL = await getDownloadURL(uploadSnapshot.ref);

        // Map data directly into Firestore.
        await setDoc(doc(db, "agents", activeUid), {
            whatsapp: whatsapp,
            phoneCall: phoneCall,
            description: description,
            displayName: displayName || "Anonymous Agent", 
            university: university, // Added column string target reference
            campus: campus,         // Added column string target reference
            photoURL: photoURL,
            status: "verified", // Forces matching UI components to display it immediately on home.html
            createdAt: serverTimestamp() // Clean database execution tracking strategy
        });

        alert("Registration Successful! Redirecting to look at your live homepage card...");
        window.location.href = 'home.html'; 

    } catch (error) {
        console.error("Upload process error logging: ", error);
        alert("Registration failed: " + error.message);
        
        // Restore button state functionality if transaction gets blocked mid-stream
        finishBtn.disabled = false;
        finishBtn.textContent = "Complete Registration";
    }
});