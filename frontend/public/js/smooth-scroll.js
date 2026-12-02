/* ===================================================================
   AI DailyLife – Lenis Smooth Scroll + GSAP ScrollTrigger Integration
   =================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof window.Lenis === 'undefined' || typeof window.gsap === 'undefined') {
        return;
    }

    if (window.ScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);
    }

    const lenis = new Lenis({
        duration: 1.1,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
    });

    window.__aiDailyLifeLenis = lenis;

    if (window.ScrollTrigger) {
        lenis.on('scroll', ScrollTrigger.update);
    }

    gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    function getStickyOffset() {
        const nav = document.getElementById('mainNavbar');
        const explorerNav = document.getElementById('explorerNavBar');
        const navH = nav ? nav.offsetHeight : 0;
        const expH = explorerNav ? explorerNav.offsetHeight : 0;
        return -(navH + expH + 16);
    }

    // Same-page #hash links
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const hash = anchor.getAttribute('href');
            if (!hash || hash === '#') return;
            const target = document.querySelector(hash);
            if (!target) return;
            e.preventDefault();
            lenis.scrollTo(target, { offset: getStickyOffset() });
            if (history.replaceState) {
                history.replaceState(null, '', hash);
            }
        });
    });

    // Navbar hide on scroll down, show on scroll up
    const navbar = document.getElementById('mainNavbar');
    if (navbar) {
        lenis.on('scroll', ({ direction, scroll }) => {
            if (scroll > 96 && direction > 0) {
                navbar.classList.add('nav-hidden');
            } else {
                navbar.classList.remove('nav-hidden');
            }
        });
    }

    // Deep-link hash scroll & ScrollTrigger refresh after fonts/layout settle
    const settleLayout = () => {
        if (window.ScrollTrigger) {
            ScrollTrigger.refresh();
        }
        if (window.location.hash) {
            const target = document.querySelector(window.location.hash);
            if (target) {
                setTimeout(() => {
                    lenis.scrollTo(target, { offset: getStickyOffset() });
                }, 80);
            }
        }
    };

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(settleLayout);
    } else {
        window.addEventListener('load', settleLayout);
    }
});
