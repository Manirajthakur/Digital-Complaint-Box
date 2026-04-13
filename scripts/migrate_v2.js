const db = require('../database/db');

// Migration V2: Add settings table, image_path to complaints, reset_token to users
db.serialize(() => {
    // 1. Create Settings Table
    db.run(`CREATE TABLE IF NOT EXISTS settings (
        key VARCHAR(50) PRIMARY KEY,
        value TEXT
    )`, (err) => {
        if (!err) console.log("Settings table verified.");
    });

    // 2. Add image_path to complaints
    db.run("ALTER TABLE complaints ADD COLUMN image_path VARCHAR(255) NULL", (err) => {
        if (err && err.message.includes("duplicate column")) {
            console.log("Column image_path already exists.");
        } else if (err) {
            console.error("Error adding image_path:", err.message);
        } else {
            console.log("Added image_path to complaints.");
        }
    });

    // 3. Add reset_token to users
    db.run("ALTER TABLE users ADD COLUMN reset_token VARCHAR(100) NULL", (err) => {
        if (!err) console.log("Added reset_token to users.");
    });

    // 4. Add reset_token_expiry to users
    db.run("ALTER TABLE users ADD COLUMN reset_token_expiry DATETIME NULL", (err) => {
        if (!err) console.log("Added reset_token_expiry to users.");
    });

    // Seed default SMTP settings if empty
    const defaultSettings = [
        ['smtp_host', 'smtp.gmail.com'],
        ['smtp_port', '587'],
        ['smtp_user', ''],
        ['smtp_pass', ''],
        ['smtp_from', 'noreply@pccoe.edu.in']
    ];

    defaultSettings.forEach(([key, val]) => {
        db.run("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", [key, val]);
    });
});
