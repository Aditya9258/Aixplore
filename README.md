# AI DailyLife – AI Applications Explorer

**AI DailyLife** is a full-stack educational web application designed as an **MCA (Master of Computer Applications) Mini Project**. It provides computer science students, teachers, and curious learners with an interactive platform to explore how Artificial Intelligence is applied across everyday life and key industries.

---

## 📖 1. Project Introduction & Problem Statement

### The Problem
Many introductory computer applications and engineering curricula teach Artificial Intelligence through abstract mathematics and isolated algorithms. As a result, students often struggle to:
1. Differentiate between **Traditional Software**, **Rule-based Automation**, and **Statistical Machine Learning (AI)**.
2. Understand where and how AI models (like Computer Vision, NLP, and Deep Neural Networks) operate in practical systems like hospitals, banks, traffic control, and streaming engines.
3. Comprehend the critical need for **Human-in-the-Loop** ethical governance and verification.

### The Solution
**AI DailyLife – AI Applications Explorer** bridges this pedagogical gap by providing:
- **6 Deep-Dive Industry Modules** covering Education, Healthcare, Banking, Transportation, Entertainment, and Software Development.
- **Interactive Comparison Systems** contrasting Traditional Software, Automation, and Artificial Intelligence.
- **Human + AI Collaboration Workflow** demonstrating the 5-step responsible AI framework.
- **15-Question Interactive Knowledge Quiz** with instantaneous feedback, categorization, score computation, and database tracking.
- **DailyLife AI Assistant** powered by Google Gemini to answer questions in simple, pedagogical English.

---

## ✨ 2. Key Features

### 🔐 User Authentication & Security
- Secure student account registration with email validation.
- Werkzeug salted password hashing (`generate_password_hash` & `check_password_hash`).
- Session-based access control protecting Dashboard, Explorer, and Quiz routes.
- Parameterized SQLite queries preventing SQL injection vulnerabilities.

### 📊 Modern Glassmorphism Dashboard
- Welcome greeting personalized with student name.
- Real-time learning statistics:
  - Explored industries counter (`/ 6`).
  - Total completed quiz attempts.
  - Highest quiz score.
- Dynamic industry cards with progress indicators ("Pending" vs "Explored ✓").
- Quick navigation shortcuts to core conceptual modules.

### 🧭 Comprehensive AI Applications Explorer
Deep-dive architectural breakdowns across six industries:
1. **Education:** Personalized learning paths, 24/7 AI tutors (Khanmigo), automatic grading, student retention forecasting.
2. **Healthcare:** Medical image processing with CNNs, DeepMind AlphaFold protein folding, remote patient vitals monitoring, drug formulation.
3. **Banking & Finance:** Sub-50ms fraud anomaly detection, alternative credit risk scoring, conversational banking, AML transaction graphing.
4. **Transportation:** Sensor fusion (LiDAR, Radar, Cameras), Waymo & Tesla autonomous driving, predictive traffic management, fleet maintenance.
5. **Entertainment:** Collaborative filtering matrix factorization, Spotify acoustic feature extraction, NVIDIA DLSS super-sampling.
6. **Software Development:** LLM-assisted code generation (GitHub Copilot, Gemini CLI), automated test synthesis, security vulnerability detection.

**Each industry features 6 standardized learning sections:**
- *What is AI in this industry?*
- *Real-world applications*
- *Practical real-life examples*
- *Benefits of AI*
- *Limitations and challenges*
- *Human + AI collaboration*

### ⚖️ Traditional Software vs Automation vs AI
- Interactive cards breaking down definitions and operational principles.
- Visual comparative matrix comparing adaptability, ambiguity handling, and cross-industry examples in banking, healthcare, and education.

### 🤝 Human + AI Collaboration (Human-in-the-Loop)
- Visual 5-step workflow diagram:
  $$\text{Human Input} \longrightarrow \text{AI Processing} \longrightarrow \text{AI Suggestions} \longrightarrow \text{Human Review} \longrightarrow \text{Final Decision}$$
- In-depth look at ethical responsibility, bias mitigation, and active continuous learning.

### 🤖 DailyLife AI Assistant (Gemini Integration)
- Built-in floating chat drawer with typing animation.
- Answers questions about AI applications and concepts.
- Client-side markdown renderer for clean formatting (bolding, bullet points, inline code).
- Resilient fallback engine: if no API key is supplied, a built-in educational response guides the student.

### 📝 Interactive Knowledge Quiz
- 15 questions covering all 6 industries and conceptual pillars.
- Instant answer feedback highlighting correct/incorrect choices with explanations.
- Dynamic progress bar and navigation buttons (Next/Previous).
- Final score screen with percentage tiers and comprehensive review breakdown table.
- Automatic score persistence to SQLite database.

---

## 🛠️ 3. Technology Stack

| Layer | Technology | Details |
|---|---|---|
| **Backend** | Python 3 | Clean, readable syntax suitable for MCA students |
| **Framework** | Flask 3 | Lightweight WSGI web framework |
| **Frontend** | HTML5, CSS3, JavaScript | Modern, vanilla implementation without heavy frameworks |
| **Template Engine** | Jinja2 | Reusable components and template inheritance |
| **Database** | SQLite 3 | Zero-configuration relational database with foreign keys |
| **AI Integration** | Google Gen AI Python SDK | Google Gemini models (`gemini-2.5-flash`) |
| **Styling** | Futuristic Glassmorphism | Dark theme (`#080B16`), violet & electric blue gradients |

