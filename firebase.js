// firebase.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// Your web app's Firebase configuration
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

// Initialize and export the Auth service for your other files to use
export const auth = getAuth(app); 

export default app;