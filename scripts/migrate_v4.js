const db = require('../database/db');

// Migration V4: Dynamic Categories
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        allows_image INTEGER DEFAULT 1,
        instructions TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (!err) {
            console.log("Categories table verified.");
            // Seed defaults if empty
            db.get("SELECT count(*) as count FROM categories", (err, row) => {
                if (row.count === 0) {
                    const defaults = [
                        ['Exam Grievance', 1, 'Attach screenshot of result if applicable.'],
                        ['Infrastructure', 1, 'Take photo of the damage/issue.'],
                        ['Canteen Quality', 0, 'Describe the food item and issue.']
                    ];
                    const stmt = db.prepare("INSERT INTO categories (name, allows_image, instructions) VALUES (?, ?, ?)");
                    defaults.forEach(d => stmt.run(d));
                    stmt.finalize();
                    console.log("Seeded default categories.");
                }
            });
        }
    });
});
