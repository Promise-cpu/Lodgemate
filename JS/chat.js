import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, serverTimestamp, doc, getDoc, setDoc, updateDoc } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-storage.js";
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
const storage = getStorage(app);
const auth = getAuth(app);

// Get URL parameters
const urlParams = new URLSearchParams(window.location.search);
const agentId = urlParams.get('agentId');
const agentNameFromUrl = urlParams.get('agentName');

// State variables
let currentUser = null;
let currentUserId = null;
let isAgent = false;
let conversationId = null;
let agentData = null;
let mediaRecorder = null;
let audioChunks = [];
let isRecording = false;
let recordingStartTime = null;
let recordingTimer = null;

// DOM Elements
const agentAvatar = document.getElementById('agentAvatar');
const agentNameEl = document.getElementById('agentName');
const agentStatusEl = document.getElementById('agentStatus');
const whatsappIcon = document.getElementById('whatsappIcon');
const messagesArea = document.getElementById('messages-area');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const recordBtn = document.getElementById('recordBtn');

// Image modal elements
const imageModal = document.getElementById('imageModal');
const expandedImage = document.getElementById('expandedImage');

// Generate or get anonymous user ID
function getAnonymousId() {
    let anonId = localStorage.getItem('anonymousId');
    if (!anonId) {
        anonId = 'anon_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
        localStorage.setItem('anonymousId', anonId);
    }
    return anonId;
}

// Close image modal
window.closeImageModal = function() {
    if (imageModal) {
        imageModal.style.display = 'none';
    }
}

// Load agent data from Firestore
async function loadAgentData() {
    if (!agentId) {
        console.error("No agentId provided");
        return;
    }
    
    try {
        const agentRef = doc(db, "agents", agentId);
        const agentSnap = await getDoc(agentRef);
        
        if (agentSnap.exists()) {
            agentData = agentSnap.data();
            agentNameEl.textContent = agentData.displayName || agentNameFromUrl || 'Agent';
            
            // Set avatar with click handler for image expansion
            if (agentData.photoURL) {
                agentAvatar.innerHTML = `<img src="${agentData.photoURL}" alt="${agentData.displayName}">`;
                // Add click handler to expand image
                agentAvatar.onclick = (e) => {
                    e.stopPropagation();
                    if (expandedImage && imageModal) {
                        expandedImage.src = agentData.photoURL;
                        imageModal.style.display = 'flex';
                    }
                };
            } else {
                agentAvatar.innerHTML = '<i class="fas fa-user-circle"></i>';
                agentAvatar.onclick = null;
            }
            
            // Show WhatsApp icon for anonymous users only
            if (!isAgent && agentData.whatsapp) {
                whatsappIcon.style.display = 'flex';
                whatsappIcon.onclick = () => {
                    let whatsappNumber = agentData.whatsapp.replace(/\D/g, '');
                    if (whatsappNumber.startsWith('0')) {
                        whatsappNumber = '234' + whatsappNumber.substring(1);
                    }
                    window.open(`https://wa.me/${whatsappNumber}`, '_blank');
                };
            }
        } else {
            console.error("Agent not found");
            agentNameEl.textContent = "Agent not found";
        }
    } catch (error) {
        console.error("Error loading agent data:", error);
        agentNameEl.textContent = "Error loading agent";
    }
}

// Get or create conversation
async function getOrCreateConversation() {
    if (!currentUserId || !agentId) {
        console.error("Missing user ID or agent ID");
        return null;
    }
    
    // Create a unique conversation ID (sorted to ensure same ID for both users)
    const participants = [currentUserId, agentId].sort();
    const conversationId_key = `${participants[0]}_${participants[1]}`;
    
    try {
        const conversationRef = doc(db, "conversations", conversationId_key);
        const conversationSnap = await getDoc(conversationRef);
        
        if (!conversationSnap.exists()) {
            // Create new conversation
            const participantData = {
                [currentUserId]: {
                    type: isAgent ? 'agent' : 'anonymous',
                    name: isAgent ? (currentUser?.displayName || 'Agent') : 'Student',
                    lastSeen: serverTimestamp()
                },
                [agentId]: {
                    type: 'agent',
                    name: agentData?.displayName || 'Agent',
                    photoURL: agentData?.photoURL || null,
                    lastSeen: serverTimestamp()
                }
            };
            
            await setDoc(conversationRef, {
                participants: participantData,
                lastMessage: '',
                lastMessageTime: serverTimestamp(),
                createdAt: serverTimestamp(),
                lastMessageSender: null
            });
            
            console.log("Created new conversation:", conversationId_key);
        }
        
        return conversationId_key;
    } catch (error) {
        console.error("Error creating/getting conversation:", error);
        return null;
    }
}

