/**
 * Theme Manager for Lodgemate
 * Handles light/dark mode persistence
 */

const THEME_KEY = 'lodgemate-theme';

// Function to apply the saved theme on page load
export function applySavedTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
    } else {
        document.body.classList.remove('dark-mode');
    }
}

// Function to toggle between light and dark
export function toggleTheme() {
    const isDark = document.body.classList.toggle('dark-mode');
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    return isDark; // Returns current state for UI updates (like icon changing)
}

// Immediately apply theme on script load to prevent "flash" of incorrect theme
applySavedTheme();