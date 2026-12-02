// ===================================================================
// AI DailyLife – Interactive Knowledge Quiz Engine
// Features:
// - 15 comprehensive questions spanning all 6 industries & concepts
// - Instant feedback per question
// - Next / Previous navigation with state persistence
// - Live score calculation & database persistence via SQLite API
// - Performance review breakdown table
// ===================================================================

const QUIZ_QUESTIONS = [
    // Education (Questions 1 - 3)
    {
        category: "Education",
        question: "Which feature of AI helps adapt instructional difficulty dynamically to a student's individual learning speed?",
        options: [
            "Predictive Adaptive Learning",
            "Static SQL Scripting",
            "Batch Email Automation",
            "Hardcoded HTML Forms"
        ],
        correct: 0,
        explanation: "Adaptive learning algorithms measure a student's past response accuracy and speed to dynamically serve questions matching their exact proficiency level."
    },
    {
        category: "Education",
        question: "How do pedagogical AI chatbots like Khanmigo assist learners ethically without promoting cheating?",
        options: [
            "By writing the complete final assignment automatically",
            "By offering Socratic hints and step-by-step guidance without giving direct answers",
            "By deleting challenging homework problems from the database",
            "By spoofing university test scores"
        ],
        correct: 1,
        explanation: "Socratic AI tutors guide students using thought-provoking prompts and explanations, ensuring the student still does the critical thinking."
    },
    {
        category: "Education",
        question: "What is a major limitation or ethical risk of generative AI in academic settings?",
        options: [
            "AI grading is always 100% infallible",
            "AI cannot be accessed on the internet",
            "Factual hallucinations and student plagiarism",
            "Computers cannot store text files"
        ],
        correct: 2,
        explanation: "Generative AI models can hallucinate incorrect facts or citations, and students might submit AI-written essays without understanding the concepts."
    },

    // Healthcare (Questions 4 - 6)
    {
        category: "Healthcare",
        question: "What deep learning neural network architecture is most commonly used for medical image analysis (e.g., MRI and CT scans)?",
        options: [
            "Convolutional Neural Networks (CNNs)",
            "Simple Relational Databases",
            "FTP File Transfer Protocols",
            "Static CSS Grid Layouts"
        ],
        correct: 0,
        explanation: "CNNs specialize in image pattern recognition, detecting micro-calcifications and tumors with pixel-level spatial hierarchies."
    },
    {
        category: "Healthcare",
        question: "DeepMind's AlphaFold achieved a historic scientific breakthrough in which field?",
        options: [
            "Autonomous car highway navigation",
            "Predicting 3D protein structures from amino acid sequences",
            "Automating credit card billing statements",
            "Generating video game soundtracks"
        ],
        correct: 1,
        explanation: "AlphaFold solved the 50-year-old protein folding challenge in biology, predicting millions of 3D protein structures to accelerate drug discovery."
    },
    {
        category: "Healthcare",
        question: "In the 'Human + AI Collaboration' model in healthcare, what is the role of the AI system?",
        options: [
            "Replacing licensed doctors and performing surgeries autonomously",
            "Serving as an analytical 'second pair of eyes' to flag scan abnormalities for physician review",
            "Taking legal responsibility for hospital malpractice lawsuits",
            "Prescribing unapproved medication without human oversight"
        ],
        correct: 1,
        explanation: "AI acts as a triage and decision-support tool. Licensed medical doctors always retain final diagnosis, empathy, and treatment decisions."
    },

    // Banking & Finance (Questions 7 - 9)
    {
        category: "Banking",
        question: "How does AI detect financial fraud during a credit card transaction occurring in less than 50 milliseconds?",
        options: [
            "A human teller manually phones the customer before approving every swipe",
            "An anomaly detection ML model scores transaction telemetry against historical spending patterns",
            "The bank shuts down all ATM servers overnight",
            "Traditional software rejects every purchase made on weekends"
        ],
        correct: 1,
        explanation: "Machine learning classifiers instantly evaluate device ID, location, geolocation speed, and merchant category to flag anomalous transactions."
    },
    {
        category: "Banking",
        question: "Why can machine-learning-based credit scoring expand financial inclusion?",
        options: [
            "It gives everyone unlimited loans regardless of risk",
            "It evaluates non-traditional data (utility bills, mobile payments) for individuals without prior credit history",
            "It avoids checking bank balances entirely",
            "It replaces the national currency with tokens"
        ],
        correct: 1,
        explanation: "Alternative credit scoring algorithms analyze rent and utility payment consistency, enabling unbanked populations to access fair credit."
    },
    {
        category: "Banking",
        question: "What regulatory challenge must AI banking algorithms adhere to under fair lending laws?",
        options: [
            "Code must be written in assembly language",
            "Explainability: banks must be able to justify why a credit or loan application was declined",
            "Algorithms must run without internet access",
            "No computers can be used inside bank branches"
        ],
        correct: 1,
        explanation: "Explainable AI (XAI) is legally required in finance so rejected applicants receive specific, non-discriminatory reasons for loan decisions."
    },

    // Transportation (Questions 10 - 11)
    {
        category: "Transportation",
        question: "What is 'Sensor Fusion' in autonomous self-driving vehicles?",
        options: [
            "Combining data from cameras, LiDAR, radar, and ultrasonic sensors to build an accurate 3D world model",
            "Melting hardware chips under high temperatures",
            "Playing music through all car speakers simultaneously",
            "Refueling electric batteries with hydrogen"
        ],
        correct: 0,
        explanation: "Sensor fusion integrates data from optical cameras, radar, and LiDAR to compensate for individual sensor weaknesses in weather or darkness."
    },
    {
        category: "Transportation",
        question: "How does AI-driven predictive maintenance benefit transit fleets?",
        options: [
            "It paints the buses in new colors automatically",
            "It analyzes telemetry sensor streams to predict component failure before breakdowns occur",
            "It eliminates the need for traffic signals",
            "It makes vehicle engines immune to physical wear"
        ],
        correct: 1,
        explanation: "Predictive maintenance algorithms analyze vibration, heat, and oil pressure data to schedule repairs before catastrophic road failures happen."
    },

    // Entertainment (Questions 12 - 13)
    {
        category: "Entertainment",
        question: "Which recommendation strategy suggests movies to you based on the viewing habits of users with similar taste profiles?",
        options: [
            "Collaborative Filtering",
            "Static Database Sorting",
            "Random Number Generation",
            "Alphabetical Title Indexing"
        ],
        correct: 0,
        explanation: "Collaborative filtering identifies patterns between users who shared high ratings on the same items and predicts future preferences."
    },
    {
        category: "Entertainment",
        question: "NVIDIA's DLSS technology uses deep learning neural networks to accomplish which task in gaming?",
        options: [
            "Banning abusive players from chat rooms",
            "Upscaling lower-resolution frames to higher resolution in real-time to boost frame rates",
            "Printing physical DVD game discs",
            "Simulating human keyboard clicks"
        ],
        correct: 1,
        explanation: "Deep Learning Super Sampling (DLSS) reconstructs high-fidelity image frames from lower-resolution renders using AI tensor cores."
    },

    // Software Development & Conceptual (Questions 14 - 15)
    {
        category: "Software Development",
        question: "What is the primary difference between Traditional Software and Artificial Intelligence?",
        options: [
            "Traditional software learns from patterns; AI works only on static if-else statements",
            "Traditional software follows explicit hardcoded rules; AI learns patterns and representations from data",
            "Traditional software requires a GPU; AI requires no hardware",
            "Traditional software is never used in modern computers"
        ],
        correct: 1,
        explanation: "Traditional software is deterministic based on programmer rules. AI algorithms generalize from training data to predict outcomes or generate solutions."
    },
    {
        category: "Software Development",
        question: "What is the correct 5-step sequence in the Human-AI Collaboration workflow?",
        options: [
            "AI Decision → Human Input → Automatic Execution → No Review → Final Decision",
            "Human Input → AI Processing → AI Suggestions → Human Review → Final Decision",
            "Human Review → Final Decision → AI Suggestions → Human Input → AI Processing",
            "Random Guessing → Traditional Scripting → Database Wipe → Bug Report → End"
        ],
        correct: 1,
        explanation: "The responsible Human-in-the-Loop paradigm follows: Human Input → AI Processing → AI Suggestions → Human Review → Final Decision."
    }
];

