const screens = {
    splash: document.getElementById('splashScreen'),
    role: document.getElementById('roleScreen'),
    uni: document.getElementById('uniScreen')
};

function showView(targetView) {
    Object.values(screens).forEach(s => s.classList.add('hidden'));
    targetView.classList.remove('hidden');
    targetView.style.opacity = 0;
    setTimeout(() => {
        targetView.style.transition = "opacity 0.6s ease-in-out";
        targetView.style.opacity = 1;
    }, 50);
}

window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        screens.splash.style.transition = "opacity 0.6s ease";
        screens.splash.style.opacity = 0;
        
        setTimeout(() => {
            showView(screens.role);
        }, 600);
    }, 2000);
});

// User Navigation logic
document.getElementById('findLodgeBtn').addEventListener('click', () => showView(screens.uni));

document.getElementById('becomeAgentBtn').addEventListener('click', () => {
    window.location.href = 'sign-up.html';
});

document.getElementById('finishBtn').addEventListener('click', () => {
    const name = document.getElementById('userNameInput').value.trim();
    const uni = document.getElementById('universitySelect').value;

    if (!name) return alert('Please enter your name');
    if (!uni) return alert('Please select a university');

    localStorage.setItem('userName', name);
    localStorage.setItem('userUniversity', uni);
    window.location.href = 'home.html';
});