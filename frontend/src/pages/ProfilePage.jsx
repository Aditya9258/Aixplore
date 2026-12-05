import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';

export default function ProfilePage() {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const rootRef = useRef(null);
    const [profileUser, setProfileUser] = useState(null);

    useEffect(() => {
        apiFetch('/api/profile')
            .then((r) => r.json())
            .then((res) => {
                if (res.success) setProfileUser(res.profile_user);
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        if (!profileUser || !rootRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const ctx = gsap.context(() => {
            gsap.from('.profile-header, .profile-details', { y: 16, autoAlpha: 0, duration: 0.45, stagger: 0.08, ease: 'power2.out', clearProps: 'all' });
        }, rootRef);
        return () => ctx.revert();
    }, [profileUser]);

    if (!profileUser) {
        return <div className="profile-page" style={{ padding: '3rem 0', color: 'var(--text-muted)' }}>Loading profile...</div>;
    }

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    return (
        <div className="profile-page" ref={rootRef}>
            <section className="profile-header" aria-labelledby="profile-title">
                <div className="profile-avatar" aria-hidden="true">
                    {profileUser.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="profile-heading">
                    <p className="profile-eyebrow">YOUR ACCOUNT</p>
                    <h1 id="profile-title">{profileUser.name}</h1>
                    <p>{profileUser.email}</p>
                </div>
                <span className="profile-role">{profileUser.role}</span>
            </section>

            <section className="profile-details" aria-labelledby="profile-details-title">
                <div className="profile-section-heading">
                    <div>
                        <h2 id="profile-details-title">Personal details</h2>
                        <p>Account information associated with your signed-in profile.</p>
                    </div>
                </div>

                <dl className="profile-detail-list">
                    <div className="profile-detail-row"><dt>Full name</dt><dd>{profileUser.name}</dd></div>
                    <div className="profile-detail-row"><dt>Email address</dt><dd>{profileUser.email}</dd></div>
                    <div className="profile-detail-row"><dt>Account type</dt><dd>{profileUser.role}</dd></div>
                    <div className="profile-detail-row"><dt>Sign-in method</dt><dd>{profileUser.auth_method}</dd></div>
                    <div className="profile-detail-row"><dt>Member since</dt><dd>{profileUser.joined_date}</dd></div>
                </dl>

                <div className="profile-actions">
                    <Link to="/dashboard" className="btn btn-primary">Back to dashboard</Link>
                    <button type="button" onClick={handleLogout} className="btn btn-secondary">Log out</button>
                </div>
            </section>
        </div>
    );
}
