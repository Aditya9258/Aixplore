# AI DailyLife – Complete Project Overview & Architecture Guide

> **Purpose of this Document:** This file is a comprehensive technical and design reference for the **AI DailyLife – AI Applications Explorer** codebase. It is structured to give any AI model or developer complete context on the project's purpose, tech stack, database schema, backend routes, end-to-end user flows, and current UI/UX design system.

---

## 1. Project Overview

**AI DailyLife** is a full-stack educational web application built as an **MCA (Master of Computer Applications) Semester I Mini Project**. It helps computer science students and learners understand how Artificial Intelligence is applied in everyday life and across major industries, how AI differs from traditional rule-based software and workflow automation, and why **Human-in-the-Loop** collaboration and ethics matter.

### Core Capabilities
1. **Authentication & Role Separation:** Student registration/login, dedicated Administrator login, salted password hashing, and session-based route protection.
2. **Student Dashboard:** Personalized progress overview tracking explored industries (`X / 6`), quiz attempts, top quiz score, and quick navigation.
3. **AI Applications Explorer:** Deep-dive educational modules for **6 industries** (*Education, Healthcare, Banking, Transportation, Entertainment, Software Development*), live search & category filtering, a qualitative capability comparison infographic with **CSV export**, a Traditional vs. Automation vs. AI comparison matrix, and a 5-step Human + AI Collaboration workflow.
4. **Interactive Knowledge Quiz:** A 15-question multiple-choice quiz spanning all 6 sectors with instant per-question feedback, explanations, score tiering, answer breakdown table, and persistent database scoring.
5. **DailyLife AI Assistant:** A floating chat widget powered by the **Google GenAI SDK** (`gemini-3.8-flash` default) with a built-in educational fallback response when no `GEMINI_API_KEY` is configured.
6. **Administrator Command Center:** Platform-wide analytics, live-searchable student registry, sector exploration popularity bars, recent quiz submissions, and cascade student deletion.

---

## 2. Repository Structure

```text
AI-DailyLife/
├── .env.example                       # Sample environment variables for local & hosted runs
├── .python-version                    # Python runtime version (3.12)
├── README.md                          # Project introduction and setup guide
├── requirements.txt                   # Python dependencies
├── backend/
│   ├── __init__.py
│   ├── app.py                         # Flask app factory, auth, page routes, JSON APIs, admin routes
│   ├── config.py                      # Config class loading .env & hosting environment rules
│   └── test_app.py                    # 9-test unittest suite using in-memory SQLite (:memory:)
├── database/
│   ├── __init__.py
│   └── database.py                    # Dual SQLite/PostgreSQL adapter with Mongo-style collection API
└── frontend/
    ├── templates/                     # Jinja2 HTML templates
    │   ├── base.html                  # Global shell (navbar, breadcrumbs, flash alerts, chat widget, footer)
    │   ├── login.html                 # Split-screen student login page
    │   ├── signup.html                # Split-screen student registration page
    │   ├── dashboard.html             # Student learning dashboard
    │   ├── explorer.html              # 6-sector AI explorer, comparison matrix, Human+AI workflow
    │   ├── quiz.html                  # 15-question interactive quiz UI
    │   ├── profile.html               # Signed-in user profile details
    │   ├── admin_login.html           # Dedicated administrator login page
    │   └── admin.html                 # Administrator command center
    └── public/                        # Static assets (served at root URL via static_url_path='')
        ├── css/
        │   └── style.css              # Complete design system (dark glassmorphism + light theme + responsive)
        └── js/
            ├── main.js                # Theme toggle, password visibility toggle, scroll-spy, CSV export, alert auto-dismiss
            ├── chatbot.js             # Floating AI chat widget logic, /api/ask-ai fetch, Markdown formatter
            └── quiz.js                # 15-question quiz bank, state, instant feedback, scoring, DB save
```

---

## 3. Technology Stack

