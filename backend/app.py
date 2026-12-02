import os
import re
from datetime import datetime, timezone
from functools import wraps
from flask import (
    Flask, render_template, request, redirect,
    url_for, session, flash, jsonify
)
from werkzeug.security import generate_password_hash, check_password_hash
from .config import Config
from database.database import get_db, init_db

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
app = Flask(
    __name__,
    template_folder=os.path.join(PROJECT_ROOT, 'frontend', 'templates'),
    static_folder=os.path.join(PROJECT_ROOT, 'frontend', 'public'),
    static_url_path='',
)
app.config.from_object(Config)

# Ensure database tables exist at startup
init_db()


@app.route('/healthz')
def health_check():
    """Report healthy only when the configured database is accessible."""
    get_db().command('ping')
    return {'status': 'ok'}, 200

# Optional Google Gen AI SDK import
genai_client = None
try:
    from google import genai
    if Config.GEMINI_API_KEY:
        genai_client = genai.Client(api_key=Config.GEMINI_API_KEY)
except Exception as e:
    app.logger.warning("GenAI setup unavailable: %s", e)


# ==========================================
# Authentication Helpers & Decorators
# ==========================================

def login_required(f):
    """
    Decorator to protect routes requiring authentication.
    Redirects unauthenticated users to /login with a flash message.
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            flash('Please log in to access this page.', 'warning')
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return decorated_function


def admin_required(f):
    """
    Decorator to protect routes requiring Administrator privileges.
    Redirects unauthenticated or non-admin users to /admin/login.
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session or not session.get('is_admin'):
            flash('Administrator privileges required. Please log in as an administrator.', 'warning')
            return redirect(url_for('admin_login'))
        return f(*args, **kwargs)
    return decorated_function


# ==========================================
# Context Processor for Global Template Data
# ==========================================

@app.context_processor
def inject_user():
    """Makes current user info and current year available to all templates."""
    user = None
    if 'user_id' in session:
        user = {
            'id': session.get('user_id'),
            'name': session.get('user_name'),
            'email': session.get('user_email'),
            'is_admin': session.get('is_admin', False)
        }
    return dict(current_user=user, current_year=datetime.now().year)


# ==========================================
# Authentication Routes
# ==========================================

@app.route('/')
def index():
    """Public landing page for guests; redirects signed-in users to dashboard."""
    if 'user_id' in session:
        return redirect(url_for('dashboard'))
    return render_template('home.html')


@app.route('/login', methods=['GET', 'POST'])
def login():
    """
    User login route.
    Validates email/password credentials against the configured database.
    """
    if 'user_id' in session:
        return redirect(url_for('dashboard'))

    if request.method == 'POST':
        email = request.form.get('email', '').strip().lower()
        password = request.form.get('password', '')
        remember = True if request.form.get('remember') else False

        # Form validation
        if not email or not password:
            flash('Please provide both email and password.', 'danger')
            return render_template('login.html', email=email)

        db = get_db()
        user = db.users.find_one({'email': email})

        if user and check_password_hash(user['password'], password):
            # Password matches, create session
            session.clear()
            session['user_id'] = str(user['_id'])
            session['user_name'] = user['name']
            session['user_email'] = user['email']
            session['is_admin'] = user.get('is_admin', False)
            
            # If remember me is checked, session can persist longer
            if remember:
                session.permanent = True
            
            flash(f"Welcome back, {user['name']}!", 'success')
            if user.get('is_admin'):
                return redirect(url_for('admin_dashboard'))
            return redirect(url_for('dashboard'))
        else:
            flash('Invalid email or password. Please try again.', 'danger')
            return render_template('login.html', email=email)

    return render_template('login.html')


