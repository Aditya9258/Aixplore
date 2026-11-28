"""Database access for local SQLite and hosted PostgreSQL deployments."""

import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace

from werkzeug.security import generate_password_hash
from backend.config import Config


_db = None


def _db_value(value, backend):
    if backend == 'sqlite' and isinstance(value, bool):
        return int(value)
    if backend == 'sqlite' and isinstance(value, datetime):
        return value.isoformat(sep=' ', timespec='seconds')
    return value


class QueryResult:
    def __init__(self, rows=None, rowcount=0, lastrowid=None):
        self.rows = rows or []
        self.rowcount = rowcount
        self.lastrowid = lastrowid


class SQLCursor:
    def __init__(self, rows):
        self.rows = rows

    def sort(self, key, direction=-1):
        if isinstance(key, list):
            for field, order in reversed(key):
                self.sort(field, order)
            return self
        self.rows.sort(
            key=lambda row: (row.get(key) is None, row.get(key)),
            reverse=direction < 0,
        )
        return self

    def limit(self, count):
        self.rows = self.rows[:count]
        return self

    def __iter__(self):
        return iter(self.rows)

    def __len__(self):
        return len(self.rows)


class SQLCollection:
    _columns = {
        'users': {
            '_id': 'id', 'id': 'id', 'name': 'name', 'email': 'email',
            'password': 'password', 'created_at': 'created_at', 'is_admin': 'is_admin',
            'auth_provider': 'auth_provider', 'avatar': 'avatar',
        },
        'quiz_results': {
            '_id': 'id', 'id': 'id', 'user_id': 'user_id', 'score': 'score',
            'total_questions': 'total_questions', 'created_at': 'created_at',
        },
        'explored_industries': {
            '_id': 'id', 'id': 'id', 'user_id': 'user_id',
            'industry_name': 'industry_name', 'explored_at': 'explored_at',
        },
    }

    def __init__(self, database, table):
        self.database = database
        self.table = table
        self.columns = self._columns[table]

    def create_index(self, *_args, **_kwargs):
        # Indexes are created by init_db for each backend.
        return None

    def upsert_admin(self, email, password_hash):
        self.database.execute(
            '''INSERT INTO users (name, email, password, is_admin, created_at)
               VALUES (?, ?, ?, ?, ?)
               ON CONFLICT(email) DO UPDATE SET
                   name = excluded.name,
                   password = excluded.password,
                   is_admin = excluded.is_admin''',
            [
                'System Administrator',
                email,
                password_hash,
                _db_value(True, self.database.backend),
                _db_value(datetime.now(timezone.utc), self.database.backend),
            ],
        )

    def _where(self, query=None):
        clauses, values = [], []
        for field, value in (query or {}).items():
            column = self.columns.get(field)
            if not column:
                continue
            if isinstance(value, dict) and '$exists' in value:
                clauses.append(f"{column} IS {'NOT ' if value['$exists'] else ''}NULL")
            elif isinstance(value, dict) and '$ne' in value:
                clauses.append(f'{column} != ?')
                values.append(_db_value(value['$ne'], self.database.backend))
            else:
                if column in ('id', 'user_id') and isinstance(value, str) and value.isdigit():
                    value = int(value)
                if value is None:
                    clauses.append(f'{column} IS NULL')
                else:
                    clauses.append(f'{column} = ?')
                    values.append(_db_value(value, self.database.backend))
        return (' WHERE ' + ' AND '.join(clauses) if clauses else ''), values

    def _row(self, row):
        if row is None:
            return None
        result = dict(row)
        result['_id'] = result.get('id')
        if self.table == 'users':
            result['is_admin'] = bool(result.get('is_admin', False))
        return result

    def find(self, query=None, projection=None):
        where, values = self._where(query)
        result = self.database.execute(f'SELECT * FROM {self.table}{where}', values)
        return SQLCursor([self._row(row) for row in result.rows])

    def find_one(self, query=None, projection=None, sort=None):
        rows = self.find(query)
        if sort:
            rows.sort(sort)
        return rows.rows[0] if rows.rows else None

    def insert_one(self, document):
        allowed = set(self.columns.values()) - {'id'}
        values = {
            self.columns.get(key, key): _db_value(value, self.database.backend)
            for key, value in document.items()
            if self.columns.get(key, key) in allowed
        }
        fields = list(values)
        placeholders = ', '.join('?' for _ in fields)
        result = self.database.execute(
            f"INSERT INTO {self.table} ({', '.join(fields)}) VALUES ({placeholders}) RETURNING id",
            [values[field] for field in fields],
        )
        inserted_id = result.rows[0]['id'] if result.rows else result.lastrowid
        return SimpleNamespace(inserted_id=inserted_id)

    def update_one(self, query, update, upsert=False):
        where, query_values = self._where(query)
        current = self.database.execute(
            f'SELECT id FROM {self.table}{where} LIMIT 1', query_values
        ).rows
        if current:
            values = update.get('$set', {})
            allowed = set(self.columns.values()) - {'id'}
            values = {
                self.columns.get(key, key): _db_value(value, self.database.backend)
                for key, value in values.items()
                if self.columns.get(key, key) in allowed
            }
            if values:
                assignments = ', '.join(f'{column} = ?' for column in values)
                self.database.execute(
                    f"UPDATE {self.table} SET {assignments} WHERE id = ?",
                    [*values.values(), current[0]['id']],
                )
            return SimpleNamespace(matched_count=1, modified_count=bool(values), upserted_id=None)

        if not upsert:
            return SimpleNamespace(matched_count=0, modified_count=0, upserted_id=None)

        document = {key: value for key, value in query.items() if not isinstance(value, dict)}
        document.update(update.get('$setOnInsert', {}))
        document.update(update.get('$set', {}))
        allowed = set(self.columns.values()) - {'id'}
        values = {
            self.columns.get(key, key): _db_value(value, self.database.backend)
            for key, value in document.items()
            if self.columns.get(key, key) in allowed
        }
        fields = list(values)
        placeholders = ', '.join('?' for _ in fields)
        result = self.database.execute(
            f"INSERT INTO {self.table} ({', '.join(fields)}) VALUES ({placeholders}) "
            'ON CONFLICT DO NOTHING RETURNING id',
            [values[field] for field in fields],
        )
        inserted_id = result.rows[0]['id'] if result.rows else None
        return SimpleNamespace(matched_count=0, modified_count=0, upserted_id=inserted_id)

    def delete_one(self, query):
        where, values = self._where(query)
        row = self.database.execute(
            f'SELECT id FROM {self.table}{where} LIMIT 1', values
        ).rows
        if not row:
            return SimpleNamespace(deleted_count=0)
        result = self.database.execute(f'DELETE FROM {self.table} WHERE id = ?', (row[0]['id'],))
        return SimpleNamespace(deleted_count=result.rowcount)

    def delete_many(self, query):
        where, values = self._where(query)
        result = self.database.execute(f'DELETE FROM {self.table}{where}', values)
        return SimpleNamespace(deleted_count=result.rowcount)

    def count_documents(self, query=None):
        where, values = self._where(query)
        return self.database.execute(
            f'SELECT COUNT(*) AS count FROM {self.table}{where}', values
        ).rows[0]['count']


