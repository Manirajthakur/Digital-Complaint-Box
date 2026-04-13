const db = require('../database/db');

db.serialize(() => {
    console.log("Starting Migration v2: Departments & Permissions...");

    db.run(`CREATE TABLE IF NOT EXISTS departments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(50) UNIQUE
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS staff_permissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        permission_type VARCHAR(20),
        value VARCHAR(100),
        FOREIGN KEY (user_id) REFERENCES users(id)
    )`);

    // Seed Default Departments
    const depts = ['Computer Engineering', 'IT', 'E&TC', 'Mechanical', 'Civil', 'Admin Office', 'Library', 'Canteen', 'Hostel'];
    const stmt = db.prepare("INSERT OR IGNORE INTO departments (name) VALUES (?)");
    depts.forEach(d => stmt.run(d));
    stmt.finalize();

    console.log("Migration v2 Complete. Tables created and default departments seeded.");
});
