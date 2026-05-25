// FILE: profile.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getAuth, onAuthStateChanged, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-storage.js";

// Firebase Configuration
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
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// DOM Elements
const emailInput = document.getElementById('emailInput');
const editBtn = document.getElementById('editBtn');
const saveBtn = document.getElementById('saveBtn');
const toast = document.getElementById('toast');
const avatarFrame = document.getElementById('avatarFrame');
const cameraOverlay = document.getElementById('cameraOverlay');
const passwordFields = document.getElementById('passwordFields');
const oldPasswordInput = document.getElementById('oldPasswordInput');
const newPasswordInput = document.getElementById('newPasswordInput');

// State variables
let currentUser = null;
let isEditMode = false;
let pendingPhotoFile = null;
let currentPhotoURL = null;

// Show toast notification
function showToast(message, isError = false) {
    toast.textContent = message;
    toast.style.backgroundColor = isError ? 'var(--toast-error-bg, #ef4444)' : 'var(--toast-bg, #1e293b)';
    toast.style.display = 'block';
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

// Load user profile data
async function loadUserProfile(user) {
    try {
        // Set email
        emailInput.value = user.email || '';
        
        // Try to load agent data from Firestore to get profile photo
        const agentRef = doc(db, "agents", user.uid);
        const agentSnap = await getDoc(agentRef);
        
        if (agentSnap.exists()) {
            const agentData = agentSnap.data();
            currentPhotoURL = agentData.photoURL || null;
            
            if (currentPhotoURL) {
                // Display profile photo
                avatarFrame.innerHTML = '';
                const img = document.createElement('img');
                img.src = currentPhotoURL;
                img.alt = 'Profile Photo';
                img.style.width = '100%';
                img.style.height = '100%';
                img.style.objectFit = 'cover';
                avatarFrame.appendChild(img);
            } else {
                // Show default icon
                avatarFrame.innerHTML = '<i class="fas fa-user-circle"></i>';
            }
        } else {
            avatarFrame.innerHTML = '<i class="fas fa-user-circle"></i>';
        }
    } catch (error) {
        console.error("Error loading profile:", error);
    }
}

// Upload profile photo to Firebase Storage
async function uploadProfilePhoto(file) {
    if (!currentUser) return null;
    
    const storageRef = ref(storage, `agents/${currentUser.uid}/profile_${Date.now()}.jpg`);
    const uploadSnapshot = await uploadBytes(storageRef, file);
    const photoURL = await getDownloadURL(uploadSnapshot.ref);
    
    // Update Firestore with new photo URL
    const agentRef = doc(db, "agents", currentUser.uid);
    await updateDoc(agentRef, { photoURL: photoURL });
    
    return photoURL;
}

// Handle photo selection (doesn't save immediately)
cameraOverlay.addEventListener('click', () => {
    if (!currentUser) {
        showToast('Please log in first', true);
        return;
    }
    
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    
    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        if (!file.type.startsWith('image/')) {
            showToast('Please select a valid image file', true);
            return;
        }
        
        // Preview the image immediately
        const reader = new FileReader();
        reader.onload = (event) => {
            avatarFrame.innerHTML = '';
            const img = document.createElement('img');
            img.src = event.target.result;
            img.alt = 'Profile Photo Preview';
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'cover';
            avatarFrame.appendChild(img);
            
            // Store the file for later saving
            pendingPhotoFile = file;
            
            // Enable save button
            saveBtn.disabled = false;
            saveBtn.style.opacity = '1';
            
            showToast('Photo selected. Click Update to save changes.');
        };
        reader.readAsDataURL(file);
    });
    
    fileInput.click();
});

// Toggle edit mode for password
editBtn.addEventListener('click', () => {
    isEditMode = !isEditMode;
    
    if (isEditMode) {
        // Show password fields
        passwordFields.style.display = 'block';
        editBtn.textContent = 'Cancel';
        editBtn.classList.add('cancel');
        
        // Clear inputs
        oldPasswordInput.value = '';
        newPasswordInput.value = '';
        
        // Enable save button
        saveBtn.disabled = false;
        saveBtn.style.opacity = '1';
    } else {
        // Hide password fields
        passwordFields.style.display = 'none';
        editBtn.textContent = 'Edit';
        editBtn.classList.remove('cancel');
        
        // Clear inputs
        oldPasswordInput.value = '';
        newPasswordInput.value = '';
        
        // Check if there's also a pending photo
        if (!pendingPhotoFile) {
            saveBtn.disabled = true;
            saveBtn.style.opacity = '0.5';
        }
    }
});

