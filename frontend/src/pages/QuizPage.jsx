import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { QUIZ_QUESTIONS } from '../data/sectorsData';
import { apiFetch } from '../utils/api';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function QuizPage() {
    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState(() => Array(QUIZ_QUESTIONS.length).fill(null));
    const [finished, setFinished] = useState(false);

    const questionBoxRef = useRef(null);
    const feedbackRef = useRef(null);
    const ringRef = useRef(null);
    const scoreElRef = useRef(null);

    const total = QUIZ_QUESTIONS.length;
    const q = QUIZ_QUESTIONS[currentIdx];
    const selected = answers[currentIdx];
    const hasAnswered = selected !== null;

    useEffect(() => {
        if (finished || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        if (questionBoxRef.current) {
            gsap.fromTo(questionBoxRef.current, { y: 8, opacity: 0.7 }, { y: 0, opacity: 1, duration: 0.25, ease: 'power2.out', clearProps: 'all' });
        }
    }, [currentIdx, finished]);

    const handleSelect = (optIdx) => {
        if (hasAnswered) return;
        setAnswers((prev) => {
            const next = [...prev];
            next[currentIdx] = optIdx;
            return next;
        });

        setTimeout(() => {
            if (!feedbackRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            if (optIdx === q.correct) {
                gsap.fromTo(feedbackRef.current, { scale: 0.98, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: 'power2.out', clearProps: 'all' });
            } else {
                gsap.fromTo(feedbackRef.current, { x: -6 }, { x: 0, duration: 0.32, ease: 'elastic.out(1, 0.35)', clearProps: 'transform' });
            }
        }, 0);
    };

    const score = answers.reduce((acc, ans, idx) => (ans === QUIZ_QUESTIONS[idx].correct ? acc + 1 : acc), 0);
    const percentage = Math.round((score / total) * 100);

    const handleFinish = async () => {
        setFinished(true);
        try {
            await apiFetch('/api/save-quiz-result', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ score, total_questions: total }),
            });
        } catch {}
    };

    useEffect(() => {
        if (!finished) return;
        const circumference = 408;
        const targetOffset = total > 0 ? circumference * (1 - score / total) : circumference;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            if (ringRef.current) ringRef.current.style.strokeDashoffset = String(targetOffset);
            return;
        }
        if (ringRef.current) {
            gsap.fromTo(ringRef.current, { strokeDashoffset: circumference }, { strokeDashoffset: targetOffset, duration: 0.9, ease: 'power3.out' });
        }
        if (scoreElRef.current) {
            const state = { val: 0 };
            gsap.to(state, {
                val: score,
                duration: 0.8,
                ease: 'power2.out',
                onUpdate: () => {
                    if (scoreElRef.current) scoreElRef.current.textContent = String(Math.round(state.val));
                },
            });
        }
    }, [finished, score, total]);

    const resetQuiz = () => {
        setCurrentIdx(0);
        setAnswers(Array(QUIZ_QUESTIONS.length).fill(null));
        setFinished(false);
    };

    return (
        <div className="quiz-container">
            {!finished ? (
                <>
                    <div className="quiz-header-card" id="quizHeaderCard">
                        <div>
                            <h1>AI Knowledge Quiz</h1>
                            <p className="section-subtitle">
                                Test your understanding of AI across Education, Healthcare, Banking, Transportation, Entertainment &amp; Software Development.
                            </p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <span className="eyebrow">Question</span>
                            <div className="quiz-counter-value" id="questionCounter">{currentIdx + 1} / {total}</div>
                        </div>
                        <div className="quiz-progress-bar-wrap">
                            <div className="quiz-progress-bar" id="quizProgressBar" style={{ width: `${((currentIdx + 1) / total) * 100}%` }} />
                        </div>
                    </div>

                    <div className="question-card" id="questionBox" ref={questionBoxRef}>
                        <div className="question-badge" id="questionCategory">{q.category}</div>
                        <h2 className="question-text" id="questionText">{q.question}</h2>

                        <div className="options-list" id="optionsContainer">
                            {q.options.map((opt, optIdx) => {
                                let cls = 'option-item';
                                if (selected === optIdx) cls += ' selected';
                                if (hasAnswered) {
                                    if (optIdx === q.correct) cls += ' correct';
                                    else if (selected === optIdx) cls += ' wrong';
                                }
                                return (
                                    <div key={optIdx} className={cls} onClick={() => handleSelect(optIdx)}>
                                        <div className="option-letter">{LETTERS[optIdx]}</div>
                                        <div className="option-label" style={{ flex: 1 }}>{opt}</div>
                                    </div>
                                );
                            })}
                        </div>

                        {hasAnswered && (
                            <div
                                ref={feedbackRef}
                                id="feedbackBox"
                                className={`quiz-feedback-box alert ${selected === q.correct ? 'alert-success' : 'alert-danger'}`}
                                style={{ display: 'block' }}
                            >
                                {selected === q.correct ? (
                                    <div><strong>&#10003; Correct!</strong><br />{q.explanation}</div>
                                ) : (
                                    <div><strong>&#10005; Incorrect.</strong><br />Correct answer is: <em>{q.options[q.correct]}</em>.<br />{q.explanation}</div>
                                )}
                            </div>
                        )}

                        <div className="quiz-actions">
                            <button className="btn btn-secondary" type="button" disabled={currentIdx === 0} onClick={() => setCurrentIdx((i) => i - 1)}>
                                &larr; Previous
                            </button>
                            <button
                                className="btn btn-primary"
                                type="button"
                                disabled={!hasAnswered}
                                onClick={() => (currentIdx < total - 1 ? setCurrentIdx((i) => i + 1) : handleFinish())}
                            >
                                {currentIdx === total - 1 ? 'Complete Quiz →' : 'Next →'}
                            </button>
                        </div>
                    </div>
                </>
            ) : (
                <div className="quiz-result-card" id="resultCard" style={{ display: 'block' }}>
                    <div className="score-ring-wrap">
                        <svg className="score-ring-svg" viewBox="0 0 150 150" width="150" height="150" aria-hidden="true">
                            <circle className="score-ring-bg" cx="75" cy="75" r="65" />
                            <circle className="score-ring-fg" ref={ringRef} cx="75" cy="75" r="65" />
                        </svg>
                        <div>
                            <div className="score-number" ref={scoreElRef}>{score}</div>
                            <div className="score-total">out of {total}</div>
                        </div>
                    </div>

                    <h2 className="result-message" style={{ color: percentage >= 80 ? 'var(--success)' : percentage >= 50 ? 'var(--info)' : 'var(--danger)' }}>
                        {percentage >= 80 ? 'Outstanding Performance' : percentage >= 50 ? 'Good Effort' : 'Keep Learning'}
                    </h2>
                    <p className="result-subtext">
                        You scored {percentage}%. Review your performance summary across all six industry domains below.
                    </p>

                    <div className="result-actions-row">
                        <button className="btn btn-primary" type="button" onClick={resetQuiz}>Retake Quiz</button>
                        <Link to="/dashboard" className="btn btn-secondary">Return to Dashboard</Link>
                        <Link to="/explorer" className="btn btn-outline-primary">Revisit AI Explorer</Link>
                    </div>

                    <div className="quiz-summary-table-wrap">
                        <h3 className="display-title" style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Answer Breakdown</h3>
                        <div className="table-responsive" data-lenis-prevent>
                            <table className="comparison-table" id="summaryTable">
                                <thead>
                                    <tr>
                                        <th style={{ width: '8%' }}>#</th>
                                        <th>Question</th>
                                        <th style={{ width: '25%' }}>Your Answer</th>
                                        <th style={{ width: '25%' }}>Correct Answer</th>
                                        <th style={{ width: '12%' }}>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {QUIZ_QUESTIONS.map((item, idx) => {
                                        const isOk = answers[idx] === item.correct;
                                        return (
                                            <tr key={idx}>
                                                <td><strong>#{idx + 1}</strong></td>
                                                <td><strong>[{item.category}]</strong> {item.question}</td>
                                                <td style={{ color: isOk ? 'var(--success)' : 'var(--danger)' }}>
                                                    {answers[idx] !== null ? item.options[answers[idx]] : 'Unanswered'}
                                                </td>
                                                <td style={{ color: 'var(--success)' }}>{item.options[item.correct]}</td>
                                                <td>
                                                    {isOk ? (
                                                        <span className="status-pill explored">&#10003; Correct</span>
                                                    ) : (
                                                        <span className="status-pill" style={{ color: 'var(--danger)', background: 'var(--danger-bg)', borderColor: 'var(--danger)' }}>&#10005; Wrong</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