let currentQuestionIndex = 0;
let userAnswers = new Array(QUIZ_QUESTIONS.length).fill(null);

document.addEventListener('DOMContentLoaded', () => {
    initQuiz();
});

function initQuiz() {
    renderQuestion(currentQuestionIndex);

    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const retakeBtn = document.getElementById('retakeQuizBtn');

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (currentQuestionIndex > 0) {
                currentQuestionIndex--;
                renderQuestion(currentQuestionIndex);
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (currentQuestionIndex < QUIZ_QUESTIONS.length - 1) {
                currentQuestionIndex++;
                renderQuestion(currentQuestionIndex);
            } else {
                finishQuiz();
            }
        });
    }

    if (retakeBtn) {
        retakeBtn.addEventListener('click', () => {
            resetQuiz();
        });
    }
}

/**
 * Renders the question at the specified index
 */
function renderQuestion(index) {
    const q = QUIZ_QUESTIONS[index];
    const total = QUIZ_QUESTIONS.length;

    // 1. Update Header Counters & Progress
    const counter = document.getElementById('questionCounter');
    const progressBar = document.getElementById('quizProgressBar');
    if (counter) counter.textContent = `${index + 1} / ${total}`;
    if (progressBar) progressBar.style.width = `${((index + 1) / total) * 100}%`;

    // 2. Set Category Badge & Question Text
    const categoryBadge = document.getElementById('questionCategory');
    const questionText = document.getElementById('questionText');
    if (categoryBadge) {
        categoryBadge.textContent = q.category;
    }
    if (questionText) {
        questionText.textContent = q.question;
    }

    // 3. Render 4 Options
    const optionsContainer = document.getElementById('optionsContainer');
    optionsContainer.innerHTML = '';
    const letters = ['A', 'B', 'C', 'D'];

    const hasAnswered = userAnswers[index] !== null;

    q.options.forEach((opt, optIdx) => {
        const optionItem = document.createElement('div');
        optionItem.className = 'option-item';
        optionItem.setAttribute('data-index', optIdx);

        if (userAnswers[index] === optIdx) {
            optionItem.classList.add('selected');
        }

        // If previously answered, display color state
        if (hasAnswered) {
            if (optIdx === q.correct) {
                optionItem.classList.add('correct');
            } else if (userAnswers[index] === optIdx) {
                optionItem.classList.add('wrong');
            }
        }

        optionItem.innerHTML = `
            <div class="option-letter">${letters[optIdx]}</div>
            <div class="option-label" style="flex: 1;">${opt}</div>
        `;

        // Handle Click
        optionItem.addEventListener('click', () => {
            if (userAnswers[index] === null) {
                selectOption(index, optIdx);
            }
        });

        optionsContainer.appendChild(optionItem);
    });

    // 4. Update Feedback Box
    const feedbackBox = document.getElementById('feedbackBox');
    if (hasAnswered) {
        showFeedback(index);
    } else {
        feedbackBox.style.display = 'none';
    }

    // 5. Update Navigation Buttons State
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    if (prevBtn) prevBtn.disabled = (index === 0);
    if (nextBtn) {
        nextBtn.disabled = (userAnswers[index] === null);
        nextBtn.innerHTML = (index === total - 1) 
            ? 'Complete Quiz &rarr;' 
            : 'Next &rarr;';
    }
    if (window.aiDailyLifeAnimations?.animateQuizQuestion) {
        window.aiDailyLifeAnimations.animateQuizQuestion();
    }
}

