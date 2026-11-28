import os
from dotenv import load_dotenv

# Load environment variables from .env file if it exists
load_dotenv()

class Config:
    """Application configuration class."""
    # Flask Secret Key for session signing
    SECRET_KEY = os.environ.get('SECRET_KEY', 'ai-dailylife-dev-secret-key-2026')
    
    # MongoDB Database settings
    MONGO_URI = os.environ.get('MONGO_URI', 'mongodb://127.0.0.1:27017/').strip()
    MONGO_DB_NAME = os.environ.get('MONGO_DB_NAME', 'ai_dailylife').strip()
    
    # Google Gemini API Settings
    GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '').strip()
    GEMINI_MODEL = os.environ.get('GEMINI_MODEL', 'gemini-2.5-flash').strip()
    
    # Session Cookie Security
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = 'Lax'
    SESSION_COOKIE_SECURE = bool(os.environ.get('RENDER'))
