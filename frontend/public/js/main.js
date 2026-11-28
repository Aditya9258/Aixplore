// ===================================================================
// AI DailyLife – Main Client Scripts
// Features: Password visibility toggle, smooth scrolling, alerts auto-dismiss
// ===================================================================

document.addEventListener('DOMContentLoaded', () => {
    // 1. Password Visibility Toggle for Login & Signup
    setupPasswordToggle('password', 'togglePasswordBtn', 'passwordIcon');
    setupPasswordToggle('confirm_password', 'toggleConfirmBtn', 'confirmIcon');
    setupThemeToggle();
    setupComparisonExport();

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

function setupThemeToggle() {
    const button = document.getElementById('themeToggle');
    if (!button) return;

    const updateButton = () => {
        const light = document.documentElement.dataset.theme === 'light';
        button.setAttribute('aria-pressed', String(light));
        button.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
        button.querySelector('i').className = `fa-solid ${light ? 'fa-moon' : 'fa-sun'}`;
        button.querySelector('span').textContent = light ? 'Dark mode' : 'Light mode';
    };

    updateButton();
    button.addEventListener('click', () => {
        const nextTheme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
        if (nextTheme === 'dark') delete document.documentElement.dataset.theme;
        else document.documentElement.dataset.theme = nextTheme;
        try { localStorage.setItem('ai-dailylife-theme', nextTheme); } catch (_) {}
        updateButton();
    });
}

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
            const showPassword = input.type === 'password';
            input.type = showPassword ? 'text' : 'password';
            icon.classList.toggle('fa-eye', !showPassword);
            icon.classList.toggle('fa-eye-slash', showPassword);
            btn.setAttribute('aria-label', showPassword ? 'Hide password' : 'Show password');
            btn.setAttribute('title', showPassword ? 'Hide password' : 'Show password');
            btn.setAttribute('aria-pressed', String(showPassword));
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

function setupComparisonExport() {
    const button = document.getElementById('exportComparisonBtn');
    const grid = document.querySelector('.capability-grid');
    if (!button || !grid) return;

    button.addEventListener('click', () => {
        const cells = Array.from(grid.children);
        const rows = [];
        for (let index = 0; index < cells.length; index += 4) {
            rows.push(cells.slice(index, index + 4).map(cell => cell.innerText.trim()));
        }
        const csv = rows.map(row => row.map(value => `"${value.replace(/"/g, '""')}"`).join(',')).join('\r\n');
        const file = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'ai-approach-comparison.csv';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
}
