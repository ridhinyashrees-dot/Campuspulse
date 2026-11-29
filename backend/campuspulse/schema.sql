-- CampusPulse database schema (SQLite). Safe to run repeatedly.

CREATE TABLE IF NOT EXISTS Users (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name           TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 80),
    email          TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash  TEXT,                      -- NULL for staff (they do not sign in)
    role           TEXT NOT NULL CHECK (role IN ('student','admin','staff')),
    student_id     TEXT UNIQUE COLLATE NOCASE,
    department     TEXT,
    created_at     TEXT NOT NULL,
    CHECK (role = 'staff' OR password_hash IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS Complaints (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id       INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
    title            TEXT NOT NULL CHECK (length(title) BETWEEN 5 AND 120),
    description      TEXT NOT NULL CHECK (length(description) BETWEEN 15 AND 2000),
    category         TEXT NOT NULL CHECK (category IN ('Electrical','Plumbing','Internet & Wi-Fi','Cleanliness','Furniture','Classroom Equipment','Safety & Security','Civil & Structural','Other')),
    location         TEXT NOT NULL CHECK (location IN ('Academic Block A','Academic Block B','Central Library','Computer Science Lab','Main Auditorium','Cafeteria','Boys Hostel','Girls Hostel','Sports Complex','Parking Area','Administrative Block','Campus Grounds')),
    location_detail  TEXT NOT NULL DEFAULT '',
    priority         TEXT NOT NULL CHECK (priority IN ('Low','Medium','High','Critical')),
    status           TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','In Progress','Resolved','Rejected')),
    resolution_note  TEXT NOT NULL DEFAULT '',
    created_at       TEXT NOT NULL,
    updated_at       TEXT NOT NULL,
    resolved_at      TEXT
);

CREATE TABLE IF NOT EXISTS ComplaintImages (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id   INTEGER NOT NULL REFERENCES Complaints(id) ON DELETE CASCADE,
    filename       TEXT NOT NULL UNIQUE,
    original_name  TEXT NOT NULL,
    mime_type      TEXT NOT NULL,
    size_bytes     INTEGER NOT NULL CHECK (size_bytes > 0),
    created_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Notifications (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id        INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
    complaint_id   INTEGER REFERENCES Complaints(id) ON DELETE CASCADE,
    title          TEXT NOT NULL,
    message        TEXT NOT NULL,
    is_read        INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0,1)),
    created_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS StatusHistory (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id   INTEGER NOT NULL REFERENCES Complaints(id) ON DELETE CASCADE,
    old_status     TEXT,
    new_status     TEXT NOT NULL CHECK (new_status IN ('Pending','In Progress','Resolved','Rejected')),
    note           TEXT NOT NULL DEFAULT '',
    changed_by     INTEGER NOT NULL REFERENCES Users(id),
    created_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS StaffAssignments (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id   INTEGER NOT NULL REFERENCES Complaints(id) ON DELETE CASCADE,
    staff_id       INTEGER NOT NULL REFERENCES Users(id),
    assigned_by    INTEGER NOT NULL REFERENCES Users(id),
    assigned_at    TEXT NOT NULL,
    unassigned_at  TEXT                       -- NULL while the assignment is active
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_assignment_active
    ON StaffAssignments(complaint_id) WHERE unassigned_at IS NULL;
CREATE INDEX IF NOT EXISTS ix_complaints_student ON Complaints(student_id, created_at);
CREATE INDEX IF NOT EXISTS ix_complaints_status  ON Complaints(status);
CREATE INDEX IF NOT EXISTS ix_notifications_user ON Notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS ix_history_complaint  ON StatusHistory(complaint_id);
CREATE INDEX IF NOT EXISTS ix_images_complaint   ON ComplaintImages(complaint_id);
