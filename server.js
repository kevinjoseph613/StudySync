const express = require("express");
const db = require("./database");
const path = require("path");
const bcrypt = require("bcrypt");
const session = require("express-session");

const app = express();

app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET || "studysync-local-project",
    resave: false,
    saveUninitialized: false
}));
app.post("/api/register", async (req, res) => {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
        return res.status(400).json({
            error: "All fields are required."
        });
    }

    if (role !== "student" && role !== "tutor") {
        return res.status(400).json({
            error: "Role must be student or tutor."
        });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
            error: "Please enter a valid email address."
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            error: "Password must be at least 8 characters."
        });
    }

    try {
    
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = db.prepare(`
            INSERT INTO users (name, email, password, role)
            VALUES (?, ?, ?, ?)
        `).run(name.trim(), email.trim().toLowerCase(), hashedPassword, role);

        res.status(201).json({
            message: "Account created successfully.",
            userId: result.lastInsertRowid
        });

    } catch (error) {
      
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                error: "An account with this email already exists."
            });
        }

        console.error("Registration error:", error);

        res.status(500).json({
            error: "Unable to create account."
        });
    }
});
app.post("/api/login", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            error: "Email and password are required."
        });
    }

    try {
        const user = db.prepare(`
            SELECT * FROM users WHERE email = ?
        `).get(email.trim().toLowerCase());

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                error: "Invalid email or password."
            });
        }

    req.session.userId = user.id;

    res.json({
        message: "Login successful.",
        role: user.role,
        userId: user.id
    });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            error: "Unable to log in."
        });
    }
});
app.use(express.static(path.join(__dirname, "public")));



app.get("/api/tutors", (req, res) => {
    const subject = String(req.query.subject || "").trim();

    const tutors = db.prepare(`
        SELECT u.id, u.name, p.subjects AS subject
        FROM users u
        JOIN tutor_profiles p ON u.id = p.user_id
        WHERE u.role = 'tutor'
        AND p.subjects LIKE ?
        ORDER BY u.name
    `).all(`%${subject}%`);

    res.json(tutors);
});


const daysOfWeek = [
    "Sunday", "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday"
];

// Get the logged-in student or tutor
function currentUser(req, res, role) {
    const user = req.session.userId && db.prepare(
        "SELECT id, name, role FROM users WHERE id = ?"
    ).get(req.session.userId);

    if (!user) {
        res.status(401).json({ error: "Please log in." });
        return null;
    }

    if (role && user.role !== role) {
        res.status(403).json({ error: "Wrong account role." });
        return null;
    }

    return user;
}

