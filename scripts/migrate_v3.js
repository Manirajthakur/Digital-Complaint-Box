const db = require('../database/db');

// Migration V3: Comments, Notifications, Feedback
db.serialize(() => {
    // 1. Create Comments Table
    db.run(`CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        complaint_id INTEGER,
        user_id INTEGER,
        text TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (complaint_id) REFERENCES complaints(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
    )`, (err) => {
        if (!err) console.log("Comments table verified.");
    });

    // 2. Create Notifications Table
    db.run(`CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        message TEXT,
        link VARCHAR(255),
        is_read INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )`, (err) => {
        if (!err) console.log("Notifications table verified.");
    });

    // 3. Add rating to complaints
    db.run("ALTER TABLE complaints ADD COLUMN rating INTEGER NULL", (err) => {
        if (!err) console.log("Added rating to complaints.");
    });

    // 4. Add feedback to complaints
    db.run("ALTER TABLE complaints ADD COLUMN feedback TEXT NULL", (err) => {
        if (!err) console.log("Added feedback to complaints.");
    });
});
