import { useEffect, useRef } from 'react';
import { Link, Navigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useAuth } from '../context/AuthContext';
import { attachTiltAndMagnetic } from '../utils/gsapHelpers';

gsap.registerPlugin(ScrollTrigger);

const HOME_SECTORS = [
    {
        num: '01',
        span: 'bento-span-4',
        tint: 'var(--sector-education)',
        tag: 'NLP & ML',
        name: 'Education',
        desc: 'Adaptive learning pathways, Socratic AI tutors, and automated assessment.',
        examples: 'Duolingo Birdbrain, Khan Academy Khanmigo, Gradescope.',
        benefits: '24/7 personalized tutoring and instant feedback loops.',
        limits: 'Hallucinations, digital divide, academic integrity risks.',
    },
    {
        num: '02',
        span: 'bento-span-2',
        tint: 'var(--sector-healthcare)',
        tag: 'Computer Vision',
        name: 'Healthcare',
        desc: 'CNN medical scan diagnostics, protein folding, and patient vitals monitoring.',
        examples: 'DeepMind AlphaFold, Aidoc radiology triage, Apple ECG AI.',
        benefits: 'Stage-1 early detection and faster drug discovery.',
        limits: 'Black-box interpretability, HIPAA privacy, training bias.',
    },
    {
        num: '03',
        span: 'bento-span-2',
        tint: 'var(--sector-banking)',
        tag: 'Anomaly Detection',
        name: 'Banking & Finance',
        desc: 'Sub-50ms fraud detection, alternative credit scoring, and AML graph analytics.',
        examples: 'Mastercard Decision Intelligence, JPMorgan COiN, Bank of America Erica.',
        benefits: 'Real-time threat blocking and broader credit inclusion.',
        limits: 'Fair lending explainability and adversarial identity attacks.',
    },
    {
        num: '04',
        span: 'bento-span-4',
        tint: 'var(--sector-transportation)',
        tag: 'Sensor Fusion',
        name: 'Transportation',
        desc: 'LiDAR/Radar/Camera fusion in autonomous vehicles and smart traffic routing.',
        examples: 'Waymo One Robotaxi, Tesla FSD, Google Maps GNNs.',
        benefits: 'Fewer human-error accidents and lower fleet emissions.',
        limits: 'Extreme weather occlusion, rare edge cases, liability laws.',
    },
    {
        num: '05',
        span: 'bento-span-3',
        tint: 'var(--sector-entertainment)',
        tag: 'Recommenders',
        name: 'Entertainment',
        desc: 'Collaborative filtering feeds, audio modeling, and neural frame upscaling.',
        examples: 'Netflix personalization, Spotify Discover Weekly, NVIDIA DLSS.',
        benefits: 'Discovery across massive catalogs and indie CGI tools.',
        limits: 'Filter bubbles, copyright questions, deepfake risks.',
    },
    {
        num: '06',
        span: 'bento-span-3',
        tint: 'var(--sector-software)',
        tag: 'LLMs & SAST',
        name: 'Software Development',
        desc: 'Code synthesis, automated unit test generation, and static security scanning.',
        examples: 'GitHub Copilot, Snyk DeepCode, Gemini CLI.',
        benefits: 'Faster prototyping, test coverage, and style consistency.',
        limits: 'Subtle logic bugs, package hallucinations, over-reliance.',
    },
];