| Layer | Technology | Details |
|---|---|---|
| **Language** | Python `3.12` | Defined in `.python-version` |
| **Web Framework** | Flask `>=3.1.3` | WSGI app in `backend/app.py`, Jinja2 templating, cookie sessions |
| **Security** | Werkzeug `>=3.1.8` | `generate_password_hash` / `check_password_hash`, `HttpOnly` & `SameSite=Lax` cookies |
| **Database (Local)** | SQLite (`sqlite3`) | Zero-setup local file (`ai_dailylife.db`) or `:memory:` for tests |
| **Database (Hosted)** | PostgreSQL (`psycopg[binary,pool]>=3.2,<4`) | Connection-pooled via `psycopg_pool.ConnectionPool` when `DATABASE_URL` / `POSTGRES_URL` is set |
| **AI Integration** | Google GenAI SDK (`google-genai>=3.6.1`) | Calls `gemini-3.8-flash` (configurable via `GEMINI_MODEL`) |
| **Config & Server** | `python-dotenv>=1.2.4`, `gunicorn` | `.env` loading and production WSGI serving |
| **Frontend** | Vanilla HTML5, CSS3, ES6+ JavaScript | No frontend build step or JS framework |
| **Typography & Icons** | Google Fonts (`Inter`), Font Awesome `6.5.1` | Loaded via CDN in `base.html` |

---

## 4. Configuration & Environment Variables

Handled in `backend/config.py` (`Config` class):

| Variable | Default / Behavior | Notes |
|---|---|---|
| `SECRET_KEY` | `'ai-dailylife-dev-secret-key-2026'` locally | **Required** if `VERCEL` or `RENDER` env var is truthy (`RuntimeError` if missing). |
| `DATABASE_URL` / `POSTGRES_URL` | `""` | If set, uses `PostgresDatabase`. **Required** on `VERCEL` or `RENDER`. |
| `DATABASE_PATH` | `<PROJECT_ROOT>/ai_dailylife.db` | Used for local SQLite when `DATABASE_URL` is empty. |
| `GEMINI_API_KEY` | `""` | Optional; if missing or placeholder, `/api/ask-ai` returns a rich educational fallback. |
| `GEMINI_MODEL` | `'gemini-3.8-flash'` | Model passed to `genai.Client().models.generate_content()`. |
| `ADMIN_EMAIL` | `'team2mcaaids@gmail.com'` | Used by `init_db()` to upsert the admin user. |
| `ADMIN_PASSWORD` | `""` | **Required** on `VERCEL`/`RENDER`; locally skips admin provisioning if unset. |
| `PORT` | `5000` | Flask dev server port when running `backend/app.py` directly. |

**Session Cookie Flags (`Config`):**
- `SESSION_COOKIE_HTTPONLY = True`
- `SESSION_COOKIE_SAMESITE = 'Lax'`
- `SESSION_COOKIE_SECURE = IS_VERCEL or IS_RENDER`

---

## 5. Database Architecture (`database/database.py`)

The database layer implements a unified `SQLDatabase` / `SQLCollection` abstraction over both **SQLite** and **PostgreSQL**, exposing MongoDB-style methods (`find`, `find_one`, `insert_one`, `update_one`, `delete_one`, `delete_many`, `count_documents`) with parameterized SQL queries (`?` for SQLite, converted to `%s` for PostgreSQL).

### Tables & Schema

1. **`users`**
   - `id`: Primary key (`INTEGER PRIMARY KEY AUTOINCREMENT` in SQLite; `BIGINT GENERATED BY DEFAULT AS IDENTITY` in Postgres)
   - `name`: `TEXT NOT NULL`
   - `email`: `TEXT UNIQUE NOT NULL`
   - `password`: `TEXT NOT NULL` (Werkzeug hash)
   - `created_at`: `TIMESTAMP` / `TIMESTAMPTZ` (default `CURRENT_TIMESTAMP`)
   - `is_admin`: `INTEGER` (`0`/`1`) in SQLite; `BOOLEAN` in Postgres (normalized to Python `bool` in `_row()`)
   - `auth_provider`: `TEXT` (nullable; defaults to `'Email and password'` in `/profile` display)
   - `avatar`: `TEXT` (nullable)

