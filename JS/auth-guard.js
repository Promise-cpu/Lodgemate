// ============================================================================
// GLOBAL SECURITY MODULE: auth-guard.js
// Description: Direct route protection. Redirects unauthenticated users.
// ============================================================================

import { auth } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// Monitor auth state changes in real-time
onAuthStateChanged(auth, (user) => {
    if (!user) {
        // No active account session detected! Evict browser immediately
        console.warn("Access denied. Redirecting to login...");
        window.location.href = "sign-in.html";
    } else {
        console.log("Session verified for user:", user.email);
        // Optional: Trigger your specific dashboard setups once identity is confirmed
        if (typeof initProtectedPage === "function") {
            initProtectedPage(user);
        }
    }
});

// Global logout helper window attachment
window.handleLogout = async function() {
    try {
        await signOut(auth);
        console.log("Logged out successfully.");
        window.location.href = "sign-in.html";
    } catch (error) {
        console.error("Logout execution failure:", error);
    }
};