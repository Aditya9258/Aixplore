// ===================================================================
// AI DailyLife – Main Client Scripts
// Features: Password visibility toggle, smooth scrolling, alerts auto-dismiss
// ===================================================================

document.addEventListener('DOMContentLoaded', () => {
    // 1. Password Visibility Toggle for Login & Signup
    setupPasswordToggle('password', 'togglePasswordBtn', 'passwordIcon');
    setupPasswordToggle('confirm_password', 'toggleConfirmBtn', 'confirmIcon');

    // 2. Auto-dismiss alerts after 6 seconds
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(alert => {
        setTimeout(() => {
            alert.style.opacity = '0';
            alert.style.transition = 'opacity 0.5s ease';
            setTimeout(() => alert.remove(), 500);
        }, 6000);
    });

    // 3. Highlight current industry pill in explorer on scroll
    setupScrollSpy();
});

/**
 * Reusable password visibility toggle helper
 */
function setupPasswordToggle(inputId, toggleBtnId, iconId) {
    const input = document.getElementById(inputId);
    const btn = document.getElementById(toggleBtnId);
    const icon = document.getElementById(iconId);

    if (input && btn && icon) {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        });
    }
}

/**
 * Active navigation highlight for Explorer modules
 */
function setupScrollSpy() {
    const navButtons = document.querySelectorAll('.industry-nav-btn');
    if (!navButtons.length) return;

    window.addEventListener('scroll', () => {
        const scrollPosition = window.scrollY + 120;
        const sections = document.querySelectorAll('.industry-detail-block, .comparison-section, .collaboration-section');

        sections.forEach(section => {
            const top = section.offsetTop;
            const height = section.offsetHeight;
            const id = section.getAttribute('id');

            if (scrollPosition >= top && scrollPosition < top + height) {
                navButtons.forEach(btn => {
                    btn.classList.remove('active');
                    if (btn.getAttribute('href') === `#${id}`) {
                        btn.classList.add('active');
                    }
                });
            }
        });
    });
}