2. **`quiz_results`**
   - `id`: Primary key
   - `user_id`: Foreign key → `users(id) ON DELETE CASCADE`
   - `score`: `INTEGER NOT NULL`
   - `total_questions`: `INTEGER NOT NULL`
   - `created_at`: `TIMESTAMP` / `TIMESTAMPTZ`
   - Index: `idx_quiz_results_user_created(user_id, created_at)`

3. **`explored_industries`**
   - `id`: Primary key
   - `user_id`: Foreign key → `users(id) ON DELETE CASCADE`
   - `industry_name`: `TEXT NOT NULL`
   - `explored_at`: `TIMESTAMP` / `TIMESTAMPTZ`
   - Constraint: `UNIQUE(user_id, industry_name)`
   - Index: `idx_explored_industries_user(user_id)`

`init_db()` runs automatically at application startup (`backend/app.py` line 23) to create tables, apply additive column migrations on `users`, create indexes, and upsert the administrator account if `ADMIN_PASSWORD` is configured.

---

## 6. Backend Architecture & Route Reference (`backend/app.py`)

### Decorators & Context Processor
- `@login_required`: Checks `'user_id' in session`; otherwise flashes a warning and redirects to `/login`.
- `@admin_required`: Checks `'user_id' in session and session.get('is_admin')`; otherwise flashes a warning and redirects to `/admin/login`.
- `@app.context_processor` (`inject_user`): Injects `current_user` (`id`, `name`, `email`, `is_admin`) and `current_year` into every Jinja2 template.

### Complete Route & API Table

| Route | Methods | Auth | Description |
|---|---|---|---|
| `/healthz` | `GET` | Public | Pings DB (`SELECT 1`); returns `{'status': 'ok'}` (`200`). |
| `/` | `GET` | Public | Redirects to `/dashboard` if signed in, else `/login`. |
| `/login` | `GET`, `POST` | Public | Validates email & password hash; sets session (`session.permanent = True` if `remember` checked); redirects admins to `/admin` and students to `/dashboard`. |
| `/signup` | `GET`, `POST` | Public | Validates non-empty fields, email regex, password length `>= 6`, password match, and duplicate email; hashes password and inserts user. |
| `/logout` | `GET` | Public | Clears session and redirects to `/login`. |
| `/auth/google` | `POST` | Public | Explicitly disabled; returns `404` JSON `{'success': False, 'message': 'Google sign-in is not configured.'}`. |
| `/profile` | `GET` | `@login_required` | Queries user by `session['user_email']`; renders `profile.html` with name, email, role (`Administrator`/`Student`), auth method, and formatted join date. |
| `/dashboard` | `GET` | `@login_required` | Loads user's `explored_industries` and `quiz_results` (sorted newest first), builds the 6 industry cards with `explored` flags, and renders `dashboard.html`. |
| `/explorer` | `GET` | `@login_required` | Loads `explored_set` for the user and renders `explorer.html`. |
| `/quiz` | `GET` | `@login_required` | Renders `quiz.html` (quiz logic runs client-side in `quiz.js`). |
| `/api/mark-explored` | `POST` | `@login_required` | Accepts JSON `{"industry_name": "..."}`. Validates against the 6 valid industries, upserts into `explored_industries`, and returns `{"success": true, "total_explored": N, "industry": "..."}`. |
| `/api/save-quiz-result` | `POST` | `@login_required` | Accepts JSON `{"score": int, "total_questions": int}`. Validates `0 <= score <= total_questions` (non-bool ints) and inserts into `quiz_results`. |
| `/api/ask-ai` | `POST` | Public | Accepts JSON `{"prompt": "..."}` (non-empty, `<= 2000` chars). Calls Gemini (`GEMINI_MODEL`) with pedagogical MCA system instructions; falls back to a structured built-in educational response if `GEMINI_API_KEY` is unset, or `503` on API failure. |
| `/admin/login` | `GET`, `POST` | Public | Authenticates only users with `is_admin == True`; sets session and redirects to `/admin`. |
| `/admin` | `GET` | `@admin_required` | Aggregates non-admin students, per-student quiz/exploration stats, overall platform KPIs, 6-sector exploration percentages, and the 10 most recent quiz attempts. |
| `/admin/delete-user/<user_id>` | `POST` | `@admin_required` | Prevents deleting admin accounts; deletes student from `users` and cascades to `quiz_results` and `explored_industries`. |