class SQLDatabase:
    name = 'ai_dailylife'

    def __init__(self, backend):
        self.backend = backend
        self.users = SQLCollection(self, 'users')
        self.quiz_results = SQLCollection(self, 'quiz_results')
        self.explored_industries = SQLCollection(self, 'explored_industries')

    def execute(self, sql, params=()):
        raise NotImplementedError

    def command(self, _name):
        self.execute('SELECT 1')
        return {'ok': 1}

    def list_collection_names(self):
        return ['users', 'quiz_results', 'explored_industries']


class SQLiteDatabase(SQLDatabase):
    def __init__(self, path):
        super().__init__('sqlite')
        if path != ':memory:':
            path = str(Path(path).expanduser().resolve())
            Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.connection = sqlite3.connect(path, check_same_thread=False, isolation_level=None)
        self.connection.row_factory = sqlite3.Row
        self.connection.execute('PRAGMA foreign_keys = ON')

    def execute(self, sql, params=()):
        cursor = self.connection.execute(sql, params)
        rows = [dict(row) for row in cursor.fetchall()] if cursor.description else []
        return QueryResult(rows, cursor.rowcount, cursor.lastrowid)


class PostgresDatabase(SQLDatabase):
    def __init__(self, url):
        super().__init__('postgres')
        from psycopg.rows import dict_row
        from psycopg_pool import ConnectionPool

        self.pool = ConnectionPool(
            conninfo=url,
            min_size=0,
            max_size=5,
            kwargs={'autocommit': True, 'row_factory': dict_row},
            open=True,
        )

    def execute(self, sql, params=()):
        sql = sql.replace('?', '%s')
        with self.pool.connection() as connection:
            cursor = connection.execute(sql, params)
            rows = cursor.fetchall() if cursor.description else []
            return QueryResult(rows, cursor.rowcount)