@app.route('/signup', methods=['GET', 'POST'])
def signup():
    """
    User signup route.
    Validates input, checks duplicate email, hashes password, and saves the account.
    """
    if 'user_id' in session:
        return redirect(url_for('dashboard'))

    if request.method == 'POST':
        name = request.form.get('name', '').strip()
        email = request.form.get('email', '').strip().lower()
        password = request.form.get('password', '')
        confirm_password = request.form.get('confirm_password', '')

        # Basic validations
        if not name or not email or not password or not confirm_password:
            flash('All fields are required.', 'danger')
            return render_template('signup.html', name=name, email=email)

        # Email format validation
        email_regex = r'^[\w\.-]+@[\w\.-]+\.\w+$'
        if not re.match(email_regex, email):
            flash('Please enter a valid email address.', 'danger')
            return render_template('signup.html', name=name, email=email)

        if len(password) < 6:
            flash('Password must be at least 6 characters long.', 'danger')
            return render_template('signup.html', name=name, email=email)

        if password != confirm_password:
            flash('Passwords do not match.', 'danger')
            return render_template('signup.html', name=name, email=email)

        db = get_db()
        existing_user = db.users.find_one({'email': email})

        if existing_user:
            flash('An account with this email already exists. Please log in.', 'warning')
            return redirect(url_for('login'))

        # Hash password securely using Werkzeug
        hashed_password = generate_password_hash(password)

        db.users.insert_one({
            'name': name,
            'email': email,
            'password': hashed_password,
            'created_at': datetime.now(timezone.utc)
        })

        flash('Registration successful! You can now log in with your credentials.', 'success')
        return redirect(url_for('login'))

    return render_template('signup.html')


@app.route('/logout')
def logout():
    """Logs out the user and clears the session."""
    session.clear()
    flash('You have been logged out successfully.', 'info')
    return redirect(url_for('login'))


# ==========================================
# Main Application Pages (Protected)
# ==========================================

@app.route('/profile')
@login_required
def profile():
    """Show the signed-in user's own account details."""
    email = (session.get('user_email') or '').strip().lower()
    user = get_db().users.find_one({'email': email}) if email else None
    if not user:
        session.clear()
        flash('Your account could not be found. Please log in again.', 'warning')
        return redirect(url_for('login'))

    created_at = user.get('created_at')
    if isinstance(created_at, datetime):
        joined_date = created_at.strftime('%B %d, %Y')
    elif created_at:
        try:
            joined_date = datetime.fromisoformat(str(created_at).replace('Z', '+00:00')).strftime('%B %d, %Y')
        except ValueError:
            joined_date = str(created_at)
    else:
        joined_date = 'Not available'

    return render_template(
        'profile.html',
        profile_user={
            'name': user.get('name') or session.get('user_name') or 'User',
            'email': user.get('email') or email,
            'role': 'Administrator' if user.get('is_admin') else 'Student',
            'auth_method': user.get('auth_provider') or 'Email and password',
            'joined_date': joined_date,
        },
    )


@app.route('/dashboard')
@login_required
def dashboard():
    """
    User Dashboard.
    Displays learning statistics, explored industries count, quiz progress, and quick links.
    """
    user_id = session.get('user_id')
    db = get_db()

    # 1. Total explored industries count
    explored_docs = list(db.explored_industries.find({'user_id': str(user_id)}))
    explored_industries = [doc['industry_name'] for doc in explored_docs]
    total_explored = len(explored_industries)

    # 2. Quiz statistics (last score, total attempts, highest score)
    quiz_results = list(
        db.quiz_results.find({'user_id': str(user_id)}).sort('created_at', -1)
    )

    total_quiz_attempts = len(quiz_results)
    latest_quiz = quiz_results[0] if quiz_results else None
    highest_score = max([r['score'] for r in quiz_results]) if quiz_results else 0
    total_questions = quiz_results[0]['total_questions'] if quiz_results else 15

    # 6 Target Industries
    industries = [
        {
            'id': 'education',
            'name': 'Education',
            'icon': 'graduation-cap',
            'description': 'AI-driven personalized learning, smart tutoring, predictive grading, and automated student feedback systems.',
            'explored': 'Education' in explored_industries
        },
        {
            'id': 'healthcare',
            'name': 'Healthcare',
            'icon': 'hospital',
            'description': 'AI medical imaging, precision diagnostics, drug formulation, and real-time patient monitoring analytics.',
            'explored': 'Healthcare' in explored_industries
        },
        {
            'id': 'banking',
            'name': 'Banking',
            'icon': 'university',
            'description': 'Real-time financial fraud detection, credit risk scoring, algorithmic underwriting, and 24/7 AI banking advisors.',
            'explored': 'Banking' in explored_industries
        },
        {
            'id': 'transportation',
            'name': 'Transportation',
            'icon': 'car',
            'description': 'Autonomous driving fleets, predictive traffic lights, intelligent route dispatching, and predictive maintenance.',
            'explored': 'Transportation' in explored_industries
        },
        {
            'id': 'entertainment',
            'name': 'Entertainment',
            'icon': 'film',
            'description': 'Personalized media recommendation algorithms, generative media, procedural game NPC logic, and audio mastering.',
            'explored': 'Entertainment' in explored_industries
        },
        {
            'id': 'software',
            'name': 'Software Development',
            'icon': 'code',
            'description': 'Intelligent code generation, automated test suite synthesis, security vulnerability scanning, and semantic documentation.',
            'explored': 'Software Development' in explored_industries
        }
    ]

    return render_template(
        'dashboard.html',
        industries=industries,
        total_explored=total_explored,
        total_quiz_attempts=total_quiz_attempts,
        latest_quiz=latest_quiz,
        highest_score=highest_score,
        total_questions=total_questions,
        explored_industries=explored_industries
    )


