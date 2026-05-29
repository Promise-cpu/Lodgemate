import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// Dedicated Firebase Instance Config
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

// 1. Locate the container and inject the navbar HTML
const container = document.querySelector(".mobile-container") || document.body;

const navHTML = `
    <div class="bottom-nav">
        <a href="home.html" class="nav-item" id="nav-home">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512" fill="currentColor">
                <path d="M575.8 255.5c0 18-15 32.1-32 32.1h-32v208c0 10.6-8.6 19.2-19.2 19.2H368.2c-10.6 0-19.2-8.6-19.2-19.2V352H227.1v133.7c0 10.6-8.6 19.2-19.2 19.2H73.3c-10.6 0-19.2-8.6-19.2-19.2V287.6H22.1c-17 0-32-14.1-32-32.1c0-9 3.4-17.7 10-24L245.5 14c12.5-12.5 32.8-12.5 45.3 0L565.8 231.5c6.6 6.3 10 15 10 24z"/>
            </svg>
            <br>Home
        </a>
        <a href="updates.html" class="nav-item" id="nav-updates">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" fill="currentColor">
                <path d="M224 0c-17.7 0-32 14.3-32 32V51.2C119 66 64 130.6 64 208v113.3L32.4 371.1C24.4 383 32.9 399 47.2 399H400.8c14.3 0 22.8-16 14.8-27.9L384 321.3V208c0-77.4-55-142-128-156.8V32c0-17.7-14.3-32-32-32zm48 448H176c0 26.5 21.5 48 48 48s48-21.5 48-48z"/>
            </svg>
            <br>Updates
        </a>
        <a href="chat-catalogue.html" class="nav-item" id="nav-chat">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="currentColor">
                <path d="M256 32C114.6 32 0 125.1 0 240c0 49.6 21.4 95 57 130.7C44.5 421.1 2.7 466 2.4 466.3c-3.6 3.9-4.2 9.6-1.4 14.1 2.8 4.5 7.7 7.2 12.9 7.2 68.3 0 125-25.5 158.4-44.4 25.9 7.6 53.8 11.8 83.7 11.8 141.4 0 256-93.1 256-208S397.4 32 256 32zm-112 224c-17.7 0-32-14.3-32-32s14.3-32 32-32 32 14.3 32 32-14.3 32-32 32zm112 0c-17.7 0-32-14.3-32-32s14.3-32 32-32 32 14.3 32 32-14.3 32-32 32zm112 0c-17.7 0-32-14.3-32-32s14.3-32 32-32 32 14.3 32 32-14.3 32-32 32z"/>
            </svg>
            <br>Chat
        </a>
        
        <a href="account.html" id="authNav" class="nav-item">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" fill="currentColor">
                <path d="M224 256A128 128 0 1 0 224 0a128 128 0 1 0 0 256zm-45.7 48C79.8 304 0 383.8 0 482.3C0 498.7 13.3 512 29.7 512H418.3c16.4 0 29.7-13.3 29.7-29.7C448 383.8 368.2 304 269.7 304H178.3z"/>
            </svg>
            <br>Account
        </a>
    </div>
`;

container.insertAdjacentHTML('beforeend', navHTML);

// 2. Apply active CSS classes
const currentPath = window.location.pathname;
if (currentPath.includes("home.html")) document.getElementById("nav-home")?.classList.add("active");
if (currentPath.includes("updates.html")) document.getElementById("nav-updates")?.classList.add("active");
if (currentPath.includes("chat-catalogue.html")) document.getElementById("nav-chat")?.classList.add("active");
if (currentPath.includes("account.html")) {
    document.getElementById("authNav")?.classList.add("active");
}