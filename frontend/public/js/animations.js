/* ===================================================================
   AI DailyLife – GSAP Editorial Animations & Page Transitions
   Respects prefers-reduced-motion via gsap.matchMedia().
   =================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const curtain = document.getElementById('pageCurtain');

    // Always reset curtain on bfcache restore
    window.addEventListener('pageshow', (event) => {
        if (event.persisted && curtain && window.gsap) {
            gsap.set(curtain, { scaleY: 0 });
        }
    });

    if (typeof window.gsap === 'undefined') {
        if (curtain) curtain.style.display = 'none';
        return;
    }

    if (window.ScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);
    }

    const mm = gsap.matchMedia();
    const reducedQuery = '(prefers-reduced-motion: reduce)';

    // Helper: safe word-mask splitter preserving assistive text
    function splitHeadingWords(el) {
        if (!el || el.dataset.splitDone === 'true') return [];
        const originalText = el.textContent.trim();
        if (!originalText) return [];
        el.setAttribute('aria-label', originalText);
        el.dataset.splitDone = 'true';

        const words = originalText.split(/\s+/);
        el.innerHTML = words
            .map(
                (word) =>
                    `<span class="reveal-word-wrap" aria-hidden="true"><span class="reveal-word">${word}</span></span>`
            )
            .join(' ');
        return Array.from(el.querySelectorAll('.reveal-word'));
    }

    // Helper: numeric count-up reading real DOM values
    function animateCountUps(container = document) {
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

    // Full Motion Branch
    mm.add('(prefers-reduced-motion: no-preference)', () => {
        // 0. Website Opening Loading Animation + Opening Transition
        const preloader = document.getElementById('sitePreloader');
        const preloaderBar = document.getElementById('preloaderBar');
        const preloaderPct = document.getElementById('preloaderPct');
        const skipPreloader = document.documentElement.classList.contains('preloader-done');

        if (preloader && !skipPreloader) {
            const pctState = { val: 0 };
            if (curtain) gsap.set(curtain, { scaleY: 1, transformOrigin: 'top' });

            const tl = gsap.timeline({
                onComplete: () => {
                    document.documentElement.classList.add('preloader-done');
                    preloader.style.display = 'none';
                },
            });
            if (preloaderBar) {
                tl.to(preloaderBar, { scaleX: 1, duration: 0.75, ease: 'power2.inOut' }, 0);
            }
            if (preloaderPct) {
                tl.to(
                    pctState,
                    {
                        val: 100,
                        duration: 0.75,
                        ease: 'power2.inOut',
                        onUpdate: () => {
                            preloaderPct.textContent = `${String(Math.round(pctState.val)).padStart(2, '0')}%`;
                        },
                    },
                    0
                );
            }
            tl.to(preloader, { yPercent: -100, duration: 0.48, ease: 'power3.inOut' });
            if (curtain) {
                tl.to(curtain, { scaleY: 0, duration: 0.42, ease: 'power3.inOut', clearProps: 'transform' }, '-=0.22');
            }
        } else if (curtain) {
            // Internal navigation opening curtain reveal
            gsap.fromTo(
                curtain,
                { scaleY: 1, transformOrigin: 'top' },
                { scaleY: 0, duration: 0.38, ease: 'power3.inOut', clearProps: 'transform' }
            );
        }

        // 2. Internal Link Page Transition
        document.querySelectorAll('a[href]').forEach((link) => {
            link.addEventListener('click', (e) => {
                if (
                    e.defaultPrevented ||
                    e.metaKey ||
                    e.ctrlKey ||
                    e.shiftKey ||
                    e.altKey ||
                    link.target === '_blank' ||
                    link.hasAttribute('download')
                ) {
                    return;
                }
                const rawHref = link.getAttribute('href') || '';
                if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) return;

                let url;
                try {
                    url = new URL(link.href, window.location.origin);
                } catch (_) {
                    return;
                }
                if (url.origin !== window.location.origin) return;
                if (url.pathname === window.location.pathname && url.search === window.location.search && url.hash) {
                    return;
                }

                if (curtain) {
                    e.preventDefault();
                    try { sessionStorage.setItem('aixplore-internal-nav', '1'); } catch (_) {}
                    gsap.fromTo(
                        curtain,
                        { scaleY: 0, transformOrigin: 'bottom' },
                        {
                            scaleY: 1,
                            duration: 0.26,
                            ease: 'power3.inOut',
                            onComplete: () => {
                                window.location.href = link.href;
                            },
                        }
                    );
                }
            });
        });

        // 3. Flash Alerts Entrance
        const alerts = document.querySelectorAll('.alert');
        if (alerts.length) {
            gsap.from(alerts, { y: -10, autoAlpha: 0, duration: 0.35, stagger: 0.08, ease: 'power2.out', clearProps: 'all' });
        }

        // 4. Magnetic Primary CTA on Fine Pointer Devices
        if (window.matchMedia('(pointer: fine)').matches) {
            document.querySelectorAll('.btn-primary').forEach((btn) => {
                btn.addEventListener('mousemove', (e) => {
                    const rect = btn.getBoundingClientRect();
                    const x = (e.clientX - rect.left - rect.width / 2) * 0.16;
                    const y = (e.clientY - rect.top - rect.height / 2) * 0.16;
                    gsap.to(btn, { x, y, duration: 0.2, ease: 'power2.out' });
                });
                btn.addEventListener('mouseleave', () => {
                    gsap.to(btn, { x: 0, y: 0, duration: 0.3, ease: 'power2.out', clearProps: 'transform' });
                });
            });
        }

        // 5. Auth & Home Pages Entrance & SVG Pulse
        if (document.querySelector('.auth-split-layout') || document.querySelector('.auth-container') || document.querySelector('.home-hero')) {
            const authTitle = document.querySelector('.auth-hero-title');
            if (authTitle && !authTitle.querySelector('em')) {
                const words = splitHeadingWords(authTitle);
                if (words.length) {
                    gsap.from(words, { yPercent: 105, duration: 0.6, stagger: 0.04, ease: 'power3.out', clearProps: 'transform' });
                }
            } else {
                gsap.from('.auth-left-hero > *, .home-hero-copy > *', { y: 18, autoAlpha: 0, duration: 0.5, stagger: 0.07, ease: 'power2.out', clearProps: 'all' });
            }
            gsap.from('.auth-card, .auth-container, .home-hero .auth-svg-wrap', { y: 20, autoAlpha: 0, duration: 0.55, delay: 0.1, ease: 'power3.out', clearProps: 'all' });

            const pulseRing = document.querySelector('.ai-pulse-ring');
            if (pulseRing) {
                gsap.to(pulseRing, { scale: 1.25, opacity: 0.12, transformOrigin: 'center center', duration: 1.8, repeat: -1, yoyo: true, ease: 'sine.inOut' });
            }
        }

        // Home Page 3D Animations (Orbital Stage, 3D Card Tilt, Sectors & Giant Footer)
        if (document.querySelector('.home-page')) {
            // Subtle continuous 3D orbit rotation
            const orbit1 = document.querySelector('.hero-3d-orbit.orbit-1');
            const orbit2 = document.querySelector('.hero-3d-orbit.orbit-2');
            if (orbit1) {
                gsap.to(orbit1, { rotationZ: 360, duration: 22, repeat: -1, ease: 'none' });
            }
            if (orbit2) {
                gsap.to(orbit2, { rotationZ: -360, duration: 16, repeat: -1, ease: 'none' });
            }

            // Slim marquee
            const homeMarquee = document.querySelector('.home-page .sector-marquee-track');
            if (homeMarquee) {
                gsap.to(homeMarquee, { xPercent: -50, duration: 24, repeat: -1, ease: 'none' });
            }

            // Mouse-tracked 3D perspective tilt on fine-pointer devices
            if (window.matchMedia('(pointer: fine)').matches) {
                document.querySelectorAll('[data-tilt-3d]').forEach((card) => {
                    const rotX = gsap.quickTo(card, 'rotationX', { duration: 0.35, ease: 'power2.out' });
                    const rotY = gsap.quickTo(card, 'rotationY', { duration: 0.35, ease: 'power2.out' });
                    gsap.set(card, { transformPerspective: 1000, transformStyle: 'preserve-3d' });

                    card.addEventListener('mousemove', (e) => {
                        const rect = card.getBoundingClientRect();
                        const nx = (e.clientX - rect.left) / rect.width - 0.5;
                        const ny = (e.clientY - rect.top) / rect.height - 0.5;
                        rotY(nx * 12);
                        rotX(-ny * 12);
                    });
                    card.addEventListener('mouseleave', () => {
                        rotX(0);
                        rotY(0);
                    });
                });
            }

            if (window.ScrollTrigger) {
                // Capability meters on home page
                const homeCapGrid = document.querySelector('#home-paradigms .capability-grid');
                if (homeCapGrid) {
                    gsap.from('#home-paradigms .capability-meter i', {
                        scaleX: 0,
                        duration: 0.65,
                        stagger: 0.04,
                        ease: 'power2.out',
                        clearProps: 'transform',
                        scrollTrigger: { trigger: homeCapGrid, start: 'top 85%', once: true },
                    });
                }

                // 5-step Human + AI scrubbed connector line on home page
                const homeConnector = document.getElementById('workflowConnectorProgress');
                const homeWorkflowWrap = document.querySelector('#home-collaboration .workflow-track-wrap');
                const homeSteps = document.querySelectorAll('#home-collaboration .workflow-step');
                if (homeConnector && homeWorkflowWrap) {
                    gsap.to(homeConnector, {
                        scaleX: 1,
                        ease: 'none',
                        scrollTrigger: {
                            trigger: homeWorkflowWrap,
                            start: 'top 80%',
                            end: 'bottom 58%',
                            scrub: 0.4,
                            onUpdate: (self) => {
                                const activeIdx = Math.min(homeSteps.length - 1, Math.floor(self.progress * homeSteps.length));
                                homeSteps.forEach((step, idx) => {
                                    step.classList.toggle('is-active', idx <= activeIdx && self.progress > 0.02);
                                });
                            },
                        },
                    });
                }
            }
        }

        const siteFooter = document.getElementById('siteFooter');
        if (siteFooter && window.ScrollTrigger) {
            gsap.from('#siteFooter .footer-grid > *', {
                y: 16,
                autoAlpha: 0,
                duration: 0.45,
                stagger: 0.08,
                ease: 'power2.out',
                clearProps: 'all',
                scrollTrigger: {
                    trigger: siteFooter,
                    start: 'top 95%',
                    once: true,
                    refreshPriority: -1,
                },
            });

            // Giant AIXPLORE 3D character flip-up animation (refreshPriority: -1 so it calculates AFTER pinned card-stack)
            const giantChars = document.querySelectorAll('#footerGiantBrand .giant-char');
            if (giantChars.length) {
                gsap.from(giantChars, {
                    rotationX: -85,
                    y: 52,
                    z: -40,
                    autoAlpha: 0,
                    transformPerspective: 900,
                    transformOrigin: '50% 50% -26px',
                    duration: 0.85,
                    stagger: 0.055,
                    ease: 'power3.out',
                    clearProps: 'opacity,visibility,transform',
                    scrollTrigger: {
                        trigger: '#footerGiantBrand',
                        start: 'top 98%',
                        once: true,
                        refreshPriority: -1,
                    },
                });
            }
        }

        // 6. Dashboard Animations
        if (document.querySelector('.dashboard-wrapper')) {
            const heroTitle = document.querySelector('.banner-title');
            const words = splitHeadingWords(heroTitle);
            if (words.length) {
                gsap.from(words, { yPercent: 105, duration: 0.55, stagger: 0.04, ease: 'power3.out', clearProps: 'transform' });
            }
            gsap.from('.hero-stat-bento, .stat-tile', { y: 16, autoAlpha: 0, duration: 0.45, stagger: 0.07, ease: 'power2.out', clearProps: 'all' });
            animateCountUps(document.querySelector('.dashboard-wrapper'));

            // Slim marquee
            const marqueeTrack = document.querySelector('.sector-marquee-track');
            if (marqueeTrack) {
                gsap.to(marqueeTrack, { xPercent: -50, duration: 24, repeat: -1, ease: 'none' });
            }
        }

        // 7. Explorer Animations
        if (document.querySelector('.industry-detail-block')) {
            if (window.ScrollTrigger) {
                document.querySelectorAll('.industry-detail-block').forEach((block) => {
                    gsap.from(block, {
                        y: 22,
                        autoAlpha: 0,
                        duration: 0.5,
                        ease: 'power2.out',
                        clearProps: 'all',
                        scrollTrigger: { trigger: block, start: 'top 88%', once: true },
                    });
                });

                // Capability meters
                const capGrid = document.querySelector('.capability-grid');
                if (capGrid) {
                    gsap.from('.capability-meter i', {
                        scaleX: 0,
                        duration: 0.65,
                        stagger: 0.04,
                        ease: 'power2.out',
                        clearProps: 'transform',
                        scrollTrigger: { trigger: capGrid, start: 'top 85%', once: true },
                    });
                }

                // Comparison table rows
                const compTable = document.querySelector('.comparison-table');
                if (compTable) {
                    gsap.from('.comparison-table tbody tr', {
                        y: 12,
                        autoAlpha: 0,
                        duration: 0.4,
                        stagger: 0.05,
                        ease: 'power2.out',
                        clearProps: 'all',
                        scrollTrigger: { trigger: compTable, start: 'top 88%', once: true },
                    });
                }

                // 5-step Human + AI scrubbed connector line
                const connector = document.getElementById('workflowConnectorProgress');
                const workflowWrap = document.querySelector('.workflow-track-wrap');
                const steps = document.querySelectorAll('.workflow-step');
                if (connector && workflowWrap) {
                    gsap.to(connector, {
                        scaleX: 1,
                        ease: 'none',
                        scrollTrigger: {
                            trigger: workflowWrap,
                            start: 'top 78%',
                            end: 'bottom 55%',
                            scrub: 0.4,
                            onUpdate: (self) => {
                                const activeIdx = Math.min(steps.length - 1, Math.floor(self.progress * steps.length));
                                steps.forEach((step, idx) => {
                                    step.classList.toggle('is-active', idx <= activeIdx && self.progress > 0.02);
                                });
                            },
                        },
                    });
                }
            }
        }

        // 8. Profile Page
        if (document.querySelector('.profile-page')) {
            gsap.from('.profile-header, .profile-details', { y: 16, autoAlpha: 0, duration: 0.45, stagger: 0.08, ease: 'power2.out', clearProps: 'all' });
        }

        // 9. Admin Portal (Subdued)
        if (document.querySelector('.admin-wrapper')) {
            animateCountUps(document.querySelector('.admin-wrapper'));
            gsap.from('.student-row', { y: 10, autoAlpha: 0, duration: 0.35, stagger: 0.03, ease: 'power2.out', clearProps: 'all' });
            gsap.from('.admin-progress-fill', { scaleX: 0, duration: 0.7, stagger: 0.06, ease: 'power2.out', clearProps: 'transform' });
        }
    });

    // Reduced Motion Branch: ensure curtain & preloader are hidden immediately
    mm.add(reducedQuery, () => {
        if (curtain) gsap.set(curtain, { scaleY: 0 });
        const preloader = document.getElementById('sitePreloader');
        if (preloader) {
            preloader.style.display = 'none';
            document.documentElement.classList.add('preloader-done');
            try { sessionStorage.setItem('ai-dailylife-visited', '1'); } catch (_) {}
        }
    });

    // Visual-only Hooks for Quiz & Chat (never block logic or network calls)
    const isReduced = () => window.matchMedia(reducedQuery).matches;

    window.aiDailyLifeAnimations = {
        animateQuizQuestion() {
            if (isReduced()) return;
            const box = document.getElementById('questionBox');
            const options = document.querySelectorAll('#optionsContainer .option-item');
            if (box) gsap.fromTo(box, { y: 8, opacity: 0.7 }, { y: 0, opacity: 1, duration: 0.25, ease: 'power2.out', clearProps: 'all' });
            if (options.length) gsap.from(options, { y: 10, opacity: 0, duration: 0.22, stagger: 0.035, ease: 'power2.out', clearProps: 'all' });
        },
        animateQuizFeedback(el, isCorrect) {
            if (isReduced() || !el) return;
            if (isCorrect) {
                gsap.fromTo(el, { scale: 0.98, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: 'power2.out', clearProps: 'all' });
            } else {
                gsap.fromTo(el, { x: -6 }, { x: 0, duration: 0.32, ease: 'elastic.out(1, 0.35)', clearProps: 'transform' });
            }
        },
        animateQuizResult(score, total) {
            const ring = document.getElementById('scoreRingFg');
            const circumference = 408;
            const targetOffset = total > 0 ? circumference * (1 - score / total) : circumference;
            if (isReduced()) {
                if (ring) ring.style.strokeDashoffset = String(targetOffset);
                return;
            }
            if (ring) {
                gsap.fromTo(ring, { strokeDashoffset: circumference }, { strokeDashoffset: targetOffset, duration: 0.9, ease: 'power3.out' });
            }
            const scoreEl = document.getElementById('finalScoreDisplay');
            if (scoreEl) {
                const state = { val: 0 };
                gsap.to(state, {
                    val: score,
                    duration: 0.8,
                    ease: 'power2.out',
                    onUpdate: () => {
                        scoreEl.textContent = String(Math.round(state.val));
                    },
                });
            }
        },
        animateChatOpen(chatWindow) {
            if (isReduced() || !chatWindow) return;
            gsap.fromTo(chatWindow, { scale: 0.94, y: 12, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.24, ease: 'power3.out', clearProps: 'all' });
        },
        animateChatMessage(msgDiv) {
            if (isReduced() || !msgDiv) return;
            gsap.from(msgDiv, { y: 8, opacity: 0, duration: 0.22, ease: 'power2.out', clearProps: 'all' });
        },
    };
});
