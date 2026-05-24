import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getFirestore, collection, query, where, onSnapshot, doc, getDoc, orderBy, limit } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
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

let currentUserId = null;
let isAgent = false;
let currentUserData = null;

// Generate or get anonymous user ID
function getAnonymousId() {
    let anonId = localStorage.getItem('anonymousId');
    if (!anonId) {
        anonId = 'anon_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('anonymousId', anonId);
    }
    return anonId;
}

// Go back function
window.goBack = () => {
    window.location.href = 'home.html';
};

// Format timestamp
function formatTime(timestamp) {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
        return 'Yesterday';
    } else if (days < 7) {
        return date.toLocaleDateString([], { weekday: 'short' });
    } else {
        return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
}

// Load conversations
function loadConversations() {
    if (!currentUserId) return;
    
    const conversationsRef = collection(db, "conversations");
    const q = query(conversationsRef, where(`participants.${currentUserId}`, "!=", null));
    
    onSnapshot(q, async (snapshot) => {
        const chatsList = document.getElementById('chatsList');
        const conversations = [];
        
        for (const docSnapshot of snapshot.docs) {
            const conversation = docSnapshot.data();
            const participants = conversation.participants;
            
            // Find the other participant
            let otherParticipantId = null;
            let otherParticipantData = null;
            
            for (const [id, data] of Object.entries(participants)) {
                if (id !== currentUserId) {
                    otherParticipantId = id;
                    otherParticipantData = data;
                    break;
                }
            }
            
            if (otherParticipantId && otherParticipantData) {
                let displayName = '';
                let displayAvatar = '';
                let displayType = '';
                
                if (isAgent) {
                    // Agent view
                    if (otherParticipantData.type === 'anonymous') {
                        // Anonymous user - show generic student label with number
                        displayName = otherParticipantData.name || 'Student';
                        displayAvatar = null;
                        displayType = 'student';
                    } else {
                        // Fellow agent
                        displayName = otherParticipantData.name || 'Agent';
                        displayAvatar = otherParticipantData.photoURL || null;
                        displayType = 'agent';
                    }
                } else {
                    // Anonymous user view - show agent details
                    displayName = otherParticipantData.name || 'Agent';
                    displayAvatar = otherParticipantData.photoURL || null;
                    displayType = 'agent';
                }
                
                conversations.push({
                    id: docSnapshot.id,
                    otherParticipantId: otherParticipantId,
                    displayName: displayName,
                    displayAvatar: displayAvatar,
                    displayType: displayType,
                    lastMessage: conversation.lastMessage || 'No messages yet',
                    lastMessageTime: conversation.lastMessageTime,
                    participants: participants
                });
            }
        }
        
        // Sort by last message time (newest first)
        conversations.sort((a, b) => {
            const timeA = a.lastMessageTime?.toDate() || new Date(0);
            const timeB = b.lastMessageTime?.toDate() || new Date(0);
            return timeB - timeA;
        });
        
        // Render conversations
        if (conversations.length === 0) {
            chatsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-comment-dots"></i>
                    <p>No conversations yet</p>
                    <p style="font-size: 0.8rem; margin-top: 8px;">Start a chat with an agent from the home page</p>
                </div>
            `;
        } else {
            chatsList.innerHTML = '';
            conversations.forEach(conv => {
                const chatItem = document.createElement('div');
                chatItem.className = 'chat-item';
                
                // Avatar
                let avatarHtml = '';
                if (conv.displayAvatar) {
                    avatarHtml = `<img src="${conv.displayAvatar}" alt="${conv.displayName}">`;
                } else if (conv.displayType === 'student') {
                    avatarHtml = `<i class="fas fa-graduation-cap"></i>`;
                } else {
                    avatarHtml = `<i class="fas fa-user-circle"></i>`;
                }
                
                // For anonymous users viewing agents, show agent name
                // For agents viewing students, show student label
                let nameHtml = conv.displayName;
                
                chatItem.innerHTML = `
                    <div class="chat-avatar">
                        ${avatarHtml}
                    </div>
                    <div class="chat-info">
                        <div class="chat-name">${escapeHtml(nameHtml)}</div>
                        <div class="chat-last-message">${escapeHtml(conv.lastMessage || 'Start a conversation')}</div>
                    </div>
                    <div class="chat-time">${conv.lastMessageTime ? formatTime(conv.lastMessageTime) : ''}</div>
                `;
                
                chatItem.onclick = () => {
                    // Navigate to chat with the appropriate participant
                    if (isAgent) {
                        // If agent, check if other participant is agent or anonymous
                        const otherParticipant = conv.participants[conv.otherParticipantId];
                        if (otherParticipant.type === 'agent') {
                            // Chatting with another agent
                            window.location.href = `chat.html?agentId=${conv.otherParticipantId}&agentName=${encodeURIComponent(conv.displayName)}`;
                        } else {
                            // Chatting with anonymous user
                            window.location.href = `chat.html?agentId=${conv.otherParticipantId}&agentName=${encodeURIComponent(conv.displayName)}`;
                        }
                    } else {
                        // Anonymous user chatting with agent
                        window.location.href = `chat.html?agentId=${conv.otherParticipantId}&agentName=${encodeURIComponent(conv.displayName)}`;
                    }
                };
                
                chatsList.appendChild(chatItem);
            });
        }
    });
}

// Escape HTML
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// Initialize
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUserId = user.uid;
        isAgent = true;
        currentUserData = user;
    } else {
        currentUserId = getAnonymousId();
        isAgent = false;
    }
    
    loadConversations();
});