---

## 7. End-to-End Application Flows

1. **Onboarding & Authentication Flow:**
   - Unauthenticated visitors hitting `/` or protected routes are redirected to `/login`.
   - New students register at `/signup` → redirected to `/login` → authenticated session routes them to `/dashboard`.
   - Administrators sign in at `/admin/login` (or `/login` with admin credentials) → routed to `/admin`.

2. **Industry Exploration Flow:**
   - Student views 6 sector cards on `/dashboard` (showing `Pending` or `Explored` pills).
   - Clicking **Explore `<Industry>`** jumps to `/explorer#sector-<id>`.
   - On `/explorer`, the student can search keywords (`#sectorSearch`), filter by category (`#sectorCategory`), jump via sticky nav pills (with scroll-spy highlighting), and click **Mark as Explored**, which `POST`s to `/api/mark-explored` and updates the button state immediately.
   - Students can also export the **Capability comparison** grid as `ai-approach-comparison.csv` via `#exportComparisonBtn`.

3. **Knowledge Assessment Flow:**
   - Navigating to `/quiz` loads `quiz.js` with **15 hardcoded questions** across Education (1–3), Healthcare (4–6), Banking (7–9), Transportation (10–11), Entertainment (12–13), and Software Development & Conceptual (14–15).
   - Selecting an option immediately locks the question, highlights correct (green) / wrong (red) options, displays an educational explanation in `#feedbackBox`, and enables **Next**.
   - Completing question 15 triggers `finishQuiz()`: computes score & percentage tier (`>=80%` Outstanding, `>=50%` Good Effort, `<50%` Keep Learning), populates the Answer Breakdown table, and `POST`s `{score, total_questions}` to `/api/save-quiz-result`.

4. **AI Assistant Flow:**
   - Available globally via the floating `#chatToggleBtn` button (or `#openAssistantQuickBtn` on `/dashboard`).
   - Submitting `#chatForm` appends the user bubble, shows a 3-dot typing indicator, `POST`s `{prompt}` to `/api/ask-ai`, and renders the response using `chatbot.js`'s XSS-escaped `formatMarkdown()` (bold, italics, inline code, bullet lists, line breaks).

---

## 8. Current UI/UX Design System & Frontend Architecture

### Visual Identity & Dual-Theme System (`frontend/public/css/style.css`)
The application uses a **Futuristic Glassmorphism** aesthetic with **Dark Mode as default** and a **Light Mode** toggle persisted in `localStorage` (`ai-dailylife-theme`). An inline script in `base.html` `<head>` applies `data-theme="light"` before first paint to prevent theme flicker.

#### Color Tokens
| Token | Dark Mode (Default) | Light Mode (`:root[data-theme="light"]`) | Usage |
|---|---|---|---|
| `--bg-primary` | `#080B16` | `#f4f7fb` | Page background with subtle radial violet/blue glows |
| `--bg-secondary` | `#111827` | `#e8eef6` | Secondary surfaces & select dropdowns |
| `--card-bg` | `rgba(21, 27, 46, 0.75)` | `rgba(255, 255, 255, 0.92)` | Glassmorphic cards (`backdrop-filter: blur(14px)`) |
| `--primary-accent` | `#8B5CF6` (Violet) | `#8B5CF6` | Primary CTAs, active borders, glow effects |
| `--secondary-accent` | `#3B82F6` (Electric Blue) | `#3B82F6` | Secondary accents, gradients, icons |
| `--text-primary` | `#F8FAFC` | `#172033` | Headings and primary copy |
| `--text-muted` | `#94A3B8` | `#475569` | Subtitles, descriptions, nav links |
| `--success` / `--warning` / `--danger` | `#10B981` / `#F59E0B` / `#EF4444` | Same | Status pills, quiz feedback, alerts, delete actions |

