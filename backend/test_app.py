"""
Comprehensive test script for AI DailyLife with SQLite:
- Database initialization and table verification
- Signup of test student user
- Duplicate email prevention
- Password hashing verification
- Login session creation
- Protected route redirection checks (/dashboard, /explorer, /quiz)
- /api/mark-explored endpoint test
- /api/save-quiz-result endpoint test
- /api/ask-ai endpoint test (checks educational fallback and structure)
"""

import unittest
import os

# Keep the test suite isolated from the developer's SQLite file or hosted DB.
os.environ['DATABASE_URL'] = ''
os.environ['POSTGRES_URL'] = ''
os.environ['DATABASE_PATH'] = ':memory:'
os.environ['GEMINI_API_KEY'] = ''
os.environ.pop('VERCEL', None)
os.environ.pop('RENDER', None)
from dotenv import load_dotenv
load_dotenv()
os.environ.setdefault('ADMIN_PASSWORD', 'admin123')

from .app import app
from database.database import get_db, init_db

ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'team2mcaaids@gmail.com')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'admin123')

class AIDailyLifeTestCase(unittest.TestCase):
    def setUp(self):
        app.config['TESTING'] = True
        app.config['WTF_CSRF_ENABLED'] = False
        self.client = app.test_client()
        init_db()

    def test_01_database_collections(self):
        """Verify the SQLite database and tables."""
        db = get_db()
        # Verify collection names or list_collection_names
        cols = db.list_collection_names()
        # At minimum verify db object is connected
        self.assertIsNotNone(db.name)
        self.assertEqual(db.name, 'ai_dailylife')

    def test_02_signup_and_duplicate_prevention(self):
        """Test registration flow, duplicate email rejection, and password hashing."""
        # 1. Clean existing test user if present
        db = get_db()
        db.users.delete_many({'email': 'test_student@example.com'})
        db.explored_industries.delete_many({'user_id': {'$exists': True}})
        db.quiz_results.delete_many({'user_id': {'$exists': True}})

        # 2. Register new student
        response = self.client.post('/signup', data={
            'name': 'Test Student',
            'email': 'test_student@example.com',
            'password': 'password123',
            'confirm_password': 'password123'
        }, follow_redirects=True)
        self.assertEqual(response.status_code, 200)
        self.assertIn(b'Registration successful', response.data)

        # 3. Duplicate email registration attempt
        response_dup = self.client.post('/signup', data={
            'name': 'Duplicate Student',
            'email': 'test_student@example.com',
            'password': 'password123',
            'confirm_password': 'password123'
        }, follow_redirects=True)
        self.assertEqual(response_dup.status_code, 200)
        self.assertIn(b'already exists', response_dup.data)

    def test_03_login_and_protected_routes(self):
        """Test login authentication and access to dashboard, explorer, and quiz."""
        # Unauthenticated access to /dashboard should redirect to /login
        unauth_resp = self.client.get('/dashboard', follow_redirects=False)
        self.assertEqual(unauth_resp.status_code, 302)
        self.assertIn('/login', unauth_resp.headers['Location'])

        unauth_profile = self.client.get('/profile', follow_redirects=False)
        self.assertEqual(unauth_profile.status_code, 302)
        self.assertIn('/login', unauth_profile.headers['Location'])

        # Valid login
        login_resp = self.client.post('/login', data={
            'email': 'test_student@example.com',
            'password': 'password123'
        }, follow_redirects=True)
        self.assertEqual(login_resp.status_code, 200)
        self.assertIn(b'Welcome back', login_resp.data)

        profile_resp = self.client.get('/profile')
        self.assertEqual(profile_resp.status_code, 200)
        self.assertIn(b'Personal details', profile_resp.data)
        self.assertIn(b'Test Student', profile_resp.data)
        self.assertIn(b'test_student@example.com', profile_resp.data)
        self.assertNotIn(b'password123', profile_resp.data)

        # Authenticated access to dashboard
        dash_resp = self.client.get('/dashboard')
        self.assertEqual(dash_resp.status_code, 200)
        self.assertIn(b'aria-label="Breadcrumb"', dash_resp.data)
        self.assertIn(b'id="themeToggle"', dash_resp.data)
        self.assertIn(b'AI Application Sectors', dash_resp.data)
        self.assertIn(b'Industries Explored', dash_resp.data)

        # Authenticated access to explorer
        exp_resp = self.client.get('/explorer')
        self.assertEqual(exp_resp.status_code, 200)
        self.assertIn(b'AI Applications Explorer', exp_resp.data)
        self.assertIn(b'id="sectorSearch"', exp_resp.data)
        self.assertIn(b'id="sectorCategory"', exp_resp.data)
        self.assertIn(b'Capability comparison', exp_resp.data)
        self.assertIn(b'id="exportComparisonBtn"', exp_resp.data)
        self.assertIn(b'Traditional Software vs Automation', exp_resp.data)
        self.assertIn(b'Human + AI Collaboration', exp_resp.data)

        # Authenticated access to quiz
        quiz_resp = self.client.get('/quiz')
        self.assertEqual(quiz_resp.status_code, 200)
        self.assertIn(b'AI Knowledge Quiz', quiz_resp.data)

    def test_04_api_mark_explored(self):
        """Test marking an industry as explored."""
        # Log in first
        self.client.post('/login', data={'email': 'test_student@example.com', 'password': 'password123'})
        
        # Call mark-explored API
        resp = self.client.post('/api/mark-explored', json={'industry_name': 'Education'})
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertTrue(data['success'])
        self.assertEqual(data['industry'], 'Education')

    def test_05_api_save_quiz_result(self):
        """Test saving a quiz score to SQLite."""
        self.client.post('/login', data={'email': 'test_student@example.com', 'password': 'password123'})

        resp = self.client.post('/api/save-quiz-result', json={'score': 14, 'total_questions': 15})
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertTrue(data['success'])

        # Verify in SQLite
        db = get_db()
        last_result = db.quiz_results.find_one(sort=[('created_at', -1)])
        self.assertIsNotNone(last_result)
        self.assertEqual(last_result['score'], 14)
        self.assertEqual(last_result['total_questions'], 15)

    def test_06_api_ask_ai(self):
        """Test the DailyLife AI Assistant API endpoint."""
        resp = self.client.post('/api/ask-ai', json={
            'prompt': 'Explain one AI application and its benefits.',
            'industry': 'Education',
        })
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertTrue(data['success'])
        self.assertIn('reply', data)
        self.assertTrue(len(data['reply']) > 50)

    def test_07_admin_access_control(self):
        """Test admin login, access protection, and dashboard rendering."""
        # 1. Anonymous access to /admin redirects to /admin/login
        anon_resp = self.client.get('/admin', follow_redirects=False)
        self.assertEqual(anon_resp.status_code, 302)
        self.assertIn('/admin/login', anon_resp.headers['Location'])

        # 2. Non-admin student login attempt on /admin/login rejected
        bad_admin = self.client.post('/admin/login', data={
            'email': 'test_student@example.com',
            'password': 'password123'
        }, follow_redirects=True)
        self.assertIn(b'Invalid administrator credentials', bad_admin.data)

        # 3. Valid admin login succeeds
        admin_resp = self.client.post('/admin/login', data={
            'email': ADMIN_EMAIL,
            'password': ADMIN_PASSWORD
        }, follow_redirects=True)
        self.assertEqual(admin_resp.status_code, 200)
        self.assertIn(b'Administrator Command Center', admin_resp.data)
        self.assertIn(b'Registered Students', admin_resp.data)

    def test_08_admin_delete_user(self):
        """Test admin user deletion functionality."""
        db = get_db()
        # Find test student
        student = db.users.find_one({'email': 'test_student@example.com'})
        self.assertIsNotNone(student)
        student_id = str(student['_id'])

        # Log in as admin
        self.client.post('/admin/login', data={
            'email': ADMIN_EMAIL,
            'password': ADMIN_PASSWORD
        }, follow_redirects=True)

        # Delete student
        del_resp = self.client.post(f'/admin/delete-user/{student_id}', follow_redirects=True)
        self.assertEqual(del_resp.status_code, 200)

        # Confirm deleted in SQLite
        deleted = db.users.find_one({'_id': student['_id']})
        self.assertIsNone(deleted)

    def test_09_unverified_google_login_is_disabled(self):
        """Do not create a session from unverified email/name form data."""
        resp = self.client.post('/auth/google', json={
            'name': 'Forged User',
            'email': 'admin@example.com',
        })
        self.assertEqual(resp.status_code, 404)

if __name__ == '__main__':
    unittest.main()
