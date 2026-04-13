const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, '../database/database.sqlite');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    console.log('Starting migration v5...');

    // 1. Create suggestions table
    db.run(`CREATE TABLE IF NOT EXISTS suggestions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        title VARCHAR(255),
        category VARCHAR(50),
        description TEXT,
        is_anonymous INTEGER DEFAULT 0,
        anonymous_user_id TEXT NULL,
        attachment_path VARCHAR(255) NULL,
        status VARCHAR(30) DEFAULT 'Submitted',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )`, (err) => {
        if (err) console.error('Error creating suggestions table:', err.message);
        else console.log('Suggestions table created or already exists.');
    });

    // 2. Update complaints table
    // SQLite doesn't support adding multiple columns in one ALTER TABLE
    const alterComplaints = [
        "ALTER TABLE complaints ADD COLUMN title VARCHAR(255)",
        "ALTER TABLE complaints ADD COLUMN is_anonymous INTEGER DEFAULT 0",
        "ALTER TABLE complaints ADD COLUMN anonymous_user_id TEXT NULL"
    ];

    alterComplaints.forEach(sql => {
        db.run(sql, (err) => {
            if (err) {
                if (err.message.includes('duplicate column name')) {
                    console.log(`Column already exists: ${sql.split('ADD COLUMN ')[1]}`);
                } else {
                    console.error(`Error running migration: ${sql}`, err.message);
                }
            } else {
                console.log(`Updated complaints table: ${sql.split('ADD COLUMN ')[1]}`);
            }
        });
    });

    // 3. Update categories table (optional, ensure consistency)
    db.run("INSERT OR IGNORE INTO categories (name, allows_image, instructions) VALUES ('College Improvement', 1, 'Suggestions for college infrastructure, etc.')");
    db.run("INSERT OR IGNORE INTO categories (name, allows_image, instructions) VALUES ('Academics', 0, 'Suggestions for academic improvement')");
    db.run("INSERT OR IGNORE INTO categories (name, allows_image, instructions) VALUES ('Infrastructure', 1, 'Infrastructure related suggestions')");
    db.run("INSERT OR IGNORE INTO categories (name, allows_image, instructions) VALUES ('Events', 1, 'Event related suggestions')");
    db.run("INSERT OR IGNORE INTO categories (name, allows_image, instructions) VALUES ('Administration', 0, 'Administrative suggestions')");

    console.log('Migration v5 completed.');
});

db.close();
