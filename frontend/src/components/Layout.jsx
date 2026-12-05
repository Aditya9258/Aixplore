import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

gsap.registerPlugin(ScrollTrigger);

const BREADCRUMB_LABELS = {
    '/dashboard': 'Dashboard',
    '/explorer': 'AI Explorer',
    '/quiz': 'Knowledge Quiz',
    '/profile': 'My Profile',
    '/admin': 'Admin Panel',
};

export default function Layout({ children }) {
    const { theme, toggleTheme } = useTheme();
    const { user, logout, flashes, dismissFlash } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const [loaderDone, setLoaderDone] = useState(false);
    const [navHidden, setNavHidden] = useState(false);

    const preloaderRef = useRef(null);
    const shutterRef = useRef(null);
    const shutterBrandRef = useRef(null);
    const mainRef = useRef(null);
    const footerRef = useRef(null);
    const lenisRef = useRef(null);

    // 1. Initialize Lenis Smooth Scroll + GSAP ScrollTrigger sync + Navbar hide/show
    useEffect(() => {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) return;

        const lenis = new Lenis({
            duration: 1.1,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
        });
        lenisRef.current = lenis;
        window.__aiDailyLifeLenis = lenis;

        lenis.on('scroll', ScrollTrigger.update);
        lenis.on('scroll', ({ direction, scroll }) => {
            if (scroll > 96 && direction > 0) setNavHidden(true);
            else setNavHidden(false);
        });

        const tickerFn = (time) => lenis.raf(time * 1000);
        gsap.ticker.add(tickerFn);
        gsap.ticker.lagSmoothing(0);

        return () => {
            gsap.ticker.remove(tickerFn);
            lenis.destroy();
            lenisRef.current = null;
            delete window.__aiDailyLifeLenis;
        };
    }, []);

    // 2. Scroll to top or #hash on route change
    useEffect(() => {
        const lenis = lenisRef.current;
        const getOffset = () => {
            const nav = document.getElementById('mainNavbar');
            const exp = document.getElementById('explorerNavBar');
            return -((nav ? nav.offsetHeight : 0) + (exp ? exp.offsetHeight : 0) + 16);
        };

        if (location.hash) {
            setTimeout(() => {
                const target = document.querySelector(location.hash);
                if (target) {
                    if (lenis) lenis.scrollTo(target, { offset: getOffset() });
                    else target.scrollIntoView();
                }
                ScrollTrigger.refresh();
            }, 80);
        } else {
            if (lenis) lenis.scrollTo(0, { immediate: true });
            else window.scrollTo(0, 0);
            setTimeout(() => ScrollTrigger.refresh(), 60);
        }
    }, [location.pathname, location.hash]);

    // 3. Two-Stage Opening Loader -> 5-Blade Opening Screen (runs once on mount)
    useEffect(() => {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) {
            setLoaderDone(true);
            return;
        }

        const fallback = setTimeout(() => setLoaderDone(true), 3200);
        const ctx = gsap.context(() => {
            const preloader = preloaderRef.current;
            const shutter = shutterRef.current;
            const shutterBrand = shutterBrandRef.current;
            const blades = shutter ? shutter.querySelectorAll('.shutter-blade') : [];

            if (!preloader || !shutter) {
                setLoaderDone(true);
                return;
            }

            gsap.set(shutterBrand, { autoAlpha: 0, y: 18, scale: 0.95 });

            const tl = gsap.timeline({
                onComplete: () => {
                    clearTimeout(fallback);
                    setLoaderDone(true);
                    ScrollTrigger.refresh();
                },
            });

            tl.to('.loader-orbital-wrap, .loader-status', {
                scale: 0.85,
                autoAlpha: 0,
                duration: 0.32,
                delay: 0.65,
                ease: 'power2.in',
            })
                .to(preloader, { autoAlpha: 0, duration: 0.25, ease: 'power2.out' }, '-=0.05')
                .to(shutterBrand, { autoAlpha: 1, y: 0, scale: 1, duration: 0.42, ease: 'power3.out' }, '-=0.1')
                .to(shutterBrand, { autoAlpha: 0, y: -20, duration: 0.28, delay: 0.35, ease: 'power2.in' })
                .to(
                    blades,
                    {
                        scaleY: 0,
                        duration: 0.65,
                        stagger: { each: 0.06, from: 'center' },
                        ease: 'power4.inOut',
                    },
                    '-=0.08'
                );

            if (mainRef.current) {
                tl.fromTo(
                    mainRef.current,
                    { scale: 1.02, autoAlpha: 0.7 },
                    { scale: 1, autoAlpha: 1, duration: 0.55, ease: 'power3.out', clearProps: 'transform,opacity,visibility' },
                    '-=0.45'
                );
            }
        });

        return () => {
            clearTimeout(fallback);
            ctx.revert();
        };
    }, []);

    // 4. Giant AIXPLORE 3D Footer Character Flip-Up Animation
    useEffect(() => {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced || !footerRef.current) return;

        const ctx = gsap.context(() => {
            gsap.from('#siteFooter .footer-grid > *', {
                y: 16,
                autoAlpha: 0,
                duration: 0.45,
                stagger: 0.08,
                ease: 'power2.out',
                clearProps: 'all',
                scrollTrigger: { trigger: '#siteFooter', start: 'top 95%', once: true, refreshPriority: -1 },
            });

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
                    scrollTrigger: { trigger: '#footerGiantBrand', start: 'top 98%', once: true, refreshPriority: -1 },
                });
            }
        }, footerRef);

        return () => ctx.revert();
    }, [location.pathname]);

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const breadcrumbLabel = BREADCRUMB_LABELS[location.pathname];

    return (
        <>
            {!loaderDone && (
                <>
                    <div id="sitePreloader" ref={preloaderRef} className="site-preloader" aria-hidden="true">
                        <div className="loader-orbital-wrap">
                            <div className="loader-ring loader-ring-outer" />
                            <div className="loader-ring loader-ring-inner" />
                            <span className="loader-monogram">AX</span>
                        </div>
                        <div className="loader-status">
                            <span className="loader-dot" />
                            <span>LOADING AIXPLORE</span>
                        </div>
                    </div>

                    <div id="openingShutter" ref={shutterRef} className="opening-shutter" aria-hidden="true">
                        <div className="shutter-blades">
                            <div className="shutter-blade" />
                            <div className="shutter-blade" />
                            <div className="shutter-blade" />
                            <div className="shutter-blade" />
                            <div className="shutter-blade" />
                        </div>
                        <div className="shutter-brand" ref={shutterBrandRef}>
                            <span className="eyebrow">06 SECTORS · FIELD GUIDE</span>
                            <div className="shutter-wordmark">AI<em>XPLORE</em></div>
                        </div>
                    </div>
                </>
            )}

            <nav className={`navbar${navHidden ? ' nav-hidden' : ''}`} id="mainNavbar">
                <div className="nav-container">
                    <Link to={user ? '/dashboard' : '/'} className="nav-brand">
                        <span className="brand-title">AI<span>XPLORE</span></span>
                    </Link>

                    {user ? (
                        <>
                            <ul className="nav-links">
                                <li className="nav-item">
                                    <Link to="/dashboard" className={location.pathname === '/dashboard' ? 'active' : ''}>Dashboard</Link>
                                </li>
                                <li className="nav-item">
                                    <Link to="/explorer" className={location.pathname === '/explorer' ? 'active' : ''}>AI Explorer</Link>
                                </li>
                                <li className="nav-item">
                                    <Link to="/quiz" className={location.pathname === '/quiz' ? 'active' : ''}>Knowledge Quiz</Link>
                                </li>
                                {user.is_admin && (
                                    <li className="nav-item">
                                        <Link to="/admin" className={location.pathname === '/admin' ? 'active' : ''}>Admin Panel</Link>
                                    </li>
                                )}
                            </ul>

                            <div className="nav-user">
                                <Link to="/profile" className="user-badge" title="View your profile" aria-label={`View profile for ${user.name}`}>
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <circle cx="12" cy="8" r="5" />
                                        <path d="M20 21a8 8 0 0 0-16 0" />
                                    </svg>
                                    <span>{user.name}</span>
                                </Link>
                                <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm" title="Log Out" aria-label="Log Out">
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                        <polyline points="16 17 21 12 16 7" />
                                        <line x1="21" x2="9" y1="12" y2="12" />
                                    </svg>
                                </button>
                                <button
                                    id="themeToggle"
                                    className="theme-toggle"
                                    type="button"
                                    onClick={toggleTheme}
                                    aria-pressed={theme === 'light'}
                                    aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                                >
                                    <ThemeIcon light={theme === 'light'} />
                                    <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <ul className="nav-links">
                                <li className="nav-item">
                                    <Link to="/#hero" className={location.pathname === '/' ? 'active' : ''}>Overview</Link>
                                </li>
                                <li className="nav-item">
                                    <Link to="/#home-sectors">06 Sectors</Link>
                                </li>
                                <li className="nav-item">
                                    <Link to="/#home-paradigms">Comparison</Link>
                                </li>
                                <li className="nav-item">
                                    <Link to="/#home-collaboration">Human + AI</Link>
                                </li>
                            </ul>

                            <div className="nav-user">
                                <Link to="/login" className="btn btn-secondary btn-sm">Login</Link>
                                <Link to="/signup" className="btn btn-primary btn-sm">Sign Up</Link>
                                <button
                                    id="themeToggle"
                                    className="theme-toggle"
                                    type="button"
                                    onClick={toggleTheme}
                                    aria-pressed={theme === 'light'}
                                    aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                                >
                                    <ThemeIcon light={theme === 'light'} />
                                    <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </nav>

            {user && breadcrumbLabel && (
                <nav className="breadcrumb-nav" aria-label="Breadcrumb">
                    <ol>
                        {location.pathname !== '/dashboard' && (
                            <li><Link to="/dashboard">Home</Link></li>
                        )}
                        <li aria-current="page">{breadcrumbLabel}</li>
                    </ol>
                </nav>
            )}

            <div className="flash-container">
                {flashes.map((f) => (
                    <div key={f.id} className={`alert alert-${f.category}`}>
                        <span>{f.message}</span>
                        <button className="alert-close" type="button" aria-label="Dismiss alert" onClick={() => dismissFlash(f.id)}>&times;</button>
                    </div>
                ))}
            </div>

            <main className="main-wrapper" ref={mainRef}>
                {children}
            </main>

            <footer className="footer" id="siteFooter" ref={footerRef}>
                <div className="footer-grid">
                    <div className="footer-brand-col">
                        <Link to={user ? '/dashboard' : '/'} className="nav-brand">
                            <span className="brand-title">AI<span>XPLORE</span></span>
                        </Link>
                        <p className="footer-desc">
                            An interactive single-page field guide to how Artificial Intelligence operates across six everyday industries, built with React, Express &amp; MongoDB.
                        </p>
                    </div>

                    <div className="footer-col">
                        <p className="eyebrow">Navigate</p>
                        <ul className="footer-links">
                            {user ? (
                                <>
                                    <li><Link to="/dashboard">Dashboard</Link></li>
                                    <li><Link to="/explorer">AI Applications Explorer</Link></li>
                                    <li><Link to="/quiz">15-Question Quiz</Link></li>
                                    <li><Link to="/profile">My Profile</Link></li>
                                </>
                            ) : (
                                <>
                                    <li><Link to="/#hero">Overview</Link></li>
                                    <li><Link to="/#home-sectors">06 Sectors</Link></li>
                                    <li><Link to="/#home-paradigms">Comparison</Link></li>
                                    <li><Link to="/#home-collaboration">Human + AI</Link></li>
                                </>
                            )}
                        </ul>
                    </div>

                    <div className="footer-col">
                        <p className="eyebrow">Account &amp; Admin</p>
                        <ul className="footer-links">
                            <li><Link to="/login">Student Login</Link></li>
                            <li><Link to="/signup">Create Account</Link></li>
                            <li><Link to="/admin">Administrator Portal</Link></li>
                        </ul>
                    </div>
                </div>

                <div className="footer-giant-brand" id="footerGiantBrand" aria-label="AIXPLORE">
                    <span className="footer-giant-word" aria-hidden="true">
                        {'AIXPLORE'.split('').map((ch, idx) => (
                            <span key={idx} className="giant-char">{ch}</span>
                        ))}
                    </span>
                </div>

                <div className="footer-bottom">
                    <span>&copy; {new Date().getFullYear()} <strong>AIXPLORE</strong>. Built with React, Express &amp; MongoDB.</span>
                    <span className="eyebrow">06 Sectors · Human + AI</span>
                </div>
            </footer>
        </>
    );
}

function ThemeIcon({ light }) {
    return light ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
    ) : (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" /><path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" /><path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />
        </svg>
    );
}
