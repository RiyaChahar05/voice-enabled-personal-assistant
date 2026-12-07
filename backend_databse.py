import sqlite3
import os
from pathlib import Path
from contextlib import contextmanager
from urllib.parse import unquote, urlsplit


def _database_path(database_url):
    parsed = urlsplit(database_url)
    if parsed.scheme != "sqlite" or parsed.netloc or parsed.query or parsed.fragment:
        raise ValueError("DATABASE_URL must be a file-based SQLite URL")

    raw_path = unquote(parsed.path)
    if raw_path.startswith("//"):
        raw_path = raw_path[1:]
    elif raw_path.startswith("/"):
        raw_path = raw_path[1:]
    if not raw_path or raw_path == ":memory:":
        raise ValueError("DATABASE_URL must name a SQLite database file")

    path = Path(raw_path)
    if not path.is_absolute():
        path = Path(__file__).resolve().parent.parent / path
    return path.resolve()


DB_PATH = _database_path(os.getenv("DATABASE_URL", "sqlite:///./voicemate.db"))


@contextmanager
def connection():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(DB_PATH, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def ensure_column(table_name, column_name, column_sql):
    with connection() as db:
        columns = [row["name"] for row in db.execute(f"PRAGMA table_info({table_name})").fetchall()]
        if column_name not in columns:
            db.execute(f"ALTER TABLE {table_name} ADD COLUMN {column_sql}")


def init_db():
    with connection() as db:
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user',
                email_verified INTEGER NOT NULL DEFAULT 0,
                email_verification_token TEXT,
                password_reset_token TEXT,
                last_login_at TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS profiles (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL UNIQUE,
                city TEXT,
                language TEXT DEFAULT 'en-IN',
                timezone TEXT DEFAULT 'UTC',
                preferred_voice TEXT DEFAULT 'en-IN',
                phone TEXT,
                bio TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS contacts (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS settings (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL UNIQUE,
                wake_word TEXT DEFAULT 'Hey Voicy',
                language TEXT DEFAULT 'en-IN',
                voice_enabled INTEGER NOT NULL DEFAULT 1,
                notifications_enabled INTEGER NOT NULL DEFAULT 1,
                weather_city TEXT DEFAULT 'New York',
                dark_mode INTEGER NOT NULL DEFAULT 1,
                desktop_permissions TEXT DEFAULT '[]',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS reminders (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL,
                text TEXT NOT NULL,
                title TEXT,
                due_text TEXT,
                due_at TEXT,
                completed INTEGER DEFAULT 0,
                recurrence TEXT,
                channel TEXT DEFAULT 'in_app',
                snoozed_until TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS calendar_events (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                detail TEXT,
                start_at TEXT NOT NULL,
                end_at TEXT,
                location TEXT,
                source TEXT DEFAULT 'local',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS history (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL,
                user_text TEXT NOT NULL,
                assistant_text TEXT NOT NULL,
                intent TEXT NOT NULL,
                metadata TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS task_plans (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                tasks TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'draft',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS notifications (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL,
                type TEXT NOT NULL,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                payload TEXT,
                read_at TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS task_logs (
                id INTEGER PRIMARY KEY,
                user_id INTEGER,
                task TEXT NOT NULL,
                status TEXT NOT NULL,
                details TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        db.execute("CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)")
        db.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_contacts_user_name ON contacts(user_id, name COLLATE NOCASE)")
        db.execute("CREATE INDEX IF NOT EXISTS idx_reminders_user_due ON reminders(user_id, due_at)")
        db.execute("CREATE INDEX IF NOT EXISTS idx_history_user ON history(user_id, created_at)")
        db.execute("CREATE INDEX IF NOT EXISTS idx_calendar_events_user ON calendar_events(user_id, start_at)")
        db.execute("CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read_at)")

    ensure_column("users", "role", "TEXT NOT NULL DEFAULT 'user'")
    ensure_column("users", "email_verified", "INTEGER NOT NULL DEFAULT 0")
    ensure_column("users", "email_verification_token", "TEXT")
    ensure_column("users", "password_reset_token", "TEXT")
    ensure_column("users", "last_login_at", "TEXT")
    ensure_column("reminders", "title", "TEXT")
    ensure_column("reminders", "due_at", "TEXT")
    ensure_column("reminders", "recurrence", "TEXT")
    ensure_column("reminders", "channel", "TEXT DEFAULT 'in_app'")
    ensure_column("reminders", "snoozed_until", "TEXT")
    ensure_column("reminders", "notified_at", "notified_at TEXT")
    ensure_column("history", "metadata", "TEXT")
    ensure_column("settings", "wake_word", "TEXT DEFAULT 'Hey Voicy'")
    ensure_column("settings", "language", "TEXT DEFAULT 'en-IN'")
    ensure_column("settings", "voice_enabled", "INTEGER NOT NULL DEFAULT 1")
    ensure_column("settings", "notifications_enabled", "INTEGER NOT NULL DEFAULT 1")
    ensure_column("settings", "weather_city", "TEXT DEFAULT 'New York'")
    ensure_column("settings", "dark_mode", "INTEGER NOT NULL DEFAULT 1")
    ensure_column("settings", "desktop_permissions", "TEXT DEFAULT '[]'")


def add_history(user_id, user_text, assistant_text, intent, metadata=None):
    with connection() as db:
        db.execute(
            "INSERT INTO history(user_id,user_text,assistant_text,intent,metadata) VALUES(?,?,?,?,?)",
            (user_id, user_text, assistant_text, intent, metadata or "{}"),
        )


def add_task_log(task, status, details="", user_id=None):
    with connection() as db:
        db.execute(
            "INSERT INTO task_logs(user_id,task,status,details) VALUES(?,?,?,?)",
            (user_id, task, status, details),
        )


def rows_as_dicts(sql, params=()):
    with connection() as db:
        return [dict(r) for r in db.execute(sql, params).fetchall()]
