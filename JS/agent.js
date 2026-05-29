import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-storage.js";
import { getFirestore, doc, setDoc, getDoc, serverTimestamp, deleteDoc } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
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
const deleteAccountBtn = document.getElementById('deleteAccountBtn');

// New UI Registries for Campus Matrix
const universitySelect = document.getElementById('universitySelect');
const campusSelect = document.getElementById('campusSelect');
const campusGroup = document.getElementById('campusGroup');

// Cropper variables
let cropper = null;
let currentFile = null;
let existingPhotoURL = null;
let existingPhotoRef = null;

// Database Mapping of South East Nigerian State and Federal Universities with all campuses (Alphabetically arranged)
const campusMap = {
    // State Universities (Alphabetical)
    "ABSU": ["Uturu Main Campus", "Okigwe Campus"],
    "COOU": ["Uli Campus", "Igbariam Campus", "Awka Campus"],
    "EBSU": ["Abakaliki Main Campus", "Presco Campus", "Izzi Campus"],
    "ESUT": ["Agbani Main Campus", "Enugu City Campus (ESUT Business School)", "Parklane Campus (College of Medicine)"],
    "IMSU": ["Owerri Main Campus", "Orlu Campus", "Okigwe Campus"],
    
    // Federal Universities (Alphabetical)
    "FEDPOLYNEK": ["Nekede Main Campus", "Ibagwa Annex"],
    "FEDPOLYOKO": ["Oko Main Campus", "Atani Campus"],
    "FEDPOLYUNWANA": ["Unwana Main Campus"],
    "FUNAI": ["Ebonyi Main Campus", "Presco Campus"],
    "FUTO": ["Owerri Main Campus", "Ogboko Campus (Teaching Hospital)"],
    "NAU": ["Awka Main Campus", "Nnewi Campus", "Agulu Campus"],
    "UNN": ["Nsukka Campus (Main)", "Enugu Campus (UNEC)", "Ituku-Ozalla Campus (College of Medicine)"]
};

// Populate university dropdown - Only State and Federal Universities (Alphabetically arranged)
const populateUniversities = () => {
    const universities = {
        "ABSU": "Abia State University",
        "COOU": "Chukwuemeka Odumegwu Ojukwu University",
        "EBSU": "Ebonyi State University",
        "ESUT": "Enugu State University of Science and Technology",
        "IMSU": "Imo State University",
        "FEDPOLYNEK": "Federal Polytechnic, Nekede",
        "FEDPOLYOKO": "Federal Polytechnic, Oko",
        "FEDPOLYUNWANA": "Federal Polytechnic, Unwana",
        "FUNAI": "Federal University, Ndufu-Alike",
        "FUTO": "Federal University of Technology, Owerri",
        "NAU": "Nnamdi Azikiwe University, Awka",
        "UNN": "University of Nigeria, Nsukka"
    };
    
    // Sort universities alphabetically by their display name
    const sortedUniversities = Object.entries(universities).sort((a, b) => {
        return a[1].localeCompare(b[1]);
    });
    
    for (const [key, value] of sortedUniversities) {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = value;
        universitySelect.appendChild(option);
    }
};

// Load existing agent data
const loadExistingData = async (uid) => {
    try {
        const agentDoc = await getDoc(doc(db, "agents", uid));
        if (agentDoc.exists()) {
            const data = agentDoc.data();
            
            // Populate form fields
            if (data.displayName) document.getElementById('displayName').value = data.displayName;
            if (data.university) {
                universitySelect.value = data.university;
                // Trigger campus population
                const event = new Event('change');
                universitySelect.dispatchEvent(event);
                
                // Wait for campuses to populate then set value
                setTimeout(() => {
                    if (data.campus) campusSelect.value = data.campus;
                }, 100);
            }
            if (data.whatsapp) document.getElementById('whatsapp').value = data.whatsapp;
            if (data.phoneCall) document.getElementById('phoneCall').value = data.phoneCall;
            if (data.description) document.getElementById('description').value = data.description;
            
            // Load existing photo
            if (data.photoURL) {
                existingPhotoURL = data.photoURL;
                previewImg.src = data.photoURL;
                previewImg.style.display = 'block';
                uploadPlaceholder.style.display = 'none';
                
                // Extract storage reference from URL
                const urlParts = data.photoURL.split('/');
                const fileName = urlParts[urlParts.length - 1].split('?')[0];
                existingPhotoRef = ref(storage, `agents/${uid}/${fileName}`);
            }
            
            // Change button text to "Update Profile"
            finishBtn.textContent = "Update Profile";
            deleteAccountBtn.style.display = "block";
        } else {
            finishBtn.textContent = "Complete Registration";
            deleteAccountBtn.style.display = "none";
        }
    } catch (error) {
        console.error("Error loading existing data:", error);
    }
};

