import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';

export default function AdminLoginPage() {
    const { user, setUser, addFlash } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPwd, setShowPwd] = useState(false);

    if (user?.is_admin) return <Navigate to="/admin" replace />;

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await apiFetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                addFlash(data.message || 'Invalid administrator credentials.', 'danger');
                return;
            }
            setUser(data.user);
            addFlash(data.message, 'success');
            navigate('/admin');
        } catch {
            addFlash('Unable to sign in right now.', 'danger');
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-header">
                <p className="eyebrow">Restricted Access</p>
                <h1>Administrator Portal</h1>
                <p>Sign in with administrator credentials to view registered students, quiz metrics, and sector analytics.</p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
                <div className="form-group">
                    <label htmlFor="email">Admin Email</label>
                    <div className="form-input-wrapper">
                        <input id="email" type="email" className="form-control" placeholder="Admin email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
                    </div>
                </div>

                <div className="form-group">
                    <label htmlFor="password">Password</label>
                    <div className="form-input-wrapper">
                        <input id="password" type={showPwd ? 'text' : 'password'} className="form-control" placeholder="Enter admin password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                        <button type="button" className="toggle-password" id="togglePasswordBtn" onClick={() => setShowPwd((v) => !v)} aria-pressed={showPwd}>
                            <i id="passwordIcon" aria-hidden="true">{showPwd ? 'Hide' : 'Show'}</i>
                        </button>
                    </div>
                </div>

                <button type="submit" className="btn btn-primary btn-block">Enter Admin Panel &rarr;</button>
            </form>

            <div className="auth-footer">
                <p>Not an administrator? <Link to="/login">Go to Student Login</Link></p>
            </div>
        </div>
    );
}