@app.route('/explorer')
@login_required
def explorer():
    """
    AI Applications Explorer Page.
    Houses the six deep-dive industry modules, the Traditional vs Automation vs AI comparison,
    and Human-AI collaboration workflows.
    """
    user_id = session.get('user_id')
    db = get_db()
    explored_docs = list(db.explored_industries.find({'user_id': str(user_id)}))
    explored_set = set(doc['industry_name'] for doc in explored_docs)
    return render_template('explorer.html', explored_set=explored_set)


@app.route('/quiz')
@login_required
def quiz():
    """
    Interactive Knowledge Quiz Page.
    Offers 15+ multiple-choice questions across all 6 industries with instant evaluation.
    """
    return render_template('quiz.html')


# ==========================================
# API Endpoints
# ==========================================

@app.route('/api/mark-explored', methods=['POST'])
@login_required
def mark_explored():
    """
    Marks an industry as explored by the current user.
    """
    data = request.get_json() or {}
    industry_name = data.get('industry_name', '').strip()

    valid_industries = [
        'Education', 'Healthcare', 'Banking',
        'Transportation', 'Entertainment', 'Software Development'
    ]

    if industry_name not in valid_industries:
        return jsonify({'success': False, 'message': 'Invalid industry name'}), 400

    user_id = session.get('user_id')
    db = get_db()
    try:
        db.explored_industries.update_one(
            {'user_id': str(user_id), 'industry_name': industry_name},
            {'$setOnInsert': {
                'user_id': str(user_id),
                'industry_name': industry_name,
                'explored_at': datetime.now(timezone.utc)
            }},
            upsert=True
        )
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

    # Get updated total
    total = db.explored_industries.count_documents({'user_id': str(user_id)})

    return jsonify({'success': True, 'total_explored': total, 'industry': industry_name})


@app.route('/api/save-quiz-result', methods=['POST'])
@login_required
def save_quiz_result():
    """
    Saves the user's quiz score to the configured database.
    """
    data = request.get_json() or {}
    score = data.get('score')
    total_questions = data.get('total_questions', 15)

    if (
        not isinstance(score, int) or isinstance(score, bool) or score < 0
        or not isinstance(total_questions, int) or isinstance(total_questions, bool)
        or total_questions <= 0 or score > total_questions
    ):
        return jsonify({'success': False, 'message': 'Invalid score'}), 400

    user_id = session.get('user_id')
    db = get_db()
    db.quiz_results.insert_one({
        'user_id': str(user_id),
        'score': score,
        'total_questions': total_questions,
        'created_at': datetime.now(timezone.utc)
    })

    return jsonify({'success': True, 'message': 'Quiz score saved successfully'})


@app.route('/auth/google', methods=['POST'])
def google_auth_disabled():
    """Keep the retired Google login endpoint explicitly disabled."""
    return jsonify({'success': False, 'message': 'Google sign-in is not configured.'}), 404


