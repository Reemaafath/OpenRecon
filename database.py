"""
database.py
------------
Handles all SQLite database operations for OpenRecon.

We use SQLite (Python's built-in sqlite3 module) to keep a local
history of every username search, including the confidence score,
risk level, and which platforms were found. This lets the user
revisit past searches from the History page without re-running
the OSINT lookups.

No external database server is required - the DB is a single file
stored at db/openrecon.db
"""

import sqlite3
import os
from datetime import datetime

# Path to the SQLite database file (created automatically on first run)
DB_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "db")
DB_PATH = os.path.join(DB_DIR, "openrecon.db")


def get_connection():
    """
    Creates and returns a new SQLite connection.
    row_factory is set so rows behave like dictionaries (row['column']),
    which makes them much easier to use in Flask templates.
    """
    os.makedirs(DB_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """
    Creates the 'searches' table if it does not already exist.
    Called once when the Flask app starts.
    """
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS searches (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            github_found INTEGER NOT NULL,
            reddit_found INTEGER NOT NULL,
            gravatar_found INTEGER NOT NULL,
            confidence_score INTEGER NOT NULL,
            risk_level TEXT NOT NULL,
            report_path TEXT,
            timestamp TEXT NOT NULL
        )
    """)
    conn.commit()
    conn.close()


def save_search(username, github_found, reddit_found, gravatar_found,
                 confidence_score, risk_level, report_path):
    """
    Inserts a new search record into the database.
    Returns the ID of the newly created row.
    """
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO searches
        (username, github_found, reddit_found, gravatar_found,
         confidence_score, risk_level, report_path, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        username,
        int(github_found),
        int(reddit_found),
        int(gravatar_found),
        confidence_score,
        risk_level,
        report_path,
        datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    ))
    conn.commit()
    new_id = cursor.lastrowid
    conn.close()
    return new_id


def get_history(limit=25):
    """
    Returns the most recent searches (default: last 25),
    newest first, as a list of sqlite3.Row objects.
    """
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM searches
        ORDER BY id DESC
        LIMIT ?
    """, (limit,))
    rows = cursor.fetchall()
    conn.close()
    return rows


def get_search_by_id(search_id):
    """
    Fetches a single search record by its database ID.
    Used when re-downloading an old PDF report.
    """
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM searches WHERE id = ?", (search_id,))
    row = cursor.fetchone()
    conn.close()
    return row