// Toggle password visibility for all password fields
document.querySelectorAll('.toggle-password').forEach(toggle => {
    toggle.addEventListener('click', () => {
        const targetId = toggle.getAttribute('data-target');
        const targetInput = document.getElementById(targetId);
        if (targetInput) {
            const type = targetInput.getAttribute('type') === 'password' ? 'text' : 'password';
            targetInput.setAttribute('type', type);
            toggle.classList.toggle('fa-eye');
            toggle.classList.toggle('fa-eye-slash');
        }
    });
});

// Save all changes (photo + password)
saveBtn.addEventListener('click', async () => {
    // Check if there are any pending changes
    const hasPhotoChange = pendingPhotoFile !== null;
    const hasPasswordChange = isEditMode && (oldPasswordInput.value.trim() || newPasswordInput.value.trim());
    
    if (!hasPhotoChange && !hasPasswordChange) {
        showToast('No changes to save');
        return;
    }
    
    // Disable save button during update
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<span class="loading-spinner"></span> Saving...';
    
    let photoUpdateSuccess = false;
    let passwordUpdateSuccess = false;
    
    // 1. Handle photo upload if there's a pending photo
    if (hasPhotoChange) {
        try {
            const newPhotoURL = await uploadProfilePhoto(pendingPhotoFile);
            currentPhotoURL = newPhotoURL;
            pendingPhotoFile = null;
            photoUpdateSuccess = true;
            showToast('Profile photo updated!');
        } catch (error) {
            console.error("Error uploading photo:", error);
            showToast('Failed to update profile photo', true);
        }
    }
    
    // 2. Handle password update if in edit mode and fields are filled
    if (hasPasswordChange) {
        const oldPassword = oldPasswordInput.value.trim();
        const newPassword = newPasswordInput.value.trim();
        
        if (!oldPassword || !newPassword) {
            showToast('Please fill in both current and new password fields', true);
        } else if (newPassword.length < 6) {
            showToast('New password must be at least 6 characters', true);
        } else {
            try {
                // Re-authenticate user with old password
                const credential = EmailAuthProvider.credential(
                    currentUser.email,
                    oldPassword
                );
                
                await reauthenticateWithCredential(currentUser, credential);
                
                // Update to new password
                await updatePassword(currentUser, newPassword);
                
                passwordUpdateSuccess = true;
                showToast('Password updated successfully!');
                
                // Exit edit mode
                isEditMode = false;
                passwordFields.style.display = 'none';
                editBtn.textContent = 'Edit';
                editBtn.classList.remove('cancel');
                oldPasswordInput.value = '';
                newPasswordInput.value = '';
                
            } catch (error) {
                console.error("Error updating password:", error);
                
                switch (error.code) {
                    case 'auth/wrong-password':
                        showToast('Current password is incorrect', true);
                        break;
                    case 'auth/weak-password':
                        showToast('New password should be at least 6 characters', true);
                        break;
                    case 'auth/requires-recent-login':
                        showToast('Please log out and log in again to change password', true);
                        break;
                    default:
                        showToast('Failed to update password. Please try again.', true);
                }
            }
        }
    }
    
    // Show overall success message if at least one update succeeded
    if (photoUpdateSuccess || passwordUpdateSuccess) {
        showToast('Profile updated successfully!');
    }
    
    // Reset save button
    saveBtn.innerHTML = 'Update';
    
    // Disable save button if no pending changes
    if (!pendingPhotoFile && !isEditMode) {
        saveBtn.disabled = true;
        saveBtn.style.opacity = '0.5';
    } else {
        saveBtn.disabled = false;
        saveBtn.style.opacity = '1';
    }
});

// Initialize page with auth state
onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUser = user;
        await loadUserProfile(user);
        
        // Initially disable save button
        saveBtn.disabled = true;
        saveBtn.style.opacity = '0.5';
    } else {
        // No user logged in, redirect to login/signup
        showToast('Please log in to access profile', true);
        setTimeout(() => {
            window.location.href = 'sign-up.html';
        }, 2000);
    }
});