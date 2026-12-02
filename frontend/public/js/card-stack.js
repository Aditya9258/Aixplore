/* ===================================================================
   AI DailyLife – Reusable Pinned Flying Card Stack (GSAP + Lenis)
   Activated on any section with [data-card-stack].
   Progressive enhancement: normal grid remains visible if JS/GSAP fails
   or when prefers-reduced-motion: reduce is active.
   =================================================================== */

(function () {
    'use strict';

    const CARD_STACK_DEFAULTS = {
        distancePerCard: 0.8,   // Fraction of window.innerHeight per card
        rotation: 10,           // Entry rotation in degrees (alternates +/-)
        xOffset: 120,           // Horizontal fly-in offset in px
        yEnter: 110,            // Vertical fly-in offset in px
        offsetY: 20,            // Upward stack step per buried layer in px
        scaleStep: 0.05,        // Scale reduction per buried layer
        dimStep: 0.26,          // Overlay dim opacity per buried layer
        visibleLayers: 3,       // Top N layers kept visible in the stack
        restRatio: 0.45,        // Hold duration ratio at the end before unpinning
    };

    function readConfig(section, isMobile) {
        const num = (attr, fallback) => {
            const val = parseFloat(section.getAttribute(attr));
            return Number.isFinite(val) ? val : fallback;
        };

        const base = {
            distancePerCard: num('data-stack-distance', CARD_STACK_DEFAULTS.distancePerCard),
            rotation: num('data-stack-rotation', CARD_STACK_DEFAULTS.rotation),
            xOffset: num('data-stack-x-offset', CARD_STACK_DEFAULTS.xOffset),
            yEnter: num('data-stack-y-enter', CARD_STACK_DEFAULTS.yEnter),
            offsetY: num('data-stack-offset-y', CARD_STACK_DEFAULTS.offsetY),
            scaleStep: num('data-stack-scale-step', CARD_STACK_DEFAULTS.scaleStep),
            dimStep: num('data-stack-dim-step', CARD_STACK_DEFAULTS.dimStep),
            visibleLayers: Math.max(1, Math.round(num('data-stack-visible-layers', CARD_STACK_DEFAULTS.visibleLayers))),
            restRatio: num('data-stack-rest', CARD_STACK_DEFAULTS.restRatio),
        };

        if (isMobile) {
            base.distancePerCard *= 0.68;
            base.rotation *= 0.55;
            base.xOffset *= 0.45;
            base.yEnter *= 0.7;
            base.offsetY *= 0.7;
        }
        return base;
    }

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    function setCardInteractivity(cards, activeIndex) {
        cards.forEach((card, idx) => {
            const isActive = idx === activeIndex;
            const focusables = card.querySelectorAll('a, button, input, select, textarea, [tabindex]');
            if (isActive) {
                card.removeAttribute('inert');
                card.style.pointerEvents = 'auto';
                focusables.forEach((el) => {
                    if (el.dataset.prevTabindex !== undefined) {
                        if (el.dataset.prevTabindex === '') el.removeAttribute('tabindex');
                        else el.setAttribute('tabindex', el.dataset.prevTabindex);
                        delete el.dataset.prevTabindex;
                    } else {
                        el.removeAttribute('tabindex');
                    }
                });
            } else {
                card.setAttribute('inert', '');
                card.style.pointerEvents = 'none';
                focusables.forEach((el) => {
                    if (el.dataset.prevTabindex === undefined) {
                        el.dataset.prevTabindex = el.getAttribute('tabindex') || '';
                    }
                    el.setAttribute('tabindex', '-1');
                });
            }
        });
    }

    function restoreCardsAccessibility(cards) {
        cards.forEach((card) => {
            card.removeAttribute('inert');
            card.style.pointerEvents = '';
            card.querySelectorAll('[data-prev-tabindex]').forEach((el) => {
                if (el.dataset.prevTabindex === '') el.removeAttribute('tabindex');
                else el.setAttribute('tabindex', el.dataset.prevTabindex);
                delete el.dataset.prevTabindex;
            });
        });
    }

    function getNavHeight() {
        const nav = document.getElementById('mainNavbar');
        return nav ? nav.offsetHeight : 0;
    }

    function initCardStack(section) {
        const cards = Array.from(section.querySelectorAll('[data-stack-card]'));
        if (!cards.length) return;

        const counterEl = section.querySelector('[data-stack-counter]');
        const currentEl = section.querySelector('[data-stack-current]');
        const progressEl = section.querySelector('[data-stack-progress]');
        const dotsWrap = section.querySelector('[data-stack-dots]');

        const mm = gsap.matchMedia();

        const setupStack = (isMobile) => {
            const cfg = readConfig(section, isMobile);
            const total = cards.length;
            const segDur = 1;
            const restDur = cfg.restRatio * segDur;
            const totalCardsDur = total * segDur;

            const navHeight = getNavHeight();
            section.style.setProperty('--nav-offset', `${navHeight}px`);
            section.classList.add('is-stack');

            // Initial states (applied only after JS + matchMedia activation)
            const dimOverlays = cards.map((card) => card.querySelector('[data-stack-dim]'));
            cards.forEach((card, i) => {
                const dir = i % 2 === 0 ? -1 : 1;
                if (i === 0) {
                    // First card starts visible on the stage so the pinned area is never blank at progress=0
                    gsap.set(card, {
                        x: dir * Math.round(cfg.xOffset * 0.35),
                        y: Math.round(cfg.yEnter * 0.35),
                        rotation: dir * Math.round(cfg.rotation * 0.4),
                        scale: 0.94,
                        autoAlpha: 1,
                        zIndex: 1,
                        transformPerspective: 1000,
                    });
                } else {
                    gsap.set(card, {
                        x: dir * cfg.xOffset,
                        y: cfg.yEnter,
                        rotation: dir * cfg.rotation,
                        scale: 0.9,
                        autoAlpha: 0,
                        zIndex: i + 1,
                        transformPerspective: 1000,
                    });
                }
                if (dimOverlays[i]) {
                    gsap.set(dimOverlays[i], { opacity: 0 });
                }
            });

            // Build clickable dots
            const dots = [];
            if (dotsWrap) {
                dotsWrap.innerHTML = '';
                cards.forEach((card, i) => {
                    const dot = document.createElement('button');
                    dot.type = 'button';
                    dot.className = 'card-stack-dot';
                    const label = card.getAttribute('data-stack-title') || `Card ${i + 1}`;
                    dot.setAttribute('aria-label', `Jump to ${label}`);
                    dot.addEventListener('click', () => {
                        if (!tl.scrollTrigger) return;
                        const st = tl.scrollTrigger;
                        const targetTime = (i + 0.85) * segDur;
                        const progress = Math.min(1, targetTime / tl.duration());
                        const targetScroll = st.start + (st.end - st.start) * progress;
                        if (window.__aiDailyLifeLenis) {
                            window.__aiDailyLifeLenis.scrollTo(targetScroll);
                        } else {
                            window.scrollTo({ top: targetScroll, behavior: 'smooth' });
                        }
                    });
                    dotsWrap.appendChild(dot);
                    dots.push(dot);
                });
            }

            let lastActive = -1;
            const updateHud = (activeIdx, progress) => {
                if (progressEl) {
                    gsap.set(progressEl, { scaleX: progress });
                }
                if (activeIdx === lastActive) return;
                lastActive = activeIdx;

                if (counterEl) {
                    counterEl.textContent = `${pad2(activeIdx + 1)} / ${pad2(total)}`;
                }
                if (currentEl) {
                    currentEl.textContent = cards[activeIdx]?.getAttribute('data-stack-title') || '';
                }
                dots.forEach((dot, idx) => {
                    dot.classList.toggle('is-active', idx === activeIdx);
                });
                setCardInteractivity(cards, activeIdx);
            };

            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: section,
                    start: () => `top top+=${getNavHeight()}`,
                    end: () => `+=${Math.round(total * window.innerHeight * cfg.distancePerCard)}`,
                    pin: true,
                    pinSpacing: true,
                    anticipatePin: 1,
                    invalidateOnRefresh: true,
                    scrub: true,
                    onRefresh: () => {
                        section.style.setProperty('--nav-offset', `${getNavHeight()}px`);
                    },
                    onUpdate: (self) => {
                        const t = tl.time();
                        const activeIdx = Math.min(total - 1, Math.max(0, Math.floor(Math.min(t, totalCardsDur - 0.001) / segDur)));
                        updateHud(activeIdx, self.progress);
                    },
                },
            });

            // Build per-card segments
            cards.forEach((card, i) => {
                const segStart = i * segDur;
                tl.addLabel(`card-${i}`, segStart);

                // Card i flies in to center
                tl.to(
                    card,
                    {
                        x: 0,
                        y: 0,
                        rotation: 0,
                        scale: 1,
                        autoAlpha: 1,
                        duration: segDur,
                        ease: 'power3.out',
                    },
                    segStart
                );

                // Earlier cards settle deeper into stack
                for (let j = 0; j < i; j++) {
                    const depth = i - j;
                    const isVisibleLayer = depth < cfg.visibleLayers;
                    tl.to(
                        cards[j],
                        {
                            y: -depth * cfg.offsetY,
                            scale: Math.max(0.75, 1 - depth * cfg.scaleStep),
                            autoAlpha: isVisibleLayer ? 1 : 0,
                            duration: segDur,
                            ease: 'power2.out',
                        },
                        segStart
                    );
                    if (dimOverlays[j]) {
                        tl.to(
                            dimOverlays[j],
                            {
                                opacity: Math.min(0.65, depth * cfg.dimStep),
                                duration: segDur,
                                ease: 'power2.out',
                            },
                            segStart
                        );
                    }
                }
            });

            // Short rest at the end so final card is held before unpinning
            tl.addLabel('rest', totalCardsDur);
            tl.to({}, { duration: restDur }, totalCardsDur);

            updateHud(0, 0);

            return () => {
                section.classList.remove('is-stack');
                section.style.removeProperty('--nav-offset');
                gsap.set(cards, { clearProps: 'all' });
                dimOverlays.forEach((ov) => ov && gsap.set(ov, { clearProps: 'all' }));
                if (progressEl) gsap.set(progressEl, { clearProps: 'all' });
                if (dotsWrap) dotsWrap.innerHTML = '';
                restoreCardsAccessibility(cards);
            };
        };

        mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => setupStack(false));
        mm.add('(max-width: 900px) and (prefers-reduced-motion: no-preference)', () => setupStack(true));
        mm.add('(prefers-reduced-motion: reduce)', () => {
            section.classList.remove('is-stack');
            restoreCardsAccessibility(cards);
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
            return;
        }
        gsap.registerPlugin(ScrollTrigger);

        const sections = document.querySelectorAll('[data-card-stack]');
        if (!sections.length) return;

        sections.forEach(initCardStack);
        ScrollTrigger.refresh();

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => ScrollTrigger.refresh());
        }
        window.addEventListener('load', () => ScrollTrigger.refresh());
    });
})();