// Each tutoring session lasts one hour
function validTime(time) {
    return typeof time === "string" &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

function oneHourLater(time) {
    if (!validTime(time)) return null;

    const minutes = Number(time.slice(0, 2)) * 60 +
        Number(time.slice(3)) + 60;

    if (minutes >= 1440) return null;

    return String(Math.floor(minutes / 60)).padStart(2, "0") +
        ":" + String(minutes % 60).padStart(2, "0");
}

// Get a tutor's profile
app.get("/api/tutor-profile/:id", (req, res) => {
    const profile = db.prepare(`
        SELECT p.*, u.name
        FROM tutor_profiles p
        JOIN users u ON p.user_id = u.id
        WHERE u.id = ? AND u.role = 'tutor'
    `).get(req.params.id);

    if (!profile) {
        return res.status(404).json({
            error: "Profile not found."
        });
    }

    res.json(profile);
});

// Create or update your tutor profile
app.put("/api/tutor-profile", (req, res) => {
    const user = currentUser(req, res, "tutor");
    if (!user) return;

    const {
        biography = "",
        subjects,
        experience = ""
    } = req.body;

    if (typeof subjects !== "string" || !subjects.trim()) {
        return res.status(400).json({
            error: "Enter subjects you teach."
        });
    }

    db.prepare(`
        INSERT INTO tutor_profiles
            (user_id, biography, subjects, experience)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
            biography = excluded.biography,
            subjects = excluded.subjects,
            experience = excluded.experience
    `).run(user.id, biography, subjects.trim(), experience);

    res.json({ message: "Profile saved." });
});

// View tutor availability
app.get("/api/availability/:tutorId", (req, res) => {
    const slots = db.prepare(`
        SELECT * FROM availability
        WHERE tutor_id = ?
        ORDER BY id
    `).all(req.params.tutorId);

    res.json(slots);
});

// Add available days and times
app.post("/api/availability", (req, res) => {
    const user = currentUser(req, res, "tutor");
    if (!user) return;

    const { startTime, endTime } = req.body;

    const days = Array.isArray(req.body.days)
        ? req.body.days
        : [req.body.day];

    if (!days.length ||
        days.some(day => !daysOfWeek.includes(day)) ||
        !validTime(startTime) ||
        !validTime(endTime) ||
        endTime <= startTime) {
        return res.status(400).json({
            error: "Select valid days and times."
        });
    }

    const insert = db.prepare(`
        INSERT INTO availability
            (tutor_id, day_of_week, start_time, end_time)
        VALUES (?, ?, ?, ?)
    `);

    for (const day of new Set(days)) {
        insert.run(user.id, day, startTime, endTime);
    }

    res.status(201).json({
        message: "Availability added."
    });
});

// Update an existing available time
app.put("/api/availability/:id", (req, res) => {
    const user = currentUser(req, res, "tutor");
    if (!user) return;

    const { day, startTime, endTime } = req.body;

    if (!daysOfWeek.includes(day) ||
        !validTime(startTime) ||
        !validTime(endTime) ||
        endTime <= startTime) {
        return res.status(400).json({
            error: "Invalid availability."
        });
    }

    const result = db.prepare(`
        UPDATE availability
        SET day_of_week = ?,
            start_time = ?,
            end_time = ?
        WHERE id = ? AND tutor_id = ?
    `).run(day, startTime, endTime, req.params.id, user.id);

    if (!result.changes) {
        return res.status(404).json({
            error: "Slot not found."
        });
    }

    res.json({ message: "Availability updated." });
});

// Student requests a tutoring session
app.post("/api/session-requests", (req, res) => {
    const user = currentUser(req, res, "student");
    if (!user) return;

    const {
        tutorId, subject, date, time, message = ""
    } = req.body;

    const endTime = oneHourLater(time);
    const dateObj = new Date(`${date}T12:00:00Z`);

    if (!Number.isInteger(Number(tutorId)) ||
        Number(tutorId) < 1 ||
        typeof subject !== "string" ||
        !subject.trim() ||
        !endTime ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date || "") ||
        Number.isNaN(dateObj.getTime()) ||
        dateObj.toISOString().slice(0, 10) !== date) {
        return res.status(400).json({
            error: "Enter a valid tutor, subject, date, and time."
        });
    }

    // Check that the tutor teaches this subject
    const profile = db.prepare(`
        SELECT subjects FROM tutor_profiles
        WHERE user_id = ?
    `).get(tutorId);

    if (!profile || !profile.subjects.split(",").some(
        s => s.trim().toLowerCase() === subject.trim().toLowerCase()
    )) {
        return res.status(400).json({
            error: "Tutor does not teach that subject."
        });
    }

    // Check the tutor's available days and times
    const day = daysOfWeek[dateObj.getUTCDay()];

    const available = db.prepare(`
        SELECT id FROM availability
        WHERE tutor_id = ?
        AND day_of_week = ?
        AND start_time <= ?
        AND end_time >= ?
    `).get(tutorId, day, time, endTime);

    if (!available) {
        return res.status(409).json({
            error: "Tutor is not available at that time."
        });
    }

    // Check for an existing accepted session
    const booked = db.prepare(`
        SELECT id FROM session_requests
        WHERE tutor_id = ?
        AND requested_date = ?
        AND status IN ('accepted', 'completed')
        AND time(requested_time) < time(?, '+1 hour')
        AND time(requested_time, '+1 hour') > time(?)
    `).get(tutorId, date, time, time);

    if (booked) {
        return res.status(409).json({
            error: "Tutor already booked."
        });
    }

    const result = db.prepare(`
        INSERT INTO session_requests
            (student_id, tutor_id, subject,
             requested_date, requested_time, message)
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(
        user.id, tutorId, subject.trim(),
        date, time, message
    );

    res.status(201).json({
        id: result.lastInsertRowid,
        status: "pending"
    });
});

// View incoming or outgoing requests
app.get("/api/session-requests", (req, res) => {
    const user = currentUser(req, res);
    if (!user) return;

    const column = user.role === "tutor"
        ? "r.tutor_id"
        : "r.student_id";

    const requests = db.prepare(`
        SELECT r.*,
               s.name AS studentName,
               t.name AS tutorName
        FROM session_requests r
        JOIN users s ON s.id = r.student_id
        JOIN users t ON t.id = r.tutor_id
        WHERE ${column} = ?
        ORDER BY r.id DESC
    `).all(user.id);

    res.json(requests);
});

// Accept, decline, or complete a session
app.patch("/api/session-requests/:id", (req, res) => {
    const user = currentUser(req, res, "tutor");
    if (!user) return;

    const request = db.prepare(`
        SELECT * FROM session_requests
        WHERE id = ? AND tutor_id = ?
    `).get(req.params.id, user.id);

    if (!request) {
        return res.status(404).json({
            error: "Request not found."
        });
    }

    const status = req.body.status;

    if (!(
        (request.status === "pending" &&
         ["accepted", "declined"].includes(status)) ||
        (request.status === "accepted" &&
         status === "completed")
    )) {
        return res.status(400).json({
            error: "Invalid status change."
        });
    }

    // Prevent accepting overlapping sessions
    if (status === "accepted") {
        const conflict = db.prepare(`
            SELECT id FROM session_requests
            WHERE tutor_id = ?
            AND requested_date = ?
            AND id != ?
            AND status IN ('accepted', 'completed')
            AND time(requested_time) < time(?, '+1 hour')
            AND time(requested_time, '+1 hour') > time(?)
        `).get(
            user.id,
            request.requested_date,
            request.id,
            request.requested_time,
            request.requested_time
        );

        if (conflict) {
            return res.status(409).json({
                error: "Double booking prevented."
            });
        }
    }

    db.prepare(`
        UPDATE session_requests
        SET status = ?
        WHERE id = ?
    `).run(status, request.id);

    res.json({ id: request.id, status });
});

// Log out
app.post("/api/logout", (req, res) => {
    req.session.destroy(() => {
        res.json({ message: "Logged out." });
    });
});



app.listen(3000, () => {
  console.log("StudySync running at http://localhost:3000");
});
