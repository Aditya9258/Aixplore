import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';

export default function LoginPage() {
    const { user, setUser, addFlash } = useAuth();
    const navigate = useNavigate();
    const rootRef = useRef(null);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(true);
    const [showPwd, setShowPwd] = useState(false);

    useEffect(() => {
        if (user || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !rootRef.current) return;
        const ctx = gsap.context(() => {
            gsap.from('.auth-left-hero > *', { y: 18, autoAlpha: 0, duration: 0.5, stagger: 0.07, ease: 'power2.out', clearProps: 'all' });
            gsap.from('.auth-card', { y: 20, autoAlpha: 0, duration: 0.55, delay: 0.1, ease: 'power3.out', clearProps: 'all' });
            gsap.to('.ai-pulse-ring', { scale: 1.25, opacity: 0.12, transformOrigin: 'center center', duration: 1.8, repeat: -1, yoyo: true, ease: 'sine.inOut' });
        }, rootRef);
        return () => ctx.revert();
    }, [user]);

    if (user) return <Navigate to={user.is_admin ? '/admin' : '/dashboard'} replace />;

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await apiFetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password, remember }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                addFlash(data.message || 'Invalid email or password.', 'danger');
                return;
            }
            setUser(data.user);
            addFlash(data.message, 'success');
            navigate(data.user.is_admin ? '/admin' : '/dashboard');
        } catch {
            addFlash('Unable to log in right now.', 'danger');
        }
    };

    return (
        <div className="auth-split-layout" ref={rootRef}>
            <section className="auth-left-hero">
                <p className="eyebrow">MCA Field Guide · 06 Industries</p>
                <h1 className="auth-hero-title">
                    How <em>Artificial Intelligence</em><br />operates in daily life.
                </h1>
                <p className="auth-hero-desc">
                    Explore real-world AI architectures across six sectors, compare rule-based software with machine learning, and test your understanding with a 15-question assessment.
                </p>
                <AuthNetworkSvg />
                <div className="auth-sector-index">
                    <span><strong>01</strong> Education</span>
                    <span><strong>02</strong> Healthcare</span>
                    <span><strong>03</strong> Banking</span>
                    <span><strong>04</strong> Transportation</span>
                    <span><strong>05</strong> Entertainment</span>
                    <span><strong>06</strong> Software Dev</span>
                </div>
            </section>

            <section className="auth-right-panel">
                <div className="auth-card">
                    <p className="eyebrow">Student Sign In</p>
                    <h2 className="auth-card-title">Welcome Back</h2>
                    <p className="auth-card-subtitle">Sign in to continue exploring AI applications and tracking your quiz progress.</p>

                    <form onSubmit={handleSubmit} noValidate>
                        <div className="auth-input-group">
                            <label htmlFor="email" className="auth-input-label">Email Address</label>
                            <div className="auth-input-box">
                                <input id="email" type="email" className="auth-text-input" placeholder="student@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
                            </div>
                        </div>

                        <div className="auth-input-group">
                            <label htmlFor="password" className="auth-input-label">Password</label>
                            <div className="auth-input-box">
                                <input id="password" type={showPwd ? 'text' : 'password'} className="auth-text-input" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                                <button type="button" className="auth-toggle-pwd" id="togglePasswordBtn" onClick={() => setShowPwd((v) => !v)} aria-pressed={showPwd}>
                                    <i id="passwordIcon" aria-hidden="true">{showPwd ? 'Hide' : 'Show'}</i>
                                </button>
                            </div>
                        </div>

                        <div className="auth-row-options">
                            <label className="auth-checkbox-wrap">
                                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                                <span>Remember me</span>
                            </label>
                            <button type="button" className="auth-forgot-link" style={{ background: 'none', border: 0, cursor: 'pointer' }} onClick={() => alert('Please use your registered email and password.')}>
                                Forgot Password?
                            </button>
                        </div>

                        <button type="submit" className="btn btn-primary btn-block">Sign In &rarr;</button>
                        <div className="auth-bottom-switch-link">
                            Don't have an account? <Link to="/signup">Create one here</Link>
                        </div>
                    </form>
                </div>
            </section>
        </div>
    );
}

export function AuthNetworkSvg() {
    return (
        <div className="auth-svg-wrap" aria-hidden="true">
            <svg viewBox="0 0 480 220" className="auth-network-svg" xmlns="http://www.w3.org/2000/svg">
                <g stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.2">
                    <line x1="240" y1="110" x2="72" y2="42" />
                    <line x1="240" y1="110" x2="240" y2="28" />
                    <line x1="240" y1="110" x2="408" y2="42" />
                    <line x1="240" y1="110" x2="72" y2="178" />
                    <line x1="240" y1="110" x2="240" y2="192" />
                    <line x1="240" y1="110" x2="408" y2="178" />
                </g>
                <circle className="ai-pulse-ring" cx="240" cy="110" r="34" fill="none" stroke="var(--accent)" strokeOpacity="0.45" strokeWidth="1" />
                <circle cx="240" cy="110" r="24" fill="var(--bg-elevated)" stroke="var(--accent)" strokeWidth="1.5" />
                <text x="240" y="115" textAnchor="middle" fill="var(--text-primary)" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="600">AI</text>
                <g fontFamily="JetBrains Mono, monospace" fontSize="10" fill="var(--text-muted)">
                    <rect x="20" y="26" width="104" height="30" rx="4" fill="var(--bg-elevated)" stroke="var(--border-strong)" />
                    <text x="72" y="45" textAnchor="middle">01 EDUCATION</text>
                    <rect x="184" y="12" width="112" height="30" rx="4" fill="var(--bg-elevated)" stroke="var(--border-strong)" />
                    <text x="240" y="31" textAnchor="middle">02 HEALTHCARE</text>
                    <rect x="356" y="26" width="104" height="30" rx="4" fill="var(--bg-elevated)" stroke="var(--border-strong)" />
                    <text x="408" y="45" textAnchor="middle">03 BANKING</text>
                    <rect x="12" y="164" width="120" height="30" rx="4" fill="var(--bg-elevated)" stroke="var(--border-strong)" />
                    <text x="72" y="183" textAnchor="middle">04 TRANSPORT</text>
                    <rect x="176" y="178" width="128" height="30" rx="4" fill="var(--bg-elevated)" stroke="var(--border-strong)" />
                    <text x="240" y="197" textAnchor="middle">05 ENTERTAINMENT</text>
                    <rect x="352" y="164" width="112" height="30" rx="4" fill="var(--bg-elevated)" stroke="var(--border-strong)" />
                    <text x="408" y="183" textAnchor="middle">06 SOFTWARE</text>
                </g>
            </svg>
        </div>
    );
}