/**
 * Handle Option Selection and Instant Feedback
 */
function selectOption(qIndex, selectedOptIdx) {
    userAnswers[qIndex] = selectedOptIdx;
    const q = QUIZ_QUESTIONS[qIndex];
    const options = document.querySelectorAll('.option-item');

    options.forEach((opt, idx) => {
        if (idx === q.correct) {
            opt.classList.add('correct');
        } else if (idx === selectedOptIdx) {
            opt.classList.add('wrong');
        }
    });

    showFeedback(qIndex);

    // Enable Next button
    const nextBtn = document.getElementById('nextBtn');
    if (nextBtn) nextBtn.disabled = false;
}

/**
 * Displays instant educational explanation
 */
function showFeedback(qIndex) {
    const q = QUIZ_QUESTIONS[qIndex];
    const feedbackBox = document.getElementById('feedbackBox');
    const isCorrect = userAnswers[qIndex] === q.correct;

    feedbackBox.style.display = 'block';
    if (isCorrect) {
        feedbackBox.className = 'quiz-feedback-box alert alert-success';
        feedbackBox.innerHTML = `
            <div>
                <strong>&#10003; Correct!</strong><br>
                ${q.explanation}
            </div>
        `;
    } else {
        feedbackBox.className = 'quiz-feedback-box alert alert-danger';
        feedbackBox.innerHTML = `
            <div>
                <strong>&#10005; Incorrect.</strong><br>
                Correct answer is: <em>${q.options[q.correct]}</em>.<br>
                ${q.explanation}
            </div>
        `;
    }
    if (window.aiDailyLifeAnimations?.animateQuizFeedback) {
        window.aiDailyLifeAnimations.animateQuizFeedback(feedbackBox, isCorrect);
    }
}

