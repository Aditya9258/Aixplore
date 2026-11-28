"""SQLite persistence for users, quiz results, and explored industries."""

import os
import sqlite3
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace

from werkzeug.security import generate_password_hash
from config import Config


_db = None


def _db_value(value):
    if isinstance(value, bool):
        return int(value)
    if isinstance(value, datetime):
        return value.isoformat(sep=' ', timespec='seconds')
    return value


class SQLiteCursor:
    def __init__(self, rows):
        self.rows = rows

    def sort(self, key, direction=-1):
        if isinstance(key, list):
            for field, order in reversed(key):
                self.sort(field, order)
            return self
        self.rows.sort(key=lambda row: (row.get(key) is None, row.get(key)), reverse=direction < 0)
        return self

    def limit(self, count):
        self.rows = self.rows[:count]
        return self

    def __iter__(self):
        return iter(self.rows)

    def __len__(self):
        return len(self.rows)


class SQLiteCollection:
    _columns = {
        'users': {'_id': 'id', 'id': 'id', 'name': 'name', 'email': 'email', 'password': 'password',
                  'created_at': 'created_at', 'is_admin': 'is_admin', 'auth_provider': 'auth_provider', 'avatar': 'avatar'},
        'quiz_results': {'_id': 'id', 'id': 'id', 'user_id': 'user_id', 'score': 'score',
                         'total_questions': 'total_questions', 'created_at': 'created_at'},
        'explored_industries': {'_id': 'id', 'id': 'id', 'user_id': 'user_id',
                                'industry_name': 'industry_name', 'explored_at': 'explored_at'},
    }

    def __init__(self, connection, table):
        self.connection = connection
        self.table = table
        self.columns = self._columns[table]

    def create_index(self, *_args, **_kwargs):
        # The schema initializer creates the required SQLite indexes.
        return None

    def _where(self, query=None):
        clauses, values = [], []
        for field, value in (query or {}).items():
            column = self.columns.get(field)
            if not column:
                continue
            if isinstance(value, dict) and '$exists' in value:
                clauses.append(f"{column} IS {'NOT ' if value['$exists'] else ''}NULL")
            elif isinstance(value, dict) and '$ne' in value:
                clauses.append(f"COALESCE({column}, 0) != ?")
                values.append(_db_value(value['$ne']))
            else:
                if column in ('id', 'user_id') and isinstance(value, str) and value.isdigit():
                    value = int(value)
                if value is None:
                    clauses.append(f"{column} IS NULL")
                else:
                    clauses.append(f"{column} = ?")
                    values.append(_db_value(value))
        return (' WHERE ' + ' AND '.join(clauses) if clauses else ''), values

    def _row(self, row):
        if row is None:
            return None
        result = dict(row)
        result['_id'] = result.get('id')
        if self.table == 'users':
            result['is_admin'] = bool(result.get('is_admin', 0))
        return result

    def find(self, query=None, projection=None):
        where, values = self._where(query)
        rows = self.connection.execute(f'SELECT * FROM {self.table}{where}', values).fetchall()
        return SQLiteCursor([self._row(row) for row in rows])

    def find_one(self, query=None, projection=None, sort=None):
        rows = self.find(query)
        if sort:
            rows.sort(sort)
        return rows.rows[0] if rows.rows else None

    def insert_one(self, document):
        allowed = set(self.columns.values()) - {'id'}
        values = {self.columns.get(key, key): _db_value(value)
                  for key, value in document.items()
                  if self.columns.get(key, key) in allowed}
        fields = list(values)
        placeholders = ', '.join('?' for _ in fields)
        cursor = self.connection.execute(
            f"INSERT INTO {self.table} ({', '.join(fields)}) VALUES ({placeholders})",
            [values[field] for field in fields]
        )
        return SimpleNamespace(inserted_id=cursor.lastrowid)

    def update_one(self, query, update, upsert=False):
        where, query_values = self._where(query)
        current = self.connection.execute(f'SELECT id FROM {self.table}{where} LIMIT 1', query_values).fetchone()
        values = {}
        if current:
            values.update(update.get('$set', {}))
        elif upsert:
            values.update({k: v for k, v in query.items() if not isinstance(v, dict)})
            values.update(update.get('$setOnInsert', {}))
            values.update(update.get('$set', {}))
            result = self.insert_one(values)
            return SimpleNamespace(matched_count=0, modified_count=0, upserted_id=result.inserted_id)
        else:
            return SimpleNamespace(matched_count=0, modified_count=0, upserted_id=None)

        allowed = set(self.columns.values()) - {'id'}
        values = {self.columns.get(k, k): _db_value(v) for k, v in values.items()
                  if self.columns.get(k, k) in allowed}
        assignments = ', '.join(f'{column} = ?' for column in values)
        self.connection.execute(
            f"UPDATE {self.table} SET {assignments} WHERE id = ?",
            [*values.values(), current['id']]
        )
        return SimpleNamespace(matched_count=1, modified_count=1, upserted_id=None)

    def delete_one(self, query):
        where, values = self._where(query)
        row = self.connection.execute(f'SELECT id FROM {self.table}{where} LIMIT 1', values).fetchone()
        if row is None:
            return SimpleNamespace(deleted_count=0)
        cursor = self.connection.execute(f'DELETE FROM {self.table} WHERE id = ?', (row['id'],))
        return SimpleNamespace(deleted_count=cursor.rowcount)

    def delete_many(self, query):
        where, values = self._where(query)
        cursor = self.connection.execute(f'DELETE FROM {self.table}{where}', values)
        return SimpleNamespace(deleted_count=cursor.rowcount)

    def count_documents(self, query=None):
        where, values = self._where(query)
        return self.connection.execute(f'SELECT COUNT(*) AS count FROM {self.table}{where}', values).fetchone()['count']


