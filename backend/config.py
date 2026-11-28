import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env file if it exists
load_dotenv()

class Config:
    """Application configuration class."""
    # Flask Secret Key for session signing
    SECRET_KEY = os.environ.get('SECRET_KEY', 'ai-dailylife-dev-secret-key-2026')
    IS_VERCEL = bool(os.environ.get('VERCEL'))
    IS_RENDER = bool(os.environ.get('RENDER'))
    if (IS_VERCEL or IS_RENDER) and not os.environ.get('SECRET_KEY'):
        raise RuntimeError('Set SECRET_KEY in your hosting provider environment variables.')
    
    # Hosted services need a persistent PostgreSQL database; local development uses SQLite.
    DATABASE_URL = (
        os.environ.get('DATABASE_URL', '').strip()
        or os.environ.get('POSTGRES_URL', '').strip()
    )

    # SQLite remains the zero-setup local development database.
    DATABASE_PATH = os.environ.get(
        'DATABASE_PATH',
        str(Path(__file__).resolve().parent.parent / 'ai_dailylife.db')
    ).strip()
    
    # Google Gemini API Settings
    GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '').strip()
    GEMINI_MODEL = os.environ.get('GEMINI_MODEL', 'gemini-3.8-flash').strip()
    
    # Session Cookie Security
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = 'Lax'
    SESSION_COOKIE_SECURE = IS_VERCEL or IS_RENDER
