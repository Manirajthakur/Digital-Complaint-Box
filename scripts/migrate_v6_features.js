const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, '../database/database.sqlite');
const db = new sqlite3.Database(dbPath);

console.log("Starting Migration v6: Adding Suggestions and Anonymous Options...");

db.serialize(() => {
    // 1. Alter Complaints Table
    console.log("Adding title and is_anonymous to complaints table...");
    db.run("ALTER TABLE complaints ADD COLUMN title VARCHAR(255) NULL;", (err) => {
        if (err && !err.message.includes("duplicate column name")) {
            console.error("Error adding title to complaints:", err.message);
        } else {
            console.log("Column 'title' added or already exists.");
        }
    });

    db.run("ALTER TABLE complaints ADD COLUMN is_anonymous INTEGER DEFAULT 0;", (err) => {
        if (err && !err.message.includes("duplicate column name")) {
            console.error("Error adding is_anonymous to complaints:", err.message);
        } else {
            console.log("Column 'is_anonymous' added or already exists.");
        }
    });

    // 2. Create Suggestions Table
    console.log("Creating suggestions table...");
    const createSuggestionsTable = `
    CREATE TABLE IF NOT EXISTS suggestions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        title VARCHAR(255),
        description TEXT,
        category VARCHAR(100),
        is_anonymous INTEGER DEFAULT 0,
        attachment_path VARCHAR(255) NULL,
        status VARCHAR(30) DEFAULT 'Submitted',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );
    `;
    db.run(createSuggestionsTable, (err) => {
        if (err) {
            console.error("Error creating suggestions table:", err.message);
        } else {
            console.log("Table 'suggestions' created successfully.");
        }
    });
});

setTimeout(() => {
    console.log("Migration v6 completed.");
    db.close();
}, 2000);