class SQLiteDatabase:
    name = 'ai_dailylife'

    def __init__(self, path):
        if path != ':memory:':
            path = str(Path(path).expanduser().resolve())
            Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.connection = sqlite3.connect(path, check_same_thread=False, isolation_level=None)
        self.connection.row_factory = sqlite3.Row
        self.connection.execute('PRAGMA foreign_keys = ON')
        self.users = SQLiteCollection(self.connection, 'users')
        self.quiz_results = SQLiteCollection(self.connection, 'quiz_results')
        self.explored_industries = SQLiteCollection(self.connection, 'explored_industries')

    def command(self, _name):
        self.connection.execute('SELECT 1').fetchone()
        return {'ok': 1}

    def list_collection_names(self):
        return ['users', 'quiz_results', 'explored_industries']


def get_db():
    global _db
    if _db is None:
        _db = SQLiteDatabase(Config.DATABASE_PATH)
    return _db


def init_db():
    db = get_db()
    db.connection.executescript('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS quiz_results (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            score INTEGER NOT NULL,
            total_questions INTEGER NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS explored_industries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            industry_name TEXT NOT NULL,
            explored_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE(user_id, industry_name)
        );
    ''')

    user_columns = {row['name'] for row in db.connection.execute('PRAGMA table_info(users)')}
    for column, declaration in (
        ('is_admin', 'INTEGER NOT NULL DEFAULT 0'),
        ('auth_provider', 'TEXT'),
        ('avatar', 'TEXT'),
    ):
        if column not in user_columns:
            db.connection.execute(f'ALTER TABLE users ADD COLUMN {column} {declaration}')

    db.connection.execute('CREATE INDEX IF NOT EXISTS idx_quiz_results_user_created ON quiz_results(user_id, created_at)')
    db.connection.execute('CREATE INDEX IF NOT EXISTS idx_explored_industries_user ON explored_industries(user_id)')

    admin_email = os.environ.get('ADMIN_EMAIL', 'team2mcaaids@gmail.com').strip().lower()
    admin_password = os.environ.get('ADMIN_PASSWORD', '')
    if not admin_password:
        print('ADMIN_PASSWORD is not set; administrator account was not provisioned.')
        return

    row = db.connection.execute('SELECT id FROM users WHERE lower(email) = ?', (admin_email,)).fetchone()
    if row is None:
        row = db.connection.execute(
            "SELECT id FROM users WHERE lower(email) = 'admin@dailylife.ai' AND is_admin = 1"
        ).fetchone()
    if row:
        db.connection.execute(
            'UPDATE users SET name = ?, email = ?, password = ?, is_admin = 1 WHERE id = ?',
            ('System Administrator', admin_email, generate_password_hash(admin_password), row['id'])
        )
    else:
        db.users.insert_one({
            'name': 'System Administrator',
            'email': admin_email,
            'password': generate_password_hash(admin_password),
            'is_admin': True,
            'created_at': datetime.now(),
        })

    print('SQLite initialized and administrator account verified.')


if __name__ == '__main__':
    init_db()
