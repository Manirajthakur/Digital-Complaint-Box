const db = require('../database/db');
const bcrypt = require('bcryptjs');

const users = [
    { name: 'Head of Dept', email: 'hod@pccoe.edu.in', role: 'hod' },
    { name: 'Class Teacher', email: 'teacher@pccoe.edu.in', role: 'faculty' }
];

const password = 'pass';

users.forEach(async (u) => {
    const hashed = await bcrypt.hash(password, 10);
    db.run("INSERT OR IGNORE INTO users (name, email, password, role, status) VALUES (?, ?, ?, ?, 'active')",
        [u.name, u.email, hashed, u.role],
        (err) => {
            if (err) console.error(err);
            else console.log(`Added ${u.role}: ${u.email}`);
        }
    );
});
