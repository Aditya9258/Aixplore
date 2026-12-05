import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { useAuth } from '../context/AuthContext';
import { animateCountUps } from '../utils/gsapHelpers';

export default function AdminPage() {
    const { logout, addFlash } = useAuth();
    const navigate = useNavigate();
    const rootRef = useRef(null);
    const [data, setData] = useState(null);
    const [search, setSearch] = useState('');

    const loadDashboard = useCallback(async () => {
        try {
            const res = await fetch('/api/admin/dashboard', { credentials: 'include' });
            const json = await res.json();
            if (json.success) setData(json);
        } catch {}
    }, []);

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    useEffect(() => {
        if (!data || !rootRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const ctx = gsap.context(() => {
            animateCountUps(rootRef.current);
            gsap.from('.student-row', { y: 10, autoAlpha: 0, duration: 0.35, stagger: 0.03, ease: 'power2.out', clearProps: 'all' });
            gsap.from('.admin-progress-fill', { scaleX: 0, duration: 0.7, stagger: 0.06, ease: 'power2.out', clearProps: 'transform' });
        }, rootRef);
        return () => ctx.revert();
    }, [data]);

    const filteredStudents = useMemo(() => {
        if (!data) return [];
        const q = search.trim().toLowerCase();
        if (!q) return data.students;
        return data.students.filter((s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q));
    }, [data, search]);

    const handleDelete = async (s) => {
        if (!confirm(`Are you sure you want to delete student ${s.name}? This will permanently wipe their quiz history and records.`)) {
            return;
        }
        try {
            const res = await fetch(`/api/admin/users/${s.id}`, { method: 'DELETE', credentials: 'include' });
            const json = await res.json();
            if (json.success) {
                addFlash(json.message, 'success');
                loadDashboard();
            } else {
                addFlash(json.message || 'Could not delete student.', 'danger');
            }
        } catch {
            addFlash('Error deleting student.', 'danger');
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    if (!data) {
        return <div className="admin-wrapper" style={{ padding: '3rem 0', color: 'var(--text-muted)' }}>Loading admin command center...</div>;
    }

    return (
        <div className="admin-wrapper" ref={rootRef}>
            <div className="section-header">
                <div>
                    <p className="eyebrow">Database: MongoDB</p>
                    <h1 className="section-title">Administrator Command Center</h1>
                    <p className="section-subtitle">Overview of registered MCA students, learning activities, quiz metrics, and sector analytics.</p>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <Link to="/dashboard" className="btn btn-secondary btn-sm">&larr; Student Portal</Link>
                    <button type="button" onClick={handleLogout} className="btn btn-sm btn-outline-danger" title="Log Out Admin">Logout</button>
                </div>
            </div>

            <div className="admin-stats-grid">
                <div className="stat-tile">
                    <span className="stat-tile-label">Registered Students</span>
                    <div className="stat-tile-num" data-count-target={data.total_students}>{data.total_students}</div>
                </div>
                <div className="stat-tile">
                    <span className="stat-tile-label">Total Quizzes Taken</span>
                    <div className="stat-tile-num" data-count-target={data.total_quizzes}>{data.total_quizzes}</div>
                </div>
                <div className="stat-tile">
                    <span className="stat-tile-label">Average Quiz Score</span>
                    <div className="stat-tile-num" data-count-target={data.avg_score} data-count-decimals="1" data-count-suffix=" / 15">
                        {data.avg_score} <span style={{ fontSize: '0.55em', color: 'var(--text-muted)' }}>/ 15</span>
                    </div>
                </div>
                <div className="stat-tile">
                    <span className="stat-tile-label">Sectors Explored</span>
                    <div className="stat-tile-num" data-count-target={data.total_explorations}>{data.total_explorations}</div>
                </div>
            </div>

            <div className="admin-panel-card">
                <div className="section-header" style={{ marginBottom: '1.25rem' }}>
                    <div>
                        <h2 className="display-title" style={{ fontSize: '1.6rem' }}>Registered Students</h2>
                        <p className="section-subtitle">Complete registry of students enrolled and their individual engagement metrics.</p>
                    </div>
                    <div className="admin-search-wrap">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
                        </svg>
                        <input type="text" id="studentSearchInput" placeholder="Search by name or email..." className="admin-search-input" value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                </div>

                <div className="table-responsive" data-lenis-prevent>
                    <table className="admin-table" id="studentsTable">
                        <thead>
                            <tr>
                                <th>Student</th>
                                <th>Registered On</th>
                                <th>Quizzes Taken</th>
                                <th>Top Score</th>
                                <th>Sectors Explored</th>
                                <th style={{ textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredStudents.length ? (
                                filteredStudents.map((s) => (
                                    <tr key={s.id} className="student-row">
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                <div className="admin-avatar">{s.name.slice(0, 2).toUpperCase()}</div>
                                                <div>
                                                    <div className="student-name" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.name}</div>
                                                    <div className="student-email" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td style={{ fontSize: '0.85rem' }}>{s.created_at}</td>
                                        <td><span className="admin-badge blue">{s.quiz_count} attempts</span></td>
                                        <td>
                                            {s.highest_score !== null ? (
                                                <span className="admin-badge green">{s.highest_score} / {s.total_questions}</span>
                                            ) : (
                                                <span style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>No quiz yet</span>
                                            )}
                                        </td>
                                        <td>
                                            <span className="admin-badge purple" title={s.explored_list.join(', ')}>{s.explored_count} / 6 Sectors</span>
                                        </td>
                                        <td style={{ textAlign: 'right' }}>
                                            <button type="button" className="admin-btn-delete" onClick={() => handleDelete(s)} title="Delete Student">Delete</button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                                        No students found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="admin-analytics-grid">
                <div className="admin-panel-card">
                    <h2 className="display-title" style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Industry Exploration Popularity</h2>
                    <p className="section-subtitle" style={{ marginBottom: '1.25rem' }}>Number of students who have completed deep-dive modules in each domain.</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                        {data.sector_stats.map((sec) => (
                            <div key={sec.name}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                                    <span style={{ fontWeight: 600 }}>{sec.name}</span>
                                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>{sec.count} students ({sec.percentage}%)</span>
                                </div>
                                <div className="admin-progress-bar">
                                    <div className="admin-progress-fill" style={{ width: `${sec.percentage}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="admin-panel-card">
                    <h2 className="display-title" style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Recent Quiz Submissions</h2>
                    <p className="section-subtitle" style={{ marginBottom: '1.25rem' }}>Latest quiz attempts evaluated by the engine.</p>
                    {data.recent_quizzes.length ? (
                        <div className="table-responsive" data-lenis-prevent>
                            <table className="admin-table">
                                <thead><tr><th>Student</th><th>Score</th><th>Time</th></tr></thead>
                                <tbody>
                                    {data.recent_quizzes.map((rq, idx) => (
                                        <tr key={idx}>
                                            <td>
                                                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{rq.user_name}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{rq.user_email}</div>
                                            </td>
                                            <td>
                                                <span className={`admin-badge ${rq.percentage >= 80 ? 'green' : rq.percentage >= 50 ? 'blue' : 'yellow'}`}>
                                                    {rq.score} / {rq.total_questions} ({rq.percentage}%)
                                                </span>
                                            </td>
                                            <td style={{ color: 'var(--text-dim)', fontSize: '0.8rem' }}>{rq.created_at}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No quiz attempts recorded yet.</div>
                    )}
                </div>
            </div>
        </div>
    );
}