def get_db():
    global _db
    if _db is None:
        if Config.DATABASE_URL:
            _db = PostgresDatabase(Config.DATABASE_URL)
        else:
            if Config.IS_VERCEL or Config.IS_RENDER:
                raise RuntimeError(
                    'Set DATABASE_URL to a persistent PostgreSQL connection string for hosted deployments.'
                )
            _db = SQLiteDatabase(Config.DATABASE_PATH)
    return _db


def init_db():
    db = get_db()
    if db.backend == 'sqlite':
        statements = [
            '''CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                is_admin INTEGER NOT NULL DEFAULT 0,
                auth_provider TEXT,
                avatar TEXT
            )''',
            '''CREATE TABLE IF NOT EXISTS quiz_results (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                score INTEGER NOT NULL,
                total_questions INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )''',
            '''CREATE TABLE IF NOT EXISTS explored_industries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                industry_name TEXT NOT NULL,
                explored_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE(user_id, industry_name)
            )''',
        ]
        for statement in statements:
            db.execute(statement)
        user_columns = {row['name'] for row in db.execute('PRAGMA table_info(users)').rows}
        for column, declaration in (
            ('is_admin', 'INTEGER NOT NULL DEFAULT 0'),
            ('auth_provider', 'TEXT'),
            ('avatar', 'TEXT'),
        ):
            if column not in user_columns:
                db.execute(f'ALTER TABLE users ADD COLUMN {column} {declaration}')
    else:
        statements = [
            '''CREATE TABLE IF NOT EXISTS users (
                id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
                is_admin BOOLEAN NOT NULL DEFAULT FALSE,
                auth_provider TEXT,
                avatar TEXT
            )''',
            '''CREATE TABLE IF NOT EXISTS quiz_results (
                id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                score INTEGER NOT NULL,
                total_questions INTEGER NOT NULL,
                created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
            )''',
            '''CREATE TABLE IF NOT EXISTS explored_industries (
                id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                industry_name TEXT NOT NULL,
                explored_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, industry_name)
            )''',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider TEXT',
            'ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar TEXT',
        ]
        for statement in statements:
            db.execute(statement)

    db.execute('CREATE INDEX IF NOT EXISTS idx_quiz_results_user_created ON quiz_results(user_id, created_at)')
    db.execute('CREATE INDEX IF NOT EXISTS idx_explored_industries_user ON explored_industries(user_id)')

    admin_email = (os.environ.get('ADMIN_EMAIL') or 'team2mcaaids@gmail.com').strip().lower()
    admin_password = os.environ.get('ADMIN_PASSWORD', '')
    if not admin_password:
        if Config.IS_VERCEL or Config.IS_RENDER:
            raise RuntimeError('Set ADMIN_PASSWORD in your hosting provider environment variables.')
        print('ADMIN_PASSWORD is not set; administrator account was not provisioned.')
        return

    db.users.upsert_admin(admin_email, generate_password_hash(admin_password))

    print(f'{db.backend.upper()} database initialized; admin account is ready.')


if __name__ == '__main__':
    init_db()
