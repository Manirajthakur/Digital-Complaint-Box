const db = require('../database/db');

// Migration V6: Suggestion Comments
db.serialize(() => {
    // 1. Create Suggestion Comments Table
    db.run(`CREATE TABLE IF NOT EXISTS suggestion_comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        suggestion_id INTEGER,
        user_id INTEGER,
        text TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (suggestion_id) REFERENCES suggestions(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
    )`, (err) => {
        if (!err) console.log("Suggestion Comments table verified.");
        else console.error("Error creating Suggestion Comments table:", err);
    });
});
