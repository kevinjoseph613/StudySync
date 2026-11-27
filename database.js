
const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(
    path.join(__dirname, "studysync.db")
);

// Enable foreign key relationships
db.pragma("foreign_keys = ON");

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('student', 'tutor'))
    );

    CREATE TABLE IF NOT EXISTS tutors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        subject TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tutor_profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        biography TEXT,
        subjects TEXT NOT NULL,
        experience TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS availability (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tutor_id INTEGER NOT NULL,
        day_of_week TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        FOREIGN KEY (tutor_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS session_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        tutor_id INTEGER NOT NULL,
        subject TEXT NOT NULL,
        requested_date TEXT NOT NULL,
        requested_time TEXT NOT NULL,
        message TEXT,
        status TEXT NOT NULL DEFAULT 'pending'
            CHECK (status IN ('pending', 'accepted', 'declined', 'completed')),
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES users(id),
        FOREIGN KEY (tutor_id) REFERENCES users(id)
    );
`);

// Temporary sample tutors for search testing
const insertTutor = db.prepare(`
    INSERT OR IGNORE INTO tutors (id, name, subject)
    VALUES (?, ?, ?)
`);

insertTutor.run(1, "Alex", "Java");
insertTutor.run(2, "Jordan", "Mathematics");
insertTutor.run(3, "Taylor", "Science");

console.log("StudySync database is ready");

module.exports = db;