// Send text message
async function sendTextMessage(text) {
    if (!text.trim() || !conversationId) return false;
    
    try {
        const messagesRef = collection(db, "conversations", conversationId, "messages");
        await addDoc(messagesRef, {
            text: text.trim(),
            senderId: currentUserId,
            senderType: isAgent ? 'agent' : 'anonymous',
            timestamp: serverTimestamp(),
            type: "text",
            read: false
        });
        
        // Update last message in conversation
        const conversationRef = doc(db, "conversations", conversationId);
        await updateDoc(conversationRef, {
            lastMessage: text.trim(),
            lastMessageTime: serverTimestamp(),
            lastMessageSender: currentUserId,
            [`participants.${currentUserId}.lastSeen`]: serverTimestamp()
        });
        
        return true;
    } catch (error) {
        console.error("Error sending message:", error);
        return false;
    }
}

// Get voice message duration from blob
function getVoiceDuration(blob) {
    return new Promise((resolve) => {
        const audio = new Audio();
        audio.addEventListener('loadedmetadata', () => {
            resolve(audio.duration);
        });
        audio.src = URL.createObjectURL(blob);
    });
}

// Send voice message with duration
async function sendVoiceMessage(audioBlob) {
    if (!conversationId) return false;
    
    try {
        // Get duration of the voice message
        const duration = await getVoiceDuration(audioBlob);
        const durationSeconds = Math.floor(duration);
        
        // Show sending indicator
        const sendingIndicator = document.createElement('div');
        sendingIndicator.className = 'message-wrapper sent';
        sendingIndicator.innerHTML = '<div class="message-bubble"><div class="message-text">Sending voice message...</div></div>';
        messagesArea.appendChild(sendingIndicator);
        messagesArea.scrollTop = messagesArea.scrollHeight;
        
        // Upload to Firebase Storage
        const fileName = `voice_notes/${conversationId}/${Date.now()}.webm`;
        const storageRef = ref(storage, fileName);
        await uploadBytes(storageRef, audioBlob);
        const downloadURL = await getDownloadURL(storageRef);
        
        // Remove sending indicator
        sendingIndicator.remove();
        
        // Save to Firestore with duration
        const messagesRef = collection(db, "conversations", conversationId, "messages");
        await addDoc(messagesRef, {
            audioURL: downloadURL,
            senderId: currentUserId,
            senderType: isAgent ? 'agent' : 'anonymous',
            timestamp: serverTimestamp(),
            type: "voice",
            read: false,
            duration: durationSeconds
        });
        
        // Update conversation last message
        const conversationRef = doc(db, "conversations", conversationId);
        await updateDoc(conversationRef, {
            lastMessage: "🎤 Voice message",
            lastMessageTime: serverTimestamp(),
            lastMessageSender: currentUserId
        });
        
        return true;
    } catch (error) {
        console.error("Error sending voice message:", error);
        alert("Failed to send voice message. Please try again.");
        return false;
    }
}

// Format duration to mm:ss
function formatDuration(seconds) {
    if (!seconds || seconds === 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Create audio element with duration display for voice messages
function createVoiceMessageElement(audioURL, durationSeconds) {
    const container = document.createElement('div');
    container.style.display = 'flex';
    container.style.alignItems = 'center';
    container.style.gap = '8px';
    container.style.flexWrap = 'wrap';
    
    // Create audio element
    const audio = document.createElement("audio");
    audio.src = audioURL;
    audio.controls = true;
    audio.preload = "metadata";
    audio.style.maxWidth = "180px";
    audio.style.borderRadius = "20px";
    audio.style.height = "36px";
    
    // Create duration display
    const durationSpan = document.createElement('span');
    durationSpan.style.fontSize = '0.7rem';
    durationSpan.style.color = '#667781';
    durationSpan.style.minWidth = '40px';
    durationSpan.textContent = formatDuration(durationSeconds);
    
    container.appendChild(audio);
    container.appendChild(durationSpan);
    
    return container;
}

// Send message handler
window.sendMessage = async () => {
    const text = messageInput.value.trim();
    if (text && conversationId) {
        const success = await sendTextMessage(text);
        if (success) {
            messageInput.value = "";
            messageInput.focus();
        }
    }
};

// Start recording
async function startRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
        audioChunks = [];
        
        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                audioChunks.push(event.data);
            }
        };
        
        mediaRecorder.onstop = async () => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            stream.getTracks().forEach(track => track.stop());
            await sendVoiceMessage(audioBlob);
            audioChunks = [];
        };
        
        mediaRecorder.start(100); // Collect data in 100ms chunks
        isRecording = true;
        recordingStartTime = Date.now();
        
        // Update UI
        recordBtn.innerHTML = '<i class="fas fa-stop"></i>';
        recordBtn.classList.add('recording-btn');
        
        // Show recording timer
        showRecordingTimer();
        
    } catch (error) {
        console.error("Microphone error:", error);
        alert("Please allow microphone access to send voice messages. Check your browser permissions.");
    }
}

