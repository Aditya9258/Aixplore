import os
from datetime import datetime, timezone
from pymongo import MongoClient, ASCENDING
from werkzeug.security import generate_password_hash
from config import Config

_client = None

def get_mongo_client():
    """
    Returns a singleton MongoClient instance connected to MongoDB.
    """
    global _client
    if _client is None:
        _client = MongoClient(Config.MONGO_URI, serverSelectionTimeoutMS=5000)
    return _client

def get_db():
    """
    Returns the application database instance in MongoDB.
    """
    client = get_mongo_client()
    return client[Config.MONGO_DB_NAME]

def init_db():
    """
    Initializes MongoDB collections, indexes, and default administrator:
    - users: unique index on email
    - explored_industries: unique compound index on (user_id, industry_name)
    - quiz_results: index on user_id
    - admin account: seeded if not already present
    """
    admin_email = os.environ.get('ADMIN_EMAIL', '').strip().lower()
    admin_password = os.environ.get('ADMIN_PASSWORD', '')
    mongo_uri = os.environ.get('MONGO_URI', '').strip()
    if not admin_email or not admin_password:
        raise RuntimeError('Set ADMIN_EMAIL and ADMIN_PASSWORD in the environment.')
    if not mongo_uri:
        raise RuntimeError('Set MONGO_URI to a reachable MongoDB connection string.')

    db = get_db()
    # Fail during startup with a useful log if Render has no reachable database.
    db.command('ping')

    # 1. users unique index on email
    db.users.create_index([('email', ASCENDING)], unique=True)

    # 2. explored_industries unique compound index
    db.explored_industries.create_index(
        [('user_id', ASCENDING), ('industry_name', ASCENDING)],
        unique=True
    )

    # 3. quiz_results index for user queries
    db.quiz_results.create_index([('user_id', ASCENDING)])

    # 4. Provision the admin from environment variables. Never seed a public
    # default password into a deployed database.
    admin_user = db.users.find_one({'email': admin_email})
    if not admin_user:
        # Migrate the old demo admin once when moving to a configured email.
        admin_user = db.users.find_one({'email': 'admin@dailylife.ai', 'is_admin': True})
    if admin_user:
        db.users.update_one(
            {'_id': admin_user['_id']},
            {'$set': {
                'name': 'System Administrator',
                'email': admin_email,
                'password': generate_password_hash(admin_password),
                'is_admin': True,
            }}
        )
    else:
        db.users.insert_one({
            'name': 'System Administrator',
            'email': admin_email,
            'password': generate_password_hash(admin_password),
            'is_admin': True,
            'created_at': datetime.now(timezone.utc)
        })
        print(f"Administrator account initialized: {admin_email}")

    print("MongoDB initialized and indexes verified successfully.")