@app.route('/api/ask-ai', methods=['POST'])
def ask_ai():
    """
    AI Assistant API endpoint using Google Gemini.
    Features:
    - Reads prompt from client
    - Configured with friendly system instructions for MCA students
    - Graceful error handling and rate-limit fallbacks
    - Does not leak private secrets
    """
    data = request.get_json() or {}
    prompt = data.get('prompt', '').strip()

    if not prompt:
        return jsonify({'success': False, 'error': 'Please provide a question or topic.'}), 400
    if len(prompt) > 2000:
        return jsonify({'success': False, 'error': 'Please keep your question under 2,000 characters.'}), 400

    # Check for API Key
    api_key = Config.GEMINI_API_KEY
    model_name = Config.GEMINI_MODEL or 'gemini-3.8-flash'

    system_instruction = (
        "You are 'DailyLife AI Assistant', an engaging, pedagogical AI educator "
        "designed for MCA (Master of Computer Applications) students. "
        "Your mission is to explain how Artificial Intelligence transforms everyday life and major industries: "
        "Education, Healthcare, Banking, Transportation, Entertainment, and Software Development. "
        "Always be concise, encouraging, and clear. Break down complex algorithms into simple intuitive analogies. "
        "When explaining concepts, clarify the difference between Traditional Software (rule-based), "
        "Automation (scripted repetitive workflows), and AI (data-driven learning & patterns). "
        "Emphasize Human-AI Collaboration and responsible AI ethics. "
        "Format your answer with clean Markdown, bullet points, and bold terms for easy reading."
    )
    # If API key is not configured, provide a rich educational fallback response
    if not api_key or api_key == 'your_gemini_api_key_here':
        fallback_reply = (
            "**[DailyLife AI Educational Response]**\n\n"
            "*(Notice: GEMINI_API_KEY is not configured in `.env`. Displaying built-in interactive response.)*\n\n"
            f"**Regarding your question:** *\"{prompt}\"*\n\n"
            "Here is how modern AI systems address this:\n\n"
            "- **Traditional Software:** Follows static `if/else` conditions written strictly by software engineers. If an unseen situation occurs, it cannot adapt.\n"
            "- **Automation:** Executes scheduled or triggered sequences (e.g., cron jobs, robotic process automation) to save repetitive human labor.\n"
            "- **Artificial Intelligence:** Learns underlying features and weights from vast datasets. It detects nuances, predicts outcomes, and generates solutions.\n\n"
            "**Human + AI Synergy:** The AI provides rapid pattern synthesis, while human professionals provide ethical oversight, contextual judgment, and final validation.\n\n"
            "💡 *Tip: Configure your free Gemini API key in `.env` to unlock live dynamic generation!*"
        )
        return jsonify({
            'success': True,
            'reply': fallback_reply,
            'model': 'Built-in Educational Engine (Configure GEMINI_API_KEY for live Gemini)'
        })

    # Call Gemini API via Google GenAI SDK
    try:
        from google import genai
        client = genai.Client(api_key=api_key)
        
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config={
                'system_instruction': system_instruction,
                'temperature': 0.7,
            }
        )
        
        reply_text = response.text if response and response.text else "No response generated by the model."
        return jsonify({
            'success': True,
            'reply': reply_text,
            'model': model_name
        })

    except Exception:
        app.logger.exception('Gemini API request failed')
        
        # Provide a graceful explanation rather than a broken page
        friendly_error = (
            "⚠️ **DailyLife AI Assistant Notice**\n\n"
            "We encountered an issue communicating with the Gemini API service. "
            "The AI assistant is temporarily unavailable.\n\n"
            "**Common solutions:**\n"
            "1. Verify that your `GEMINI_API_KEY` in the `.env` file is valid.\n"
            "2. Ensure you have an active internet connection.\n"
            "3. Check your quota or model permissions in Google AI Studio."
        )
        return jsonify({
            'success': False,
            'error': friendly_error
        }), 503


# ==========================================
# Administrator Portal Routes
# ==========================================

@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    """Dedicated login route for administrators."""
    if session.get('is_admin'):
        return redirect(url_for('admin_dashboard'))

    if request.method == 'POST':
        email = request.form.get('email', '').strip().lower()
        password = request.form.get('password', '')

        if not email or not password:
            flash('Please enter administrator email and password.', 'danger')
            return render_template('admin_login.html', email=email)

        db = get_db()
        user = db.users.find_one({'email': email})

        if user and user.get('is_admin') and check_password_hash(user['password'], password):
            session.clear()
            session['user_id'] = str(user['_id'])
            session['user_name'] = user['name']
            session['user_email'] = user['email']
            session['is_admin'] = True
            flash(f"Logged in as Administrator: {user['name']}", 'success')
            return redirect(url_for('admin_dashboard'))
        else:
            flash('Invalid administrator credentials.', 'danger')
            return render_template('admin_login.html', email=email)

    return render_template('admin_login.html')