---

## 📁 4. Project Folder Structure

```text
AI-DailyLife/
│
├── app.py                   # Core Flask application, routes & API endpoints
├── config.py                # Environment configuration & settings
├── database.py              # SQLite connection helper & schema initializer
├── test_app.py              # Automated test suite (6 unittests)
├── requirements.txt         # Python package dependencies
├── .env.example             # Template for environment variables
├── .gitignore               # Ignored files for version control
│
├── templates/               # Jinja2 HTML templates
│   ├── base.html            # Base layout with navbar, footer & chatbot widget
│   ├── login.html           # Student login page
│   ├── signup.html          # Student registration page
│   ├── dashboard.html       # Analytics & industry progress dashboard
│   ├── explorer.html        # 6 industry guides, comparison & collaboration
│   └── quiz.html            # 15-question interactive quiz & score breakdown
│
└── static/                  # Static assets
    ├── css/
    │   └── style.css        # Premium dark glassmorphism stylesheet
    └── js/
        ├── main.js          # Password toggle, scroll spy & alerts
        ├── chatbot.js       # DailyLife AI Gemini assistant client
        └── quiz.js          # Interactive quiz engine & scoring logic
```

---

## 🗄️ 5. Database Schema Design

The SQLite database (`ai_dailylife.db`) contains three relational tables:

```sql
-- 1. Users Table
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Quiz Results Table
CREATE TABLE quiz_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    score INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Explored Industries Table
CREATE TABLE explored_industries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    industry_name TEXT NOT NULL,
    explored_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, industry_name)
);
```

---

## 🚀 6. Installation & Execution Guide

### Prerequisites
- Python 3.10+ installed on your computer.
- Git (optional).

### Step 1: Clone or Navigate to the Workspace
```bash
cd "c:\Users\raush\OneDrive\Desktop\AI DailyLife"
```

### Step 2: Create and Activate a Virtual Environment
**On Windows (PowerShell):**
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**On Windows (Command Prompt):**
```cmd
python -m venv venv
venv\Scripts\activate.bat
```

**On Linux / macOS:**
```bash
python3 -m venv venv
source venv/bin/activate
```

### Step 3: Install Required Dependencies
```bash
pip install -r requirements.txt
```

### Step 4: Configure Environment Variables
Copy `.env.example` to create a `.env` file:

**On Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**On Linux / macOS:**
```bash
cp .env.example .env
```

Open `.env` in a text editor and add your **Google Gemini API Key**:
```env
SECRET_KEY=your_secure_secret_key_here
GEMINI_API_KEY=AIzaSy...your_gemini_api_key...
GEMINI_MODEL=gemini-2.5-flash
PORT=5000
```
> **Tip:** You can obtain a free Gemini API key from [Google AI Studio](https://aistudio.google.com/).  
> If no key is set, the application still functions normally using built-in educational fallback responses.

### Step 5: Initialize the Database
```bash
python database.py
```
*(The tables are also automatically created upon starting `app.py`).*

### Step 6: Run the Automated Unit Tests
Verify all endpoints, database queries, and session authentication:
```bash
python -m unittest test_app.py
```

### Step 7: Launch the Application
```bash
python app.py
```
Open your browser and navigate to:
```
http://127.0.0.1:5000
```

### Deploying to Render

This repository includes a `render.yaml` Blueprint with the Python build and Gunicorn start commands. When creating a new Render Blueprint, provide these private environment values when prompted:

- `MONGO_URI`: MongoDB Atlas application connection string. A local `127.0.0.1` URI cannot be reached from Render.
- `ADMIN_PASSWORD`: the password for the administrator email configured in the Blueprint.

For an existing Render Web Service, set `MONGO_URI`, `MONGO_DB_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `SECRET_KEY` under **Environment**, then redeploy. The service checks MongoDB at startup and exposes `/healthz` as its health check, so a missing or unreachable database is visible in the deploy logs instead of appearing as a broken login page.

---

## 📸 7. Application Walkthrough & User Guide

1. **Sign Up:** Navigate to `/signup` and register a new student account.
2. **Sign In:** Log in with your email and password at `/login`.
3. **Explore the Dashboard:** View your personalized progress, industry statistics, and quick launch buttons.
4. **Study AI Sectors:** Click into `/explorer` to study detailed breakdowns across Education, Healthcare, Banking, Transportation, Entertainment, and Software Development. Click "Mark as Explored" on each to update your dashboard counter.
5. **Review Comparisons:** Scroll to the Traditional Software vs Automation vs AI table and Human-in-the-Loop 5-step workflow.
6. **Chat with AI:** Click the floating purple spark button in the bottom-right corner to open the **DailyLife AI Assistant** and ask any questions.
7. **Take the Quiz:** Navigate to `/quiz` and test your knowledge across 15 questions. Receive instant feedback and view your final graded report card.

---

## 🎓 8. Academic Notes & Demonstrations (MCA Mini Project)

- **Simplicity & Readability:** Clean separation of concerns (Model in `database.py`, Controller in `app.py`, Views in `templates/` and `static/`).
- **Security Best Practices:** Passwords are never stored in plain text; SQL queries utilize parameter substitution (`?`).
- **Explainability:** All code files include descriptive docstrings and comments explaining foundational concepts for viva/presentation examinations.

---

## 📜 License
This project is developed for educational purposes under the MIT License.