### Global Shell (`base.html`)
- **Sticky Navbar (`.navbar`):** `max-width: 1240px`, frosted glass (`backdrop-filter: blur(16px)`), brand icon + `AI DailyLife` gradient wordmark, route links (`Dashboard`, `AI Explorer`, `Knowledge Quiz`, plus `Admin Panel` for admins), user badge linking to `/profile`, logout button, and `#themeToggle` button.
- **Breadcrumb Bar (`.breadcrumb-nav`):** Displayed on `dashboard`, `explorer`, `quiz`, `profile`, and `admin_dashboard`.
- **Flash Alerts (`.flash-container`):** Dismissible alerts that auto-fade and remove after **6 seconds** (`main.js`).
- **Floating AI Chat Widget (`#aiChatWidget`):** Bottom-right sparkle FAB opening a `.chat-window` drawer with header, scrollable message list, and input form.
- **Footer (`.footer`):** Copyright, MCA Mini Project attribution, direct `Admin Portal` link, and `MCA Semester I Demonstration` badge.

### Page-by-Page UI/UX Breakdown

1. **Auth Pages (`login.html`, `signup.html`):**
   - Override navbar with `.auth-topbar` (`DailyLife` checkmark logo + top-right switch link) and hide the chat widget and footer.
   - **Split-Screen Layout (`.auth-split-layout`):**
     - **Left Hero Column (`.auth-left-hero`):** Headline (*"Manage Your Life Smarter & Easier"*), 3 feature items with colored circular icons (*Be Productive*, *Stay Organized*, *Reach Your Goals*), and a custom inline **3D isometric calendar & clock SVG** illustration.
     - **Right Panel (`.auth-right-panel`):** Glassmorphism card (`.auth-card-image1`) with top glowing icon badge, icon-prefixed inputs, password visibility toggle (`setupPasswordToggle` in `main.js`), and gradient submit button.
   - **`admin_login.html`:** Uses the standard `base.html` shell with a centered `.auth-container.glass-panel` card and shield icon.

2. **Dashboard (`dashboard.html`):**
   - **Welcome Banner:** Personalized greeting badge + *"Ask DailyLife AI"* quick-launch button (`#openAssistantQuickBtn`).
   - **Stats Row (`.stats-overview`):** 3 glassmorphic stat cards (*Industries Explored `X / 6`*, *Quiz Attempts Completed*, *Top Quiz Score*).
   - **AI Application Sectors (`.industries-grid`):** 6 uniform cards with sector icon, `Pending` / `Explored` status pill, description, and deep-link button to `/explorer#sector-<id>`.
   - **Core Conceptual Pillars (`.comparison-grid`):** 3 cards linking to the Comparison Table, Human + AI Collaboration framework, and 15-Question Quiz.

3. **AI Applications Explorer (`explorer.html`):**
   - **Quick Nav Bar (`.industry-nav-bar`):** Anchor pills for all 6 sectors + Comparison + Human + AI, synchronized with scroll position via `setupScrollSpy()` in `main.js`.
   - **Search & Filter Bar (`.explorer-tools`):** Live text search (`#sectorSearch`), sector dropdown (`#sectorCategory`), and `aria-live="polite"` results counter (`#explorerResultsSummary`) filtering both sections and individual `.subsection-card` items client-side.
   - **6 Standardized Industry Blocks (`.industry-detail-block`):** Each has a header card with gradient icon + `.mark-explored-btn` and a 6-card grid (*1. What is AI*, *2. Real-World Applications*, *3. Practical Examples*, *4. Benefits*, *5. Limitations & Challenges*, *6. Human + AI Collaboration*).
   - **Capability Comparison & Matrix (`#comparison-section`):** Visual `.capability-grid` with Low/Some/High meter bars, **Export comparison CSV** button (`#exportComparisonBtn`), 3 paradigm summary cards, and a full `.comparison-table`.
   - **Human + AI Collaboration (`#collaboration-section`):** 5-step horizontal workflow diagram (*1. Human Input → 2. AI Processing → 3. AI Suggestions → 4. Human Review → 5. Final Decision*) followed by 3 principle cards.