@app.route('/admin')
@admin_required
def admin_dashboard():
    """
    Administrator Dashboard.
    Provides system-wide metrics, registered student list, quiz analytics,
    and sector exploration popularity.
    """
    db = get_db()

    # 1. Registered students (excluding admins)
    students = list(db.users.find({'is_admin': {'$ne': True}}).sort('created_at', -1))

    # Pre-fetch stats for each student
    student_records = []
    for s in students:
        s_id = str(s['_id'])
        s_quizzes = list(db.quiz_results.find({'user_id': s_id}).sort('created_at', -1))
        s_explored = list(db.explored_industries.find({'user_id': s_id}))

        highest_score = max([q['score'] for q in s_quizzes]) if s_quizzes else None
        latest_quiz = s_quizzes[0] if s_quizzes else None

        student_records.append({
            'id': s_id,
            'name': s.get('name', 'Unknown'),
            'email': s.get('email', ''),
            'created_at': s.get('created_at'),
            'quiz_count': len(s_quizzes),
            'highest_score': highest_score,
            'latest_score': latest_quiz['score'] if latest_quiz else None,
            'total_questions': latest_quiz['total_questions'] if latest_quiz else 15,
            'explored_count': len(s_explored),
            'explored_list': [e['industry_name'] for e in s_explored]
        })

    # 2. Overall Platform Statistics
    total_students = len(student_records)
    total_quizzes = db.quiz_results.count_documents({})
    total_explorations = db.explored_industries.count_documents({})

    all_quizzes = list(db.quiz_results.find({}, {'score': 1, 'total_questions': 1}))
    if all_quizzes:
        avg_score = round(sum(q.get('score', 0) for q in all_quizzes) / len(all_quizzes), 1)
    else:
        avg_score = 0.0

    # 3. Industry Exploration Breakdown (for all 6 sectors)
    sectors = ['Education', 'Healthcare', 'Banking', 'Transportation', 'Entertainment', 'Software Development']
    sector_stats = []
    for sec in sectors:
        cnt = db.explored_industries.count_documents({'industry_name': sec})
        pct = round((cnt / total_students * 100), 1) if total_students > 0 else 0
        sector_stats.append({
            'name': sec,
            'count': cnt,
            'percentage': min(pct, 100)
        })

    # 4. Recent 10 Quiz Attempts
    recent_quiz_docs = list(db.quiz_results.find().sort('created_at', -1).limit(10))
    recent_quizzes = []
    for rq in recent_quiz_docs:
        try:
            quiz_user_id = int(rq.get('user_id'))
        except (TypeError, ValueError):
            quiz_user_id = None
        u = db.users.find_one({'_id': quiz_user_id}) if quiz_user_id is not None else None
        quiz_total = rq.get('total_questions') or 15
        quiz_score = rq.get('score') or 0
        recent_quizzes.append({
            'user_name': u['name'] if u else 'Student',
            'user_email': u['email'] if u else 'N/A',
            'score': quiz_score,
            'total_questions': quiz_total,
            'percentage': round((quiz_score / quiz_total) * 100, 1),
            'created_at': rq.get('created_at')
        })

    return render_template(
        'admin.html',
        students=student_records,
        total_students=total_students,
        total_quizzes=total_quizzes,
        total_explorations=total_explorations,
        avg_score=avg_score,
        sector_stats=sector_stats,
        recent_quizzes=recent_quizzes
    )


@app.route('/admin/delete-user/<user_id>', methods=['POST'])
@admin_required
def admin_delete_user(user_id):
    """Deletes a student account and cascades to quiz results and exploration records."""
    db = get_db()
    try:
        target_id = int(user_id)
    except (TypeError, ValueError):
        target_id = None

    if target_id is not None:
        target = db.users.find_one({'_id': target_id})
        if not target:
            flash('Student account was not found.', 'warning')
            return redirect(url_for('admin_dashboard'))
        if target and target.get('is_admin'):
            flash('Cannot delete an administrator account.', 'danger')
            return redirect(url_for('admin_dashboard'))

        # Delete user
        db.users.delete_one({'_id': target_id})
        # Cascade delete quiz results and explored industries
        db.quiz_results.delete_many({'user_id': user_id})
        db.explored_industries.delete_many({'user_id': user_id})

        flash(f"Student account '{target.get('name', 'User')}' and associated records have been removed.", 'success')
    else:
        flash('Invalid user ID provided.', 'danger')

    return redirect(url_for('admin_dashboard'))


# ==========================================
# Run application
# ==========================================

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