export default function HomePage() {
    const { user } = useAuth();
    const pageRef = useRef(null);

    useEffect(() => {
        if (user) return;
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced || !pageRef.current) return;

        const detachTilt = attachTiltAndMagnetic(pageRef.current);
        const ctx = gsap.context(() => {
            gsap.from('.home-hero-copy > *', { y: 18, autoAlpha: 0, duration: 0.5, stagger: 0.07, ease: 'power2.out', clearProps: 'all' });
            gsap.from('.hero-3d-stage', { y: 20, autoAlpha: 0, duration: 0.55, delay: 0.1, ease: 'power3.out', clearProps: 'all' });

            gsap.to('.hero-3d-orbit.orbit-1', { rotationZ: 360, duration: 22, repeat: -1, ease: 'none' });
            gsap.to('.hero-3d-orbit.orbit-2', { rotationZ: -360, duration: 16, repeat: -1, ease: 'none' });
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

            gsap.from('#home-paradigms .capability-meter i', {
                scaleX: 0,
                duration: 0.65,
                stagger: 0.04,
                ease: 'power2.out',
                clearProps: 'transform',
                scrollTrigger: { trigger: '#home-paradigms .capability-grid', start: 'top 85%', once: true },
            });

            const steps = document.querySelectorAll('#home-collaboration .workflow-step');
            gsap.to('#workflowConnectorProgress', {
                scaleX: 1,
                ease: 'none',
                scrollTrigger: {
                    trigger: '#home-collaboration .workflow-track-wrap',
                    start: 'top 80%',
                    end: 'bottom 58%',
                    scrub: 0.4,
                    onUpdate: (self) => {
                        const activeIdx = Math.min(steps.length - 1, Math.floor(self.progress * steps.length));
                        steps.forEach((step, idx) => step.classList.toggle('is-active', idx <= activeIdx && self.progress > 0.02));
                    },
                },
            });
        }, pageRef);

        return () => {
            detachTilt();
            ctx.revert();
        };
    }, [user]);

    if (user) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div className="home-page" ref={pageRef}>
            <section id="hero" className="home-hero">
                <div className="home-hero-copy">
                    <p className="eyebrow">AIXPLORE · Single-Page Field Guide</p>
                    <h1 className="home-hero-title">
                        Explore how <em>Artificial Intelligence</em> powers daily life.
                    </h1>
                    <p className="home-hero-desc">
                        <strong>AIXPLORE</strong> is an interactive guide to how machine learning, computer vision, and large language models operate across six everyday industries—complete with paradigm comparisons and Human-in-the-Loop workflows.
                    </p>
                    <div className="home-hero-actions">
                        <a href="#home-sectors" className="btn btn-primary">Explore 06 Sectors &darr;</a>
                        <Link to="/signup" className="btn btn-outline-primary">Create Account &rarr;</Link>
                    </div>
                </div>

                <div className="hero-3d-stage" data-tilt-3d aria-hidden="true">
                    <div className="hero-3d-card">
                        <div className="hero-3d-grid-bg" />
                        <div className="hero-3d-orbit orbit-1" />
                        <div className="hero-3d-orbit orbit-2" />
                        <div className="hero-3d-core">
                            <span className="core-label">CORE</span>
                            <span className="core-name">AIXPLORE</span>
                        </div>
                        <div className="hero-3d-node node-tl">01 · EDU</div>
                        <div className="hero-3d-node node-tr">02 · MED</div>
                        <div className="hero-3d-node node-ml">03 · FIN</div>
                        <div className="hero-3d-node node-mr">04 · TRN</div>
                        <div className="hero-3d-node node-bl">05 · ENT</div>
                        <div className="hero-3d-node node-br">06 · DEV</div>
                    </div>
                </div>
            </section>

            <div className="sector-marquee" aria-hidden="true">
                <div className="sector-marquee-track">
                    {[0, 1].map((dup) =>
                        HOME_SECTORS.map((s) => (
                            <span key={`${dup}-${s.num}`} className="sector-marquee-item">
                                <span className="sector-marquee-dot" />
                                <span>{s.num} {s.name}</span>
                            </span>
                        ))
                    )}
                </div>
            </div>

            <section id="home-sectors" className="home-section">
                <div className="section-header">
                    <div>
                        <p className="eyebrow">06 Industries · Interactive Bento</p>
                        <h2 className="section-title">Six Industries Transformed by AI</h2>
                        <p className="section-subtitle">Explore how machine learning, computer vision, and LLMs reshape each sector. Expand any card for real-world examples and limits.</p>
                    </div>
                    <Link to="/signup" className="btn btn-sm btn-outline-primary">Track Progress &amp; Quiz &rarr;</Link>
                </div>

                <div className="bento-sectors-grid">
                    {HOME_SECTORS.map((s) => (
                        <article key={s.num} className={`bento-sector-card ${s.span}`} data-spotlight-card data-tilt-3d style={{ '--sector-tint': s.tint }}>
                            <div className="bento-card-top">
                                <span className="sector-numeral">{s.num}</span>
                                <span className="status-pill">{s.tag}</span>
                            </div>
                            <h3>{s.name}</h3>
                            <p>{s.desc}</p>
                            <details className="sector-details">
                                <summary>View breakdown</summary>
                                <ul>
                                    <li><strong>Examples:</strong> {s.examples}</li>
                                    <li><strong>Benefits:</strong> {s.benefits}</li>
                                    <li><strong>Limits:</strong> {s.limits}</li>
                                </ul>
                            </details>
                        </article>
                    ))}
                </div>
            </section>

            <section id="home-paradigms" className="comparison-section">
                <div className="section-header">
                    <div>
                        <p className="eyebrow">Core Foundations</p>
                        <h2 className="section-title">Traditional Software vs Automation vs AI</h2>
                        <p className="section-subtitle">Understand the architectural boundary between deterministic rules, scripted workflows, and data-driven learning.</p>
                    </div>
                </div>

                <div className="comparison-infographic" role="group" aria-labelledby="home-cap-title">
                    <div className="comparison-infographic-heading">
                        <div>
                            <h3 id="home-cap-title">Capability comparison</h3>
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
                        <div className="capability-name">Follows explicit rules</div>
                        <div className="capability-cell"><span className="capability-meter high"><i /></span><span>High</span></div>
                        <div className="capability-cell"><span className="capability-meter some"><i /></span><span>Some</span></div>
                        <div className="capability-cell"><span className="capability-meter some"><i /></span><span>Some</span></div>
                        <div className="capability-name">Automates repeatable work</div>
                        <div className="capability-cell"><span className="capability-meter low"><i /></span><span>Low</span></div>
                        <div className="capability-cell"><span className="capability-meter high"><i /></span><span>High</span></div>
                        <div className="capability-cell"><span className="capability-meter some"><i /></span><span>Some</span></div>
                        <div className="capability-name">Learns from data</div>
                        <div className="capability-cell"><span className="capability-meter low"><i /></span><span>Low</span></div>
                        <div className="capability-cell"><span className="capability-meter low"><i /></span><span>Low</span></div>
                        <div className="capability-cell"><span className="capability-meter high"><i /></span><span>High</span></div>
                        <div className="capability-name">Adapts to new patterns</div>
                        <div className="capability-cell"><span className="capability-meter low"><i /></span><span>Low</span></div>
                        <div className="capability-cell"><span className="capability-meter low"><i /></span><span>Low</span></div>
                        <div className="capability-cell"><span className="capability-meter high"><i /></span><span>High</span></div>
                    </div>
                </div>

                <div className="comparison-grid">
                    <div className="comparison-card" data-tilt-3d>
                        <span className="comp-badge">01 · Traditional Software</span>
                        <h3>Rule-Based Systems</h3>
                        <p className="section-subtitle">Built on deterministic <code>if-then-else</code> conditional logic strictly defined by programmers.</p>
                    </div>
                    <div className="comparison-card" data-tilt-3d>
                        <span className="comp-badge">02 · Automation</span>
                        <h3>Workflow Execution</h3>
                        <p className="section-subtitle">Executes repetitive sequences and batch scripts (cron, RPA) to save manual labor.</p>
                    </div>
                    <div className="comparison-card highlight" data-tilt-3d>
                        <span className="comp-badge">03 · Artificial Intelligence</span>
                        <h3>Data-Driven Intelligence</h3>
                        <p className="section-subtitle">Extracts statistical patterns from large datasets to predict outcomes and adapt to ambiguity.</p>
                    </div>
                </div>
            </section>

            <section id="home-collaboration" className="collaboration-section">
                <div className="section-header">
                    <div>
                        <p className="eyebrow">Human-in-the-Loop</p>
                        <h2 className="section-title">Human + AI Collaboration Workflow</h2>
                        <p className="section-subtitle">AI amplifies human speed and synthesis while humans retain ethical judgment and final accountability.</p>
                    </div>
                </div>

                <div className="workflow-track-wrap">
                    <div className="workflow-connector-line" aria-hidden="true">
                        <div className="workflow-connector-progress" id="workflowConnectorProgress" />
                    </div>
                    <div className="workflow-container">
                        <div className="workflow-step"><div className="step-number">01</div><div className="step-title">Human Input</div><div className="step-desc">Defines the goal, parameters, and ethical context.</div></div>
                        <div className="workflow-step"><div className="step-number">02</div><div className="step-title">AI Processing</div><div className="step-desc">Scans data, identifies correlations, and computes probabilities.</div></div>
                        <div className="workflow-step"><div className="step-number">03</div><div className="step-title">AI Suggestions</div><div className="step-desc">Generates drafts, clinical flags, fraud alerts, or routes.</div></div>
                        <div className="workflow-step"><div className="step-number">04</div><div className="step-title">Human Review</div><div className="step-desc">Verifies accuracy, filters hallucinations, and checks fairness.</div></div>
                        <div className="workflow-step"><div className="step-number">05</div><div className="step-title">Final Decision</div><div className="step-desc">Takes legal and moral responsibility for execution.</div></div>
                    </div>
                </div>
            </section>
        </div>
    );
}
