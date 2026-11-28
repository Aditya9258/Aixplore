import os
from dotenv import load_dotenv

# Load environment variables from .env file if it exists
load_dotenv()

class Config:
    """Application configuration class."""
    # Flask Secret Key for session signing
    SECRET_KEY = os.environ.get('SECRET_KEY', 'ai-dailylife-dev-secret-key-2026')
    
    # SQLite database file. The project's existing ai_dailylife.db is used by default.
    DATABASE_PATH = os.environ.get(
        'DATABASE_PATH',
        os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ai_dailylife.db')
    ).strip()
    
    # Google Gemini API Settings
    GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '').strip()
    GEMINI_MODEL = os.environ.get('GEMINI_MODEL', 'gemini-2.5-flash').strip()
    
    # Session Cookie Security
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = 'Lax'
    SESSION_COOKIE_SECURE = bool(os.environ.get('RENDER'))