// Show recording timer
function showRecordingTimer() {
    const timerDiv = document.createElement('div');
    timerDiv.id = 'recordingTimer';
    timerDiv.className = 'recording-timer';
    timerDiv.textContent = '0:00';
    recordBtn.parentNode.insertBefore(timerDiv, recordBtn);
    
    recordingTimer = setInterval(() => {
        const elapsed = Math.floor((Date.now() - recordingStartTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        timerDiv.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        // Auto-stop after 60 seconds
        if (elapsed >= 60) {
            stopRecording();
        }
    }, 1000);
}

// Stop recording
function stopRecording() {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
        mediaRecorder.stop();
        isRecording = false;
        
        // Clear timer
        if (recordingTimer) {
            clearInterval(recordingTimer);
            recordingTimer = null;
        }
        
        // Remove timer element
        const timerDiv = document.getElementById('recordingTimer');
        if (timerDiv) timerDiv.remove();
        
        // Reset UI
        recordBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        recordBtn.classList.remove('recording-btn');
    }
}

// Toggle recording
function toggleRecording() {
    if (!isRecording) {
        startRecording();
    } else {
        stopRecording();
    }
}

// Listen for messages
function listenForMessages() {
    if (!conversationId) {
        console.log("No conversation ID yet, waiting...");
        return;
    }
    
    console.log("Listening for messages in conversation:", conversationId);
    
    const messagesRef = collection(db, "conversations", conversationId, "messages");
    const q = query(messagesRef, orderBy("timestamp", "asc"));
    
    onSnapshot(q, (snapshot) => {
        messagesArea.innerHTML = "";
        
        if (snapshot.empty) {
            // Show welcome message
            const welcomeDiv = document.createElement('div');
            welcomeDiv.className = 'message-wrapper received';
            welcomeDiv.innerHTML = `
                <div class="message-bubble">
                    <div class="message-text">👋 Hello! How can I help you today?</div>
                    <div class="message-time">Just now</div>
                </div>
            `;
            messagesArea.appendChild(welcomeDiv);
        }
        
        snapshot.forEach((doc) => {
            const data = doc.data();
            const isSent = data.senderId === currentUserId;
            
            const messageWrapper = document.createElement("div");
            messageWrapper.className = `message-wrapper ${isSent ? 'sent' : 'received'}`;
            
            const messageBubble = document.createElement("div");
            messageBubble.className = "message-bubble";
            
            if (data.type === "voice" && data.audioURL) {
                // Create voice message with duration display
                const voiceElement = createVoiceMessageElement(data.audioURL, data.duration);
                messageBubble.appendChild(voiceElement);
            } else if (data.text) {
                // Text message
                const textDiv = document.createElement("div");
                textDiv.className = "message-text";
                textDiv.textContent = data.text;
                messageBubble.appendChild(textDiv);
            }
            
            // Add timestamp
            if (data.timestamp) {
                const timeDiv = document.createElement("div");
                timeDiv.className = "message-time";
                const date = data.timestamp.toDate();
                timeDiv.textContent = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                messageBubble.appendChild(timeDiv);
            }
            
            messageWrapper.appendChild(messageBubble);
            messagesArea.appendChild(messageWrapper);
        });
        
        // Scroll to bottom
        messagesArea.scrollTop = messagesArea.scrollHeight;
    }, (error) => {
        console.error("Error listening to messages:", error);
    });
}

// Go back function
window.goBack = () => {
    if (document.referrer && document.referrer.includes('chat-catalogue.html')) {
        window.location.href = 'chat-catalogue.html';
    } else if (agentId) {
        window.location.href = `carddisplay.html?id=${agentId}`;
    } else {
        window.location.href = 'home.html';
    }
};

// Update agent status (simulate online/offline)
function updateAgentStatus() {
    if (agentData) {
        agentStatusEl.textContent = "Online";
        // You can implement actual online/offline status here
    }
}

// Initialize chat
async function initChat() {
    console.log("Initializing chat...");
    
    // Check if agentId exists
    if (!agentId) {
        console.error("No agent ID in URL");
        alert("Invalid chat session. Redirecting to home...");
        window.location.href = 'home.html';
        return;
    }
    
    // Set up event listeners
    sendBtn.onclick = () => sendMessage();
    recordBtn.onclick = () => toggleRecording();
    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    // Handle authentication
    onAuthStateChanged(auth, async (user) => {
        console.log("Auth state changed:", user ? "Logged in" : "Not logged in");
        
        if (user) {
            currentUser = user;
            currentUserId = user.uid;
            isAgent = true;
        } else {
            currentUserId = getAnonymousId();
            isAgent = false;
            console.log("Anonymous user ID:", currentUserId);
        }
        
        // Load agent data first
        await loadAgentData();
        
        // Then create/get conversationa
        conversationId = await getOrCreateConversation();
        
        if (conversationId) {
            console.log("Conversation ID:", conversationId);
            listenForMessages();
            updateAgentStatus();
        } else {
            console.error("Failed to create conversation");
            messagesArea.innerHTML = '<div style="text-align:center;padding:40px;color:#666;">Unable to start chat. Please try again.</div>';
        }
    });
}

// Start the chat
initChat();