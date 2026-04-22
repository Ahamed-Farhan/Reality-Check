// Mobile menu toggle
const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
const navLinks = document.querySelector('.nav-links');
const profileMenu = document.querySelector('.profile-menu');
const profileToggle = document.querySelector('.profile-toggle');

mobileMenuBtn.addEventListener('click', () => {
    navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex';
});

if (profileMenu && profileToggle) {
    profileToggle.addEventListener('click', (event) => {
        event.stopPropagation();
        const isOpen = profileMenu.classList.toggle('open');
        profileToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    document.addEventListener('click', (event) => {
        if (!profileMenu.contains(event.target)) {
            profileMenu.classList.remove('open');
            profileToggle.setAttribute('aria-expanded', 'false');
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            profileMenu.classList.remove('open');
            profileToggle.setAttribute('aria-expanded', 'false');
        }
    });
}

// Update year in copyright
document.addEventListener('DOMContentLoaded', () => {
    const year = new Date().getFullYear();
    document.querySelector('.copyright p').innerHTML = `&copy; ${year} RealityCheck Final Year Project. All rights reserved. | Academic Research Project`;

    // Login button functionality
    const loginBtn = document.querySelector('.login-btn');
    if (loginBtn) {
        loginBtn.addEventListener('click', () => {
            window.location.href = '/login';
        });
    }

    // Model card interaction
    const modelCards = document.querySelectorAll('.model-card');
    modelCards.forEach(card => {
        card.addEventListener('click', function(e) {
            if (!e.target.classList.contains('model-link')) {
                const link = this.querySelector('.model-link');
                if (link) {
                    window.location.href = link.getAttribute('href');
                }
            }
        });
    });
});

// Adjust menu for window resize
window.addEventListener('resize', () => {
    if (window.innerWidth > 768) {
        navLinks.style.display = 'flex';
    } else {
        navLinks.style.display = 'none';
    }

    if (profileMenu && profileToggle) {
        profileMenu.classList.remove('open');
        profileToggle.setAttribute('aria-expanded', 'false');
    }
});