// Crop image function
const cropImage = (file) => {
    return new Promise((resolve, reject) => {
        const modal = document.getElementById('cropperModal');
        const overlay = document.getElementById('overlay');
        const cropperImage = document.getElementById('cropperImage');
        const reader = new FileReader();
        
        reader.onload = (e) => {
            cropperImage.src = e.target.result;
            modal.style.display = 'flex';
            overlay.style.display = 'block';
            
            if (cropper) cropper.destroy();
            cropper = new Cropper(cropperImage, {
                aspectRatio: 1,
                viewMode: 1,
                autoCropArea: 1,
                movable: true,
                zoomable: true,
                rotatable: false,
                scalable: true
            });
        };
        
        reader.readAsDataURL(file);
        
        const confirmCrop = () => {
            if (cropper) {
                const canvas = cropper.getCroppedCanvas({
                    width: 500,
                    height: 500
                });
                canvas.toBlob((blob) => {
                    const croppedFile = new File([blob], file.name, { type: 'image/jpeg' });
                    modal.style.display = 'none';
                    overlay.style.display = 'none';
                    cropper.destroy();
                    cropper = null;
                    resolve(croppedFile);
                }, 'image/jpeg', 0.9);
            }
        };
        
        const cancelCrop = () => {
            modal.style.display = 'none';
            overlay.style.display = 'none';
            if (cropper) {
                cropper.destroy();
                cropper = null;
            }
            reject(new Error('Crop cancelled'));
        };
        
        document.getElementById('cropConfirmBtn').onclick = confirmCrop;
        document.getElementById('cropCancelBtn').onclick = cancelCrop;
    });
};

// Show/hide loading spinner
const showLoading = (show) => {
    const spinner = document.getElementById('loadingSpinner');
    const overlay = document.getElementById('overlay');
    if (show) {
        spinner.style.display = 'block';
        overlay.style.display = 'block';
    } else {
        spinner.style.display = 'none';
        overlay.style.display = 'none';
    }
};

// Delete existing photo from storage
const deleteExistingPhoto = async (uid) => {
    if (existingPhotoRef) {
        try {
            await deleteObject(existingPhotoRef);
        } catch (error) {
            console.error("Error deleting old photo:", error);
        }
    }
};

// Session Setup Listener
let activeUid = "test_user_id_123";
onAuthStateChanged(auth, async (user) => {
    if (user) {
        activeUid = user.uid;
        await loadExistingData(activeUid);
    } else {
        console.warn("No active authenticated user session discovered. Redirecting to login...");
        window.location.href = 'login.html';
    }
});

// Populate universities on load
populateUniversities();

// Watch for University dropdown selection updates
universitySelect.addEventListener('change', (e) => {
    const selectedUni = e.target.value;
    const campuses = campusMap[selectedUni] || [];
    
    campusSelect.innerHTML = '';
    
    if (campuses.length > 0) {
        campuses.forEach(campus => {
            const option = document.createElement('option');
            option.value = campus;
            option.textContent = campus;
            campusSelect.appendChild(option);
        });
        campusGroup.classList.remove('hidden');
    } else {
        campusGroup.classList.add('hidden');
    }
});

// Trigger file upload
uploadTrigger.addEventListener('click', () => {
    fileInput.click();
});

// Image Selection & Cropping
fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
        if (!file.type.startsWith('image/')) {
            alert('Please select a valid image file');
            fileInput.value = '';
            return;
        }
        
        try {
            showLoading(true);
            currentFile = await cropImage(file);
            
            // Show preview
            const reader = new FileReader();
            reader.onload = (event) => {
                previewImg.src = event.target.result;
                previewImg.style.display = 'block';
                uploadPlaceholder.style.display = 'none';
            };
            reader.readAsDataURL(currentFile);
            showLoading(false);
        } catch (error) {
            showLoading(false);
            if (error.message !== 'Crop cancelled') {
                alert('Error processing image: ' + error.message);
            }
            fileInput.value = '';
        }
    }
});

// Form Submission Handling
finishBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    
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
    if (!displayName) {
        return alert("Please enter your Public Display Name.");
    }
    
    showLoading(true);
    finishBtn.disabled = true;
    const originalText = finishBtn.textContent;
    finishBtn.textContent = "Processing...";
    
    try {
        let photoURL = existingPhotoURL;
        
        // Upload new photo if selected
        if (currentFile) {
            // Delete old photo if exists
            await deleteExistingPhoto(activeUid);
            
            const timestamp = Date.now();
            const storageRef = ref(storage, `agents/${activeUid}/profile_${timestamp}.jpg`);
            const uploadSnapshot = await uploadBytes(storageRef, currentFile);
            photoURL = await getDownloadURL(uploadSnapshot.ref);
            
            // Update reference for future deletes
            existingPhotoRef = storageRef;
            currentFile = null;
        }
        
        // Prepare data for Firestore
        const agentData = {
            whatsapp: whatsapp,
            phoneCall: phoneCall,
            description: description,
            displayName: displayName || "Anonymous Agent",
            university: university,
            campus: campus,
            photoURL: photoURL || "",
            status: "verified",
            updatedAt: serverTimestamp()
        };
        
        // Add createdAt only if new document
        const agentDoc = await getDoc(doc(db, "agents", activeUid));
        if (!agentDoc.exists()) {
            agentData.createdAt = serverTimestamp();
        }
        
        await setDoc(doc(db, "agents", activeUid), agentData);
        
        showLoading(false);
        alert("Profile saved successfully!");
        window.location.href = 'home.html';
        
    } catch (error) {
        console.error("Upload process error logging: ", error);
        showLoading(false);
        alert("Registration failed: " + error.message);
        finishBtn.disabled = false;
        finishBtn.textContent = originalText;
    }
});

// Delete Account Functionality
deleteAccountBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    
    const confirmDelete = confirm("Are you sure you want to delete your agent profile? This action cannot be undone.");
    if (!confirmDelete) return;
    
    showLoading(true);
    
    try {
        // Delete photo from storage
        await deleteExistingPhoto(activeUid);
        
        // Delete Firestore document
        await deleteDoc(doc(db, "agents", activeUid));
        
        showLoading(false);
        alert("Your profile has been deleted successfully.");
        window.location.href = 'home.html';
    } catch (error) {
        console.error("Error deleting profile:", error);
        showLoading(false);
        alert("Error deleting profile: " + error.message);
    }
});