4. **Knowledge Quiz (`quiz.html`, `quiz.js`):**
   - **Header Card (`#quizHeaderCard`):** Question counter (`1 / 15`) and animated progress bar (`#quizProgressBar`).
   - **Question Card (`#questionBox`):** Category tag badge, question text, 4 clickable `.option-item` rows (`A`–`D`), `.quiz-feedback-box` explanation banner, and Previous/Next buttons.
   - **Result Card (`#resultCard`):** Circular score display, tiered headline & subtext, action buttons (*Retake Quiz*, *Return to Dashboard*, *Revisit AI Explorer*), and full `#summaryTable` breakdown.

5. **Profile (`profile.html`):**
   - Header card with initial-letter gradient avatar, account eyebrow, name/email, and role pill (`Student` or `Administrator`).
   - Details card using semantic `<dl class="profile-detail-list">` for Full name, Email address, Account type, Sign-in method, and Member since, plus Dashboard/Logout buttons.

6. **Admin Command Center (`admin.html`):**
   - Header with `Administrator Mode` pill and navigation back to Student Portal or Logout.
   - 4-card KPI row (*Registered Students*, *Total Quizzes Taken*, *Average Quiz Score*, *Sectors Explored*).
   - **Registered Students Table (`#studentsTable`):** Live client-side search (`#studentSearchInput` by name or email), avatar initials, quiz counts, top scores, sector counts, and a POST form delete button with browser `confirm()` dialog.
   - **Bottom Analytics Grid:** *Industry Exploration Popularity* (6 progress bars) and *Recent Quiz Submissions* (latest 10 attempts with color-coded percentage badges).

### Responsive Breakpoints (`style.css`)
- `<= 900px`: Navbar wraps, `.nav-user` aligns right.
- `<= 700px`: Explorer search/category tools stack to 1 column.
- `<= 600px`: Profile header switches to a 2-column compact grid and action buttons become full-width.
- `<= 560px`: Theme toggle hides text label (icon-only) and breadcrumb padding tightens.
- `<= 540px`: Capability comparison grid compresses columns and stacks meter bars above labels.

---

## 9. Automated Testing (`backend/test_app.py`)

Tests use Python's `unittest` against Flask's `test_client()` with `DATABASE_PATH=':memory:'`, `DATABASE_URL=''`, and `GEMINI_API_KEY=''` so tests are completely isolated from local/hosted databases and external APIs.

Run tests from the project root:
```bash
python -m unittest backend/test_app.py
```

**Covered Scenarios (9 tests):**
1. `test_01_database_collections`: Verifies `ai_dailylife` DB connection and table list.
2. `test_02_signup_and_duplicate_prevention`: Verifies registration and duplicate email rejection.
3. `test_03_login_and_protected_routes`: Verifies unauthenticated redirects (`/dashboard`, `/profile`) and authenticated rendering of `/profile`, `/dashboard`, `/explorer`, and `/quiz`.
4. `test_04_api_mark_explored`: Tests `POST /api/mark-explored`.
5. `test_05_api_save_quiz_result`: Tests `POST /api/save-quiz-result` and DB persistence.
6. `test_06_api_ask_ai`: Tests `POST /api/ask-ai` educational fallback.
7. `test_07_admin_access_control`: Tests `/admin` redirect, non-admin rejection on `/admin/login`, and valid admin login.
8. `test_08_admin_delete_user`: Tests `POST /admin/delete-user/<id>` and DB removal.
9. `test_09_unverified_google_login_is_disabled`: Confirms `POST /auth/google` returns `404`.
