import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useAuth } from '../context/AuthContext';
import { animateCountUps, attachTiltAndMagnetic } from '../utils/gsapHelpers';
import { apiFetch } from '../utils/api';

gsap.registerPlugin(ScrollTrigger);

const BENTO_SPANS = ['bento-span-4', 'bento-span-2', 'bento-span-2', 'bento-span-4', 'bento-span-3', 'bento-span-3'];

export default function DashboardPage() {
    const { user } = useAuth();
    const rootRef = useRef(null);
    const [data, setData] = useState(null);

    useEffect(() => {
        apiFetch('/api/dashboard')
            .then((r) => r.json())
            .then((res) => {
                if (res.success) setData(res);
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        if (!data || !rootRef.current) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const detachTilt = attachTiltAndMagnetic(rootRef.current);
        const ctx = gsap.context(() => {
            gsap.from('.hero-stat-bento, .stat-tile', { y: 16, autoAlpha: 0, duration: 0.45, stagger: 0.07, ease: 'power2.out', clearProps: 'all' });
            animateCountUps(rootRef.current);
            gsap.to('.sector-marquee-track', { xPercent: -50, duration: 24, repeat: -1, ease: 'none' });

            ScrollTrigger.batch('.bento-sector-card', {
                start: 'top 90%',
                once: true,
                onEnter: (batch) => {
                    gsap.from(batch, {
                        y: 22,
                        scale: 0.97,
                        autoAlpha: 0,
                        duration: 0.5,
                        stagger: 0.07,
                        ease: 'power3.out',
                        clearProps: 'opacity,visibility,transform',
                    });
                },
            });
        }, rootRef);

        return () => {
            detachTilt();
            ctx.revert();
        };
    }, [data]);

    if (!data) {
        return <div className="dashboard-wrapper" style={{ padding: '3rem 0', color: 'var(--text-muted)' }}>Loading dashboard...</div>;
    }

    return (
        <div className="dashboard-wrapper" ref={rootRef}>
            <section className="dashboard-hero">
                <div className="banner-content">
                    <p className="eyebrow">Welcome back, {user?.name || 'Student'}</p>
                    <h1 className="banner-title">AI in Daily Life &amp; Industry Sectors</h1>
                    <p className="banner-subtitle">
                        Track your exploration across six major industries, review foundational AI paradigms, and test your understanding with the knowledge quiz.
                    </p>
                </div>

                <div className="hero-stat-bento">
                    <span className="stat-tile-label">Industries Explored</span>
                    <div className="hero-stat-value" data-count-target={data.total_explored} data-count-suffix=" / 6">
                        {data.total_explored} <span>/ 6</span>
                    </div>
                    <Link to="/explorer" className="btn btn-secondary btn-sm">Open AI Explorer &rarr;</Link>
                </div>
            </section>

            <section className="stats-bento-row" aria-label="Learning statistics">
                <div className="stat-tile">
                    <span className="stat-tile-label">Quiz Attempts Completed</span>
                    <div className="stat-tile-num" data-count-target={data.total_quiz_attempts}>{data.total_quiz_attempts}</div>
                </div>
                <div className="stat-tile">
                    <span className="stat-tile-label">Top Quiz Score</span>
                    <div className="stat-tile-num" data-count-target={data.highest_score} data-count-suffix={` / ${data.total_questions}`}>
                        {data.highest_score} / {data.total_questions}
                    </div>
                </div>
                <div className="stat-tile">
                    <span className="stat-tile-label">Latest Assessment</span>
                    <div className="stat-tile-num">
                        {data.latest_quiz ? `${data.latest_quiz.score} / ${data.latest_quiz.total_questions}` : '—'}
                    </div>
                </div>
            </section>

            <div className="sector-marquee" aria-hidden="true">
                <div className="sector-marquee-track">
                    {[0, 1].map((dup) =>
                        data.industries.map((item, idx) => (
                            <span key={`${dup}-${item.id}`} className="sector-marquee-item">
                                <span className="sector-marquee-dot" />
                                <span>0{idx + 1} {item.name}</span>
                            </span>
                        ))
                    )}
                </div>
            </div>

            <section aria-labelledby="sectors-heading">
                <div className="section-header">
                    <div>
                        <h2 id="sectors-heading" className="section-title">AI Application Sectors</h2>
                        <p className="section-subtitle">Select an industry to study real-world AI architectures, algorithms, benefits, and human collaboration.</p>
                    </div>
                    <Link to="/explorer" className="btn btn-sm btn-outline-primary">View All in Explorer &rarr;</Link>
                </div>

                <div className="bento-sectors-grid">
                    {data.industries.map((item, idx) => (
                        <article
                            key={item.id}
                            className={`bento-sector-card ${BENTO_SPANS[idx] || 'bento-span-3'}`}
                            data-spotlight-card
                            data-tilt-3d
                            style={{ '--sector-tint': `var(--sector-${item.id})` }}
                        >
                            <div className="bento-card-top">
                                <div className="sector-numeral">0{idx + 1}</div>
                                {item.explored ? (
                                    <span className="status-pill explored">Explored &#10003;</span>
                                ) : (
                                    <span className="status-pill">Pending</span>
                                )}
                            </div>
                            <div>
                                <h3>{item.name}</h3>
                                <p>{item.description}</p>
                            </div>
                            <div className="bento-card-actions">
                                <Link to={`/explorer#sector-${item.id}`} className="btn btn-secondary btn-sm">
                                    Explore {item.name} &rarr;
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            <section className="comparison-section">
                <div className="section-header">
                    <div>
                        <h2 className="section-title">Core Conceptual Pillars</h2>
                        <p className="section-subtitle">Key knowledge points every computer application graduate must understand.</p>
                    </div>
                </div>

                <div className="pillars-grid">
                    <div className="pillar-card">
                        <div>
                            <span className="comp-badge">Foundations</span>
                            <h3>Traditional vs Automation vs AI</h3>
                            <p>Learn how hardcoded rule-engines differ from workflow scripts and statistical machine learning models.</p>
                        </div>
                        <Link to="/explorer#comparison-section" className="btn btn-sm btn-outline-primary">Review Comparison Table</Link>
                    </div>

                    <div className="pillar-card featured">
                        <div>
                            <span className="comp-badge">Synergy &amp; Ethics</span>
                            <h3>Human + AI Collaboration</h3>
                            <p>Discover the Human-in-the-Loop paradigm: AI provides speed and synthesis, humans provide context and ethics.</p>
                        </div>
                        <Link to="/explorer#collaboration-section" className="btn btn-sm btn-primary">View Collaboration Framework</Link>
                    </div>

                    <div className="pillar-card">
                        <div>
                            <span className="comp-badge">Self Assessment</span>
                            <h3>15-Question Quiz</h3>
                            <p>Test your understanding with instant feedback, categorized questions, and automatic grade tracking.</p>
                        </div>
                        <Link to="/quiz" className="btn btn-sm btn-secondary">Launch Quiz</Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
