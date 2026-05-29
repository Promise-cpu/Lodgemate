// FILE: JS/verificationinfo.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getFirestore, doc, getDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";

// Initialize Firebase Core Handshake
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

let currentUserId = "";
let base64ImageString = "";

// Initialize Interactive Page Listeners
document.addEventListener("DOMContentLoaded", () => {
    const fileInput = document.getElementById('idFile');
    const previewBox = document.getElementById('previewBox');
    const fileNameDisplay = document.getElementById('fileNameDisplay');
    const verificationForm = document.getElementById('verificationForm');
    const submitBtn = document.getElementById('submitBtn');

    // Handle File Selections and update user interface
    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                if (file.size > 5 * 1024 * 1024) {
                    alert("⚠️ The selected file is too large. Please upload an image smaller than 5MB.");
                    fileInput.value = "";
                    if (previewBox) previewBox.style.display = "none";
                    return;
                }

                if (fileNameDisplay) fileNameDisplay.innerText = `${file.name} (${(file.size/1024/1024).toFixed(2)} MB)`;
                if (previewBox) previewBox.style.display = "flex";

                // Convert file instance natively into base64 storage string
                const reader = new FileReader();
                reader.onload = function(event) {
                    base64ImageString = event.target.result;
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Monitor Firebase Authentication state profiles
    onAuthStateChanged(auth, (user) => {
        if (user) {
            currentUserId = user.uid;
            
            // Check current profile status for an active administrative document rejection string
            const agentRef = doc(db, "agents", currentUserId);
            getDoc(agentRef).then((docSnap) => {
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    
                    // If marked incomplete and contains an explicit rejection comment string from Firebase Console
                    if (data.verificationInfoCompleted === false && data.verificationRejectReason) {
                        
                        // Check if an existing rejection alert is already rendered on the DOM to prevent duplication
                        if (!document.getElementById('rejectionAlertBanner')) {
                            const banner = document.createElement('div');
                            banner.id = "rejectionAlertBanner";
                            banner.style.cssText = "background: #fef2f2; border: 1px solid #fca5a5; color: #991b1b; padding: 1rem; border-radius: 0.75rem; font-size: 0.85rem; font-weight: 500; margin-bottom: 1.5rem; display: flex; gap: 0.625rem; align-items: flex-start; line-height: 1.4;";
                            banner.innerHTML = `
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" style="flex-shrink:0; margin-top:1px;">
                                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                                </svg>
                                <div>
                                    <strong style="font-weight: 700;">Document Correction Required:</strong><br>
                                    ${data.verificationRejectReason}
                                </div>
                            `;
                            
                            if (verificationForm) {
                                verificationForm.parentNode.insertBefore(banner, verificationForm);
                            }
                        }
                    }
                }
            }).catch((err) => {
                console.error("Error evaluating entry validation status state: ", err);
            });

        } else {
            alert("No active session detected. Please log in to complete identity mapping profiles.");
            window.location.href = "sign-up.html";
        }
    });

    // Form submission processing interface
    if (verificationForm) {
        verificationForm.addEventListener('submit', (e) => {
            e.preventDefault();

            if (!currentUserId) {
                alert("Session context loading. Please wait a brief moment before resubmitting.");
                return;
            }

            if (!base64ImageString) {
                alert("Please attach an image copy of your National ID before finalizing document submission.");
                return;
            }

            // Lock controls during flight
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.querySelector('span').innerText = "Uploading Profile Data...";
            }

            const fullName = document.getElementById('fullName').value.trim();
            const idNumber = document.getElementById('idNumber').value.trim();

            const agentRef = doc(db, "agents", currentUserId);

            // Commit parameters cleanly over onto agent table object mappings
            updateDoc(agentRef, {
                legalName: fullName,
                nationalIdentityNumber: idNumber,
                idCardImageBase64: base64ImageString,
                verificationInfoCompleted: true, // Re-locking status verification
                verificationRejectReason: "",   // Resetting rejection notes on correction upload
                infoSubmittedAt: serverTimestamp(),
                hasSubmittedVerificationInfo: true  // NEW FLAG: Track that user has submitted verification info
            })
            .then(() => {
                alert("🎉 Verification profile data updated successfully! Your files have been uploaded. Welcome to trusted status tier onboarding.");
                window.location.href = "account.html";
            })
            .catch((error) => {
                console.error("Database validation transaction failure:", error);
                alert("⚠️ Profile processing failure encountered. Please check internet connections or contact technical support pipelines.");
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.querySelector('span').innerText = "Submit Verification Profile";
                }
            });
        });
    }
});