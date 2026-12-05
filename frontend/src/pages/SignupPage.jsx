import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { useAuth } from '../context/AuthContext';
import { AuthNetworkSvg } from './LoginPage';
import { apiFetch } from '../utils/api';

export default function SignupPage() {
    const { user, addFlash } = useAuth();
    const navigate = useNavigate();
    const rootRef = useRef(null);

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPwd, setShowPwd] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    useEffect(() => {
        if (user || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !rootRef.current) return;
        const ctx = gsap.context(() => {
            gsap.from('.auth-left-hero > *', { y: 18, autoAlpha: 0, duration: 0.5, stagger: 0.07, ease: 'power2.out', clearProps: 'all' });
            gsap.from('.auth-card', { y: 20, autoAlpha: 0, duration: 0.55, delay: 0.1, ease: 'power3.out', clearProps: 'all' });
            gsap.to('.ai-pulse-ring', { scale: 1.25, opacity: 0.12, transformOrigin: 'center center', duration: 1.8, repeat: -1, yoyo: true, ease: 'sine.inOut' });
        }, rootRef);
        return () => ctx.revert();
    }, [user]);

    if (user) return <Navigate to="/dashboard" replace />;

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await apiFetch('/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password, confirm_password: confirmPassword }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                addFlash(data.message || 'Registration failed.', 'danger');
                return;
            }
            addFlash(data.message, 'success');
            navigate('/login');
        } catch {
            addFlash('Registration failed. Please try again.', 'danger');
        }
    };

    return (
        <div className="auth-split-layout" ref={rootRef}>
            <section className="auth-left-hero">
                <p className="eyebrow">MCA Field Guide · 06 Industries</p>
                <h1 className="auth-hero-title">
                    A structured guide to <em>AI</em><br />in everyday systems.
                </h1>
                <p className="auth-hero-desc">
                    Create a student account to track explored sectors, review the Traditional vs. Automation vs. AI matrix, and record your 15-question quiz results.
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
                    <p className="eyebrow">Student Registration</p>
                    <h2 className="auth-card-title">Create Account</h2>
                    <p className="auth-card-subtitle">Join AIXPLORE to explore all six industry modules and test your knowledge.</p>

                    <form onSubmit={handleSubmit} noValidate>
                        <div className="auth-input-group">
                            <label htmlFor="name" className="auth-input-label">Full Name</label>
                            <div className="auth-input-box">
                                <input id="name" type="text" className="auth-text-input" placeholder="e.g. Alex Johnson" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
                            </div>
                        </div>

                        <div className="auth-input-group">
                            <label htmlFor="email" className="auth-input-label">Email Address</label>
                            <div className="auth-input-box">
                                <input id="email" type="email" className="auth-text-input" placeholder="student@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                            </div>
                        </div>

                        <div className="auth-input-group">
                            <label htmlFor="password" className="auth-input-label">Password</label>
                            <div className="auth-input-box">
                                <input id="password" type={showPwd ? 'text' : 'password'} className="auth-text-input" placeholder="Create a password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required />
                                <button type="button" className="auth-toggle-pwd" id="togglePasswordBtn" onClick={() => setShowPwd((v) => !v)} aria-pressed={showPwd}>
                                    <i id="passwordIcon" aria-hidden="true">{showPwd ? 'Hide' : 'Show'}</i>
                                </button>
                            </div>
                        </div>

                        <div className="auth-input-group">
                            <label htmlFor="confirm_password" className="auth-input-label">Confirm Password</label>
                            <div className="auth-input-box">
                                <input id="confirm_password" type={showConfirm ? 'text' : 'password'} className="auth-text-input" placeholder="Repeat your password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                                <button type="button" className="auth-toggle-pwd" id="toggleConfirmBtn" onClick={() => setShowConfirm((v) => !v)} aria-pressed={showConfirm}>
                                    <i id="confirmIcon" aria-hidden="true">{showConfirm ? 'Hide' : 'Show'}</i>
                                </button>
                            </div>
                        </div>

                        <button type="submit" className="btn btn-primary btn-block">Create Account &rarr;</button>
                        <div className="auth-bottom-switch-link">
                            Already have an account? <Link to="/login">Sign in here</Link>
                        </div>
                    </form>
                </div>
            </section>
        </div>
    );
}