/**
 * Calculates score and reveals final results card
 */
async function finishQuiz() {
    let score = 0;
    const total = QUIZ_QUESTIONS.length;

    QUIZ_QUESTIONS.forEach((q, idx) => {
        if (userAnswers[idx] === q.correct) {
            score++;
        }
    });

    // 1. Hide Question Box & Header
    document.getElementById('questionBox').style.display = 'none';
    document.getElementById('quizHeaderCard').style.display = 'none';

    // 2. Reveal Result Card
    const resultCard = document.getElementById('resultCard');
    resultCard.style.display = 'block';

    document.getElementById('finalScoreDisplay').textContent = score;
    document.getElementById('finalTotalDisplay').textContent = `out of ${total}`;

    // 3. Dynamic Result Messaging
    const percentage = Math.round((score / total) * 100);
    const resultMsg = document.getElementById('resultMessage');
    const resultSub = document.getElementById('resultSubtext');

    if (percentage >= 80) {
        resultMsg.textContent = "Outstanding Performance";
        resultMsg.style.color = "var(--success)";
        resultSub.textContent = `You scored ${percentage}%. You have an exceptional grasp of AI technologies and industry applications.`;
    } else if (percentage >= 50) {
        resultMsg.textContent = "Good Effort";
        resultMsg.style.color = "var(--info)";
        resultSub.textContent = `You scored ${percentage}%. You understand the core fundamentals well. Review the breakdown to master edge cases.`;
    } else {
        resultMsg.textContent = "Keep Learning";
        resultMsg.style.color = "var(--danger)";
        resultSub.textContent = `You scored ${percentage}%. Revisit the AI Applications Explorer sections to strengthen your concepts.`;
    }

    if (window.aiDailyLifeAnimations?.animateQuizResult) {
        window.aiDailyLifeAnimations.animateQuizResult(score, total);
    }

    // 4. Populate Summary Breakdown Table
    const tableBody = document.getElementById('summaryTableBody');
    tableBody.innerHTML = '';

    QUIZ_QUESTIONS.forEach((q, idx) => {
        const row = document.createElement('tr');
        const userOpt = userAnswers[idx] !== null ? q.options[userAnswers[idx]] : 'Unanswered';
        const correctOpt = q.options[q.correct];
        const isCorrect = userAnswers[idx] === q.correct;

        row.innerHTML = `
            <td><strong>#${idx + 1}</strong></td>
            <td><strong>[${q.category}]</strong> ${q.question}</td>
            <td style="color: ${isCorrect ? 'var(--success)' : 'var(--danger)'};">${userOpt}</td>
            <td style="color: var(--success);">${correctOpt}</td>
            <td>
                ${isCorrect 
                    ? '<span class="status-pill explored">&#10003; Correct</span>' 
                    : '<span class="status-pill" style="color:var(--danger); background:var(--danger-bg); border-color:var(--danger);">&#10005; Wrong</span>'}
            </td>
        `;
        tableBody.appendChild(row);
    });

    // 5. Save Quiz Result to Database via Backend API
    try {
        await fetch('/api/save-quiz-result', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                score: score,
                total_questions: total
            })
        });
    } catch (err) {
        console.error('Failed to save quiz result:', err);
    }
}

/**
 * Resets Quiz State for Retake
 */
function resetQuiz() {
    currentQuestionIndex = 0;
    userAnswers = new Array(QUIZ_QUESTIONS.length).fill(null);

    document.getElementById('resultCard').style.display = 'none';
    document.getElementById('questionBox').style.display = 'block';
    document.getElementById('quizHeaderCard').style.display = 'flex';

    renderQuestion(0);
}
