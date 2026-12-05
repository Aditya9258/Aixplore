import gsap from 'gsap';

export function attachTiltAndMagnetic(rootEl) {
    if (!rootEl) return () => {};
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
    if (!window.matchMedia('(pointer: fine)').matches) return () => {};

    const cleanups = [];

    rootEl.querySelectorAll('[data-tilt-3d]').forEach((card) => {
        const rotX = gsap.quickTo(card, 'rotationX', { duration: 0.35, ease: 'power2.out' });
        const rotY = gsap.quickTo(card, 'rotationY', { duration: 0.35, ease: 'power2.out' });
        gsap.set(card, { transformPerspective: 1000, transformStyle: 'preserve-3d' });

        const onMove = (e) => {
            const rect = card.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            rotY(nx * 8);
            rotX(-ny * 8);
            if (card.hasAttribute('data-spotlight-card')) {
                card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
                card.style.setProperty('--my', `${e.clientY - rect.top}px`);
            }
        };
        const onLeave = () => {
            rotX(0);
            rotY(0);
        };
        card.addEventListener('mousemove', onMove);
        card.addEventListener('mouseleave', onLeave);
        cleanups.push(() => {
            card.removeEventListener('mousemove', onMove);
            card.removeEventListener('mouseleave', onLeave);
        });
    });

    rootEl.querySelectorAll('.btn-primary').forEach((btn) => {
        const onMove = (e) => {
            const rect = btn.getBoundingClientRect();
            const x = (e.clientX - rect.left - rect.width / 2) * 0.16;
            const y = (e.clientY - rect.top - rect.height / 2) * 0.16;
            gsap.to(btn, { x, y, duration: 0.2, ease: 'power2.out' });
        };
        const onLeave = () => {
            gsap.to(btn, { x: 0, y: 0, duration: 0.3, ease: 'power2.out', clearProps: 'transform' });
        };
        btn.addEventListener('mousemove', onMove);
        btn.addEventListener('mouseleave', onLeave);
        cleanups.push(() => {
            btn.removeEventListener('mousemove', onMove);
            btn.removeEventListener('mouseleave', onLeave);
        });
    });

    return () => cleanups.forEach((fn) => fn());
}

export function animateCountUps(container) {
    if (!container || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    container.querySelectorAll('[data-count-target]').forEach((el) => {
        const rawTarget = parseFloat(el.dataset.countTarget);
        if (Number.isNaN(rawTarget)) return;
        const decimals = parseInt(el.dataset.countDecimals || '0', 10);
        const suffix = el.dataset.countSuffix || '';
        const state = { val: 0 };

        gsap.to(state, {
            val: rawTarget,
            duration: 0.9,
            ease: 'power2.out',
            onUpdate: () => {
                const formatted = decimals > 0 ? state.val.toFixed(decimals) : Math.round(state.val);
                el.innerHTML = suffix
                    ? `${formatted} <span style="font-size:0.55em;color:var(--text-muted);">${suffix.trim()}</span>`
                    : `${formatted}`;
            },
        });
    });
}
