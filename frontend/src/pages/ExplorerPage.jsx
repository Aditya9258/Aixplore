import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SECTORS_DETAIL } from '../data/sectorsData';

gsap.registerPlugin(ScrollTrigger);

const CAPABILITY_ROWS = [
    ['Follows explicit rules', ['high', 'High'], ['some', 'Some'], ['some', 'Some']],
    ['Automates repeatable work', ['low', 'Low'], ['high', 'High'], ['some', 'Some']],
    ['Learns from data', ['low', 'Low'], ['low', 'Low'], ['high', 'High']],
    ['Adapts to new patterns', ['low', 'Low'], ['low', 'Low'], ['high', 'High']],
];

export default function ExplorerPage() {
    const rootRef = useRef(null);
    const [exploredSet, setExploredSet] = useState([]);
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('all');
    const [activeSection, setActiveSection] = useState('sector-education');

    useEffect(() => {
        fetch('/api/explorer', { credentials: 'include' })
            .then((r) => r.json())
            .then((res) => {
                if (res.success && Array.isArray(res.explored)) setExploredSet(res.explored);
            })
            .catch(() => {});
    }, []);

    const filteredSectors = useMemo(() => {
        const q = search.trim().toLowerCase();
        return SECTORS_DETAIL.filter((sec) => {
            const catMatch = category === 'all' || (sec.apiName || sec.name) === category;
            if (!catMatch) return false;
            if (!q) return true;
            const blob = JSON.stringify(sec).toLowerCase();
            return blob.includes(q);
        });
    }, [search, category]);

    useEffect(() => {
        ScrollTrigger.refresh();
    }, [filteredSectors.length]);

    // Scroll-spy for sticky quick-nav
    useEffect(() => {
        const updateActive = () => {
            const navH = document.getElementById('mainNavbar')?.offsetHeight || 0;
            const expH = document.getElementById('explorerNavBar')?.offsetHeight || 0;
            const pos = window.scrollY + navH + expH + 48;
            const sections = document.querySelectorAll('.industry-detail-block, .comparison-section, .collaboration-section');
            sections.forEach((sec) => {
                if (pos >= sec.offsetTop && pos < sec.offsetTop + sec.offsetHeight) {
                    setActiveSection(sec.getAttribute('id'));
                }
            });
        };
        window.addEventListener('scroll', updateActive, { passive: true });
        if (window.__aiDailyLifeLenis) window.__aiDailyLifeLenis.on('scroll', updateActive);
        updateActive();
        return () => window.removeEventListener('scroll', updateActive);
    }, []);

    // GSAP Scroll Animations
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !rootRef.current) return;
        const ctx = gsap.context(() => {
            gsap.from('.capability-meter i', {
                scaleX: 0,
                duration: 0.65,
                stagger: 0.04,
                ease: 'power2.out',
                clearProps: 'transform',
                scrollTrigger: { trigger: '.capability-grid', start: 'top 85%', once: true },
            });

            gsap.from('.comparison-table tbody tr', {
                y: 12,
                autoAlpha: 0,
                duration: 0.4,
                stagger: 0.05,
                ease: 'power2.out',
                clearProps: 'all',
                scrollTrigger: { trigger: '.comparison-table', start: 'top 88%', once: true },
            });

            const steps = document.querySelectorAll('.workflow-step');
            gsap.to('#workflowConnectorProgress', {
                scaleX: 1,
                ease: 'none',
                scrollTrigger: {
                    trigger: '.workflow-track-wrap',
                    start: 'top 78%',
                    end: 'bottom 55%',
                    scrub: 0.4,
                    onUpdate: (self) => {
                        const activeIdx = Math.min(steps.length - 1, Math.floor(self.progress * steps.length));
                        steps.forEach((step, idx) => step.classList.toggle('is-active', idx <= activeIdx && self.progress > 0.02));
                    },
                },
            });
        }, rootRef);

        return () => ctx.revert();
    }, []);

    const scrollToSection = (e, id) => {
        e.preventDefault();
        const target = document.getElementById(id);
        if (!target) return;
        const navH = document.getElementById('mainNavbar')?.offsetHeight || 0;
        const expH = document.getElementById('explorerNavBar')?.offsetHeight || 0;
        const offset = -(navH + expH + 16);
        if (window.__aiDailyLifeLenis) window.__aiDailyLifeLenis.scrollTo(target, { offset });
        else target.scrollIntoView({ behavior: 'smooth' });
    };

    const handleMarkExplored = async (apiName) => {
        try {
            const res = await fetch('/api/mark-explored', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ industry_name: apiName }),
            });
            const data = await res.json();
            if (data.success && !exploredSet.includes(apiName)) {
                setExploredSet((prev) => [...prev, apiName]);
            }
        } catch {}
    };

    const handleExportCsv = () => {
        const rows = [
            ['Capability', 'Traditional', 'Automation', 'AI'],
            ...CAPABILITY_ROWS.map(([name, t, a, ai]) => [name, t[1], a[1], ai[1]]),
        ];
        const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\r\n');
        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ai-approach-comparison.csv';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    return (
        <div ref={rootRef}>
            <div className="section-header">
                <div>
                    <p className="eyebrow">06 Industries · Paradigms · Synergy</p>
                    <h1 className="section-title">AI Applications Explorer</h1>
                    <p className="section-subtitle">
                        A comprehensive reference guide on Artificial Intelligence applications across 6 major sectors, complete with technical comparisons and human-AI synergy workflows.
                    </p>
                </div>
            </div>

            <div className="industry-nav-bar" id="explorerNavBar">
                {SECTORS_DETAIL.map((s) => (
                    <a
                        key={s.id}
                        href={`#sector-${s.id}`}
                        onClick={(e) => scrollToSection(e, `sector-${s.id}`)}
                        className={`industry-nav-btn${activeSection === `sector-${s.id}` ? ' active' : ''}`}
                    >
                        {s.index} {s.apiName || s.name}
                    </a>
                ))}
                <a href="#comparison-section" onClick={(e) => scrollToSection(e, 'comparison-section')} className={`industry-nav-btn${activeSection === 'comparison-section' ? ' active' : ''}`}>
                    Comparison
                </a>
                <a href="#collaboration-section" onClick={(e) => scrollToSection(e, 'collaboration-section')} className={`industry-nav-btn${activeSection === 'collaboration-section' ? ' active' : ''}`}>
                    Human + AI
                </a>
            </div>

            <section className="explorer-tools" aria-label="Search and filter sectors">
                <label className="explorer-search-wrap" htmlFor="sectorSearch">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
                    </svg>
                    <input id="sectorSearch" type="search" placeholder="Search AI applications, examples, or concepts..." value={search} onChange={(e) => setSearch(e.target.value)} autoComplete="off" />
                </label>
                <label className="explorer-category-wrap" htmlFor="sectorCategory">
                    <span>Category</span>
                    <select id="sectorCategory" value={category} onChange={(e) => setCategory(e.target.value)}>
                        <option value="all">All sectors</option>
                        <option value="Education">Education</option>
                        <option value="Healthcare">Healthcare</option>
                        <option value="Banking">Banking</option>
                        <option value="Transportation">Transportation</option>
                        <option value="Entertainment">Entertainment</option>
                        <option value="Software Development">Software Development</option>
                    </select>
                </label>
                <p id="explorerResultsSummary" className="explorer-results-summary" aria-live="polite">
                    {search || category !== 'all' ? `Showing ${filteredSectors.length} of 6 sectors` : 'Showing all 6 sectors'}
                </p>
            </section>

            {filteredSectors.length === 0 && (
                <p id="explorerNoResults" className="explorer-no-results">No matching sectors or content. Try another search.</p>
            )}

            {filteredSectors.map((sec) => {
                const apiName = sec.apiName || sec.name;
                const isExplored = exploredSet.includes(apiName);
                return (
                    <section key={sec.id} id={`sector-${sec.id}`} className="industry-detail-block" style={{ '--sector-tint': sec.tintVar }}>
                        <div className="industry-header-card">
                            <div className="industry-title-area">
                                <div className="industry-index-badge">{sec.index}</div>
                                <div>
                                    <h2>Artificial Intelligence in {sec.name}</h2>
                                    <p>{sec.tagline}</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                className={`btn btn-sm mark-explored-btn ${isExplored ? 'btn-secondary' : 'btn-outline-primary'}`}
                                onClick={() => handleMarkExplored(apiName)}
                            >
                                <span className="btn-text">{isExplored ? 'Explored ✓' : 'Mark as Explored'}</span>
                            </button>
                        </div>

                        <div className="industry-subsections-grid">
                            <div className="subsection-card">
                                <h4>1. What is AI in {apiName}?</h4>
                                <p>{sec.whatIs}</p>
                            </div>
                            <div className="subsection-card">
                                <h4>2. Real-World Applications</h4>
                                <ul>{sec.applications.map(([t, d], i) => <li key={i}><strong>{t}</strong> {d}</li>)}</ul>
                            </div>
                            <div className="subsection-card">
                                <h4>3. Practical Examples</h4>
                                <ul>{sec.examples.map(([t, d], i) => <li key={i}><strong>{t}</strong> {d}</li>)}</ul>
                            </div>
                            <div className="subsection-card">
                                <h4>4. Benefits of AI</h4>
                                <ul>{sec.benefits.map(([t, d], i) => <li key={i}><strong>{t}</strong> {d}</li>)}</ul>
                            </div>
                            <div className="subsection-card">
                                <h4>5. Limitations &amp; Challenges</h4>
                                <ul>{sec.limitations.map(([t, d], i) => <li key={i}><strong>{t}</strong> {d}</li>)}</ul>
                            </div>
                            <div className="subsection-card">
                                <h4>6. Human + AI Collaboration</h4>
                                <p>{sec.collaboration}</p>
                            </div>
                        </div>
                    </section>
                );
            })}

            <section id="comparison-section" className="comparison-section">
                <div className="section-header">
                    <div>
                        <h2 className="section-title">Traditional Software vs Automation vs Artificial Intelligence</h2>
                        <p className="section-subtitle">A comparative analysis of computing paradigms for Computer Application students.</p>
                    </div>
                </div>

                <div className="comparison-infographic" role="group" aria-labelledby="capability-title">
                    <div className="comparison-infographic-heading">
                        <div>
                            <h3 id="capability-title">Capability comparison</h3>
                            <p>Qualitative overview based on how each approach works.</p>
                        </div>
                        <div className="comparison-legend" aria-label="Scale: low, some, high">
                            <span><i className="legend-dot low" />Low</span>
                            <span><i className="legend-dot some" />Some</span>
                            <span><i className="legend-dot high" />High</span>
                        </div>
                    </div>
                    <div className="capability-grid">
                        <div className="capability-grid-heading">Capability</div>
                        <div className="capability-grid-heading">Traditional</div>
                        <div className="capability-grid-heading">Automation</div>
                        <div className="capability-grid-heading">AI</div>
                        {CAPABILITY_ROWS.map(([label, t, a, ai]) => (
                            <div key={label} style={{ display: 'contents' }}>
                                <div className="capability-name">{label}</div>
                                <div className="capability-cell"><span className={`capability-meter ${t[0]}`}><i /></span><span>{t[1]}</span></div>
                                <div className="capability-cell"><span className={`capability-meter ${a[0]}`}><i /></span><span>{a[1]}</span></div>
                                <div className="capability-cell"><span className={`capability-meter ${ai[0]}`}><i /></span><span>{ai[1]}</span></div>
                            </div>
                        ))}
                    </div>
                </div>

                <button id="exportComparisonBtn" className="btn btn-secondary export-data-btn" type="button" onClick={handleExportCsv}>
                    Export comparison CSV
                </button>

                <div className="comparison-grid">
                    <div className="comparison-card">
                        <span className="comp-badge">Traditional Software</span>
                        <h3>Rule-Based Systems</h3>
                        <p className="section-subtitle">Built on deterministic <code>if-then-else</code> conditional logic strictly defined by human programmers.</p>
                    </div>
                    <div className="comparison-card">
                        <span className="comp-badge">Automation</span>
                        <h3>Workflow Execution</h3>
                        <p className="section-subtitle">Executes repetitive sequences and batch scripts across software interfaces to save human labor.</p>
                    </div>
                    <div className="comparison-card highlight">
                        <span className="comp-badge">Artificial Intelligence</span>
                        <h3>Data-Driven Intelligence</h3>
                        <p className="section-subtitle">Extracts hidden mathematical features, patterns, and weights from large-scale data samples.</p>
                    </div>
                </div>

                <div className="table-responsive" data-lenis-prevent>
                    <table className="comparison-table">
                        <thead>
                            <tr><th>Feature / Dimension</th><th>Traditional Software</th><th>Automation</th><th>Artificial Intelligence (AI)</th></tr>
                        </thead>
                        <tbody>
                            <tr><td className="feature-title">Core Operating Principle</td><td>Explicit hardcoded algorithms &amp; rules.</td><td>Programmed workflow sequences triggered by schedules.</td><td>Probabilistic machine learning models trained on data.</td></tr>
                            <tr><td className="feature-title">Adaptability to New Data</td><td>Zero. Requires manual code update.</td><td>Zero. Breaks if UI or file format changes.</td><td>High. Generalizes from patterns and updates weights.</td></tr>
                            <tr><td className="feature-title">Handling Ambiguity</td><td>Crashes or outputs "Invalid Input".</td><td>Terminates workflow and alerts admin.</td><td>Produces best-estimate probabilistic inference.</td></tr>
                            <tr><td className="feature-title">Banking Example</td><td>Static query checking account balance.</td><td>Automated monthly statement PDFs.</td><td>Real-time anomaly detection flagging fraud.</td></tr>
                            <tr><td className="feature-title">Healthcare Example</td><td>Relational DB storing appointments.</td><td>Automated SMS reminders before visits.</td><td>CNN detecting tumor pixels in MRI scans.</td></tr>
                            <tr><td className="feature-title">Education Example</td><td>MCQ script checking exact match.</td><td>Automated parent report card emails.</td><td>Adaptive AI tutor adjusting difficulty dynamically.</td></tr>
                        </tbody>
                    </table>
                </div>
            </section>

            <section id="collaboration-section" className="collaboration-section">
                <div className="section-header">
                    <div>
                        <h2 className="section-title">Human + AI Collaboration (The Human-in-the-Loop)</h2>
                        <p className="section-subtitle">Artificial Intelligence is an amplifier of human capability, not an autonomous replacement.</p>
                    </div>
                </div>

                <div className="workflow-track-wrap">
                    <div className="workflow-connector-line" aria-hidden="true">
                        <div className="workflow-connector-progress" id="workflowConnectorProgress" />
                    </div>
                    <div className="workflow-container">
                        <div className="workflow-step"><div className="step-number">01</div><div className="step-title">Human Input</div><div className="step-desc">Human defines the goal, problem statement, parameters, and ethical context.</div></div>
                        <div className="workflow-step"><div className="step-number">02</div><div className="step-title">AI Processing</div><div className="step-desc">AI scans terabytes of data, identifies correlations, and computes probability weights.</div></div>
                        <div className="workflow-step"><div className="step-number">03</div><div className="step-title">AI Suggestions</div><div className="step-desc">AI generates code drafts, clinical insights, fraud alerts, or route alternatives.</div></div>
                        <div className="workflow-step"><div className="step-number">04</div><div className="step-title">Human Review</div><div className="step-desc">Human professional verifies accuracy, filters hallucinations, and evaluates fairness.</div></div>
                        <div className="workflow-step"><div className="step-number">05</div><div className="step-title">Final Decision</div><div className="step-desc">Human takes legal and moral responsibility for final action and implementation.</div></div>
                    </div>
                </div>
            </section>
        </div>
    );
}
