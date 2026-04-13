const db = require('../database/db');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const schemaPath = path.resolve(__dirname, '../database/schema.sql');
const schemaSql = fs.readFileSync(schemaPath, 'utf-8');

db.serialize(() => {
    // 1. Create Tables
    db.exec(schemaSql, (err) => {
        if (err) {
            console.error('Error creating tables:', err.message);
            return;
        }
        console.log('Tables created or already exist.');

        // 2. Seed Admin
        const adminEmail = 'admin@pccoe.edu.in';
        db.get("SELECT * FROM users WHERE email = ?", [adminEmail], (err, row) => {
            if (err) {
                console.error(err.message);
                return;
            }
            if (!row) {
                const passwordHash = bcrypt.hashSync('admin123', 10);
                db.run(`INSERT INTO users (name, email, role, password, status, email_verified) VALUES (?, ?, ?, ?, ?, ?)`,
                    ['System Admin', adminEmail, 'admin', passwordHash, 'active', 1],
                    (err) => {
                        if (err) console.error("Error seeding admin:", err.message);
                        else console.log("Admin user seeded: " + adminEmail);
                    });
            } else {
                console.log("Admin user already exists.");
            }
        });
    });
});

// Close connection after script works (async roughly)
// setTimeout(() => { db.close(); }, 2000); 
