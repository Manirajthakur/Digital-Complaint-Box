const express = require('express');
const router = express.Router();
const db = require('../database/db');
const multer = require('multer');
const fs = require('fs');
const csv = require('csv-parser');
const bcrypt = require('bcryptjs');
const { isAuthenticated, hasRole } = require('../middleware/authMiddleware');

const upload = multer({ dest: 'uploads/temp/' });

// List Users
// List Users with Permissions Data
router.get('/users', isAuthenticated, hasRole(['admin']), (req, res) => {
    db.all("SELECT * FROM users ORDER BY created_at DESC", (err, users) => {
        db.all("SELECT * FROM departments ORDER BY name ASC", (err, departments) => {
            db.all("SELECT * FROM categories ORDER BY name ASC", (err, categories) => {
                db.all("SELECT * FROM staff_permissions", (err, permissions) => {
                    // Group permissions by user_id for easier EJS access
                    const userPermissions = {};
                    permissions.forEach(p => {
                        if (!userPermissions[p.user_id]) userPermissions[p.user_id] = [];
                        userPermissions[p.user_id].push(`${p.permission_type}:${p.value}`);
                    });

                    res.render('admin_users', {
                        users,
                        departments: departments || [],
                        categories: categories || [],
                        userPermissions: JSON.stringify(userPermissions || {}), // Pass as JSON for JS
                        error: null, success: null
                    });
                });
            });
        });
    });
});

// Update Role
router.post('/update-role', isAuthenticated, hasRole(['admin']), (req, res) => {
    const { user_id, role } = req.body;
    db.run("UPDATE users SET role = ? WHERE id = ?", [role, user_id], (err) => {
        res.redirect('/admin/users');
    });
});

// Admin Update User Details
router.post('/users/update-details', isAuthenticated, hasRole(['admin']), (req, res) => {
    const { user_id, name, department, year, role } = req.body;
    db.run("UPDATE users SET name = ?, department = ?, year = ?, role = ? WHERE id = ?",
        [name, department, year, role, user_id],
        (err) => {
            res.redirect('/admin/users');
        }
    );
});

// Block User
router.post('/users/block', isAuthenticated, hasRole(['admin']), (req, res) => {
    const { user_id } = req.body;
    db.run("UPDATE users SET status = 'blocked' WHERE id = ?", [user_id], (err) => {
        res.redirect('/admin/users');
    });
});

// Unblock User
router.post('/users/unblock', isAuthenticated, hasRole(['admin']), (req, res) => {
    const { user_id } = req.body;
    db.run("UPDATE users SET status = 'active' WHERE id = ?", [user_id], (err) => {
        res.redirect('/admin/users');
    });
});

// Delete User (Cascading)
router.post('/users/delete', isAuthenticated, hasRole(['admin']), (req, res) => {
    const { user_id } = req.body;

    db.serialize(() => {
        // 1. Delete comments made by user
        db.run("DELETE FROM comments WHERE user_id = ?", [user_id]);

        // 2. Delete notifications for user
        db.run("DELETE FROM notifications WHERE user_id = ?", [user_id]);

        // 3. Unassign complaints assigned to user
        db.run("UPDATE complaints SET assigned_to = NULL WHERE assigned_to = ?", [user_id]);

        // 4. Delete comments on complaints created by this user
        db.run("DELETE FROM comments WHERE complaint_id IN (SELECT id FROM complaints WHERE user_id = ?)", [user_id]);

        // 5. Delete complaints created by this user
        db.run("DELETE FROM complaints WHERE user_id = ?", [user_id]);

        // 5b. Delete suggestions created by this user
        db.run("DELETE FROM suggestions WHERE user_id = ?", [user_id]);

        // 5c. Delete staff permissions for this user
        db.run("DELETE FROM staff_permissions WHERE user_id = ?", [user_id]);

        // 5d. Delete audit logs by this user
        db.run("DELETE FROM audit_logs WHERE admin_id = ?", [user_id]);

        // 6. Finally, delete the user
        db.run("DELETE FROM users WHERE id = ?", [user_id], (err) => {
            if (err) {
                console.error("Error deleting user:", err);
                // Ideally flash an error message here
            }
            res.redirect('/admin/users');
        });
    });
});

// Bulk Upload
router.post('/bulk-upload', isAuthenticated, hasRole(['admin']), upload.single('csv_file'), (req, res) => {
    if (!req.file) return res.redirect('/admin/users');

    const filePath = req.file.path;
    const result = [];
    const passwordHash = bcrypt.hashSync('pccoe123', 10);
    const emailService = require('../services/emailService');

    fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => {
            const roll_no = data.roll_no;
            const name = data.name;
            const email = data.email;
            const dept = data.department;
            const year = data.year;
            const role = data.role ? data.role.toLowerCase() : 'student';

            if (email && name) {
                db.run("INSERT INTO users (roll_no, name, email, department, year, role, password, status, email_verified) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 0)",
                    [roll_no, name, email, dept, year, role, passwordHash],
                    (err) => {
                        // Send Welcome Email
                        // if(!err) emailService.sendEmail(email, 'Welcome to PCCOE CMS', 'Your account is created. Password: pccoe123');
                    }
                );
            }
        })
        .on('end', () => {
            fs.unlinkSync(filePath);
            setTimeout(() => res.redirect('/admin/users'), 1000);
        });
});

// Settings Page
router.get('/settings', isAuthenticated, hasRole(['admin']), (req, res) => {
    db.all("SELECT * FROM settings", (err, rows) => {
        const settings = {};
        rows.forEach(r => settings[r.key] = r.value);
        res.render('settings', { settings });
    });
});

// Save Settings
router.post('/settings', isAuthenticated, hasRole(['admin']), (req, res) => {
    const { smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from } = req.body;

    const stmt = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
    stmt.run('smtp_host', smtp_host);
    stmt.run('smtp_port', smtp_port);
    stmt.run('smtp_user', smtp_user);
    stmt.run('smtp_pass', smtp_pass);
    stmt.run('smtp_from', smtp_from);
    stmt.finalize();

    res.redirect('/admin/settings');
});

// Test SMTP Connection
router.post('/settings/test', isAuthenticated, hasRole(['admin']), async (req, res) => {
    const { smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from } = req.body;
    const emailService = require('../services/emailService');

    // Test with the provided credentials (unsaved)
    const result = await emailService.verifyConnection({
        smtp_host,
        smtp_port,
        smtp_user,
        smtp_pass,
        smtp_from
    });

    // Render page with flash message (or query param)
    db.all("SELECT * FROM settings", (err, rows) => {
        const settings = {};
        rows.forEach(r => settings[r.key] = r.value);

        // Preserve user inputs if test failed/succeeded so they don't lose typing
        const preservedSettings = { ...settings, ...req.body };

        res.render('settings', {
            settings: preservedSettings,
            testResult: result
        });
    });
});

// Admin Reset User Password
// Admin Reset User Password
router.post('/reset-user-password', isAuthenticated, hasRole(['admin']), (req, res) => {
    const { user_id } = req.body;
    const crypto = require('crypto');
    const emailService = require('../services/emailService');

    // Generate random 8-char password
    const newPassword = crypto.randomBytes(4).toString('hex'); // e.g., 'a1b2c3d4'
    const passwordHash = bcrypt.hashSync(newPassword, 10);

    // Get user email first
    db.get("SELECT email, name FROM users WHERE id = ?", [user_id], (err, user) => {
        if (err || !user) return res.redirect('/admin/users');

        db.run("UPDATE users SET password = ? WHERE id = ?", [passwordHash, user_id], (err) => {
            if (!err) {
                // Send Email
                const html = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
                     <div style="text-align: center; border-bottom: 1px solid #e0e0e0; padding-bottom: 10px; margin-bottom: 20px;">
                        <h2 style="color: #4338ca; margin: 0;">PCCOE Complaint System</h2>
                    </div>
                    <p style="color: #333;">Hello <strong>${user.name}</strong>,</p>
                    <p style="color: #555;">An administrator has reset your password.</p>
                    <div style="background-color: #f3f4f6; padding: 15px; border-radius: 5px; margin: 20px 0; text-align: center;">
                        <p style="margin: 0; color: #374151; font-weight: bold;">New Password:</p>
                        <p style="margin: 5px 0 0 0; font-family: monospace; font-size: 20px; color: #111827;">${newPassword}</p>
                    </div>
                    <p style="color: #555;">Please login and change this password immediately.</p>
                </div>`;

                console.log("==================================================================");
                console.log(`ADMIN RESET USER PASSWORD FOR: ${user.email}`);
                console.log(`NEW PASSWORD: ${newPassword}`);
                console.log("==================================================================");

                emailService.sendEmail(user.email, 'Your Password Has Been Reset', html);
            }
            res.redirect('/admin/users');
        });
    });
});

// Render Settings Page
router.get('/settings', isAuthenticated, hasRole(['admin']), (req, res) => {
    // ... existing settings logic ...
    res.render('settings', { smtpConfig: {} }); // Placeholder, read from DB in real app
});

// CATEGORY MANAGEMENT
router.get('/categories', isAuthenticated, hasRole(['admin']), (req, res) => {
    db.all("SELECT * FROM categories ORDER BY created_at DESC", (err, categories) => {
        res.render('admin_categories', { categories });
    });
});

router.post('/categories/add', isAuthenticated, hasRole(['admin']), (req, res) => {
    const { name, allows_image, instructions } = req.body;
    const isImageAllowed = allows_image === 'on' ? 1 : 0;

    db.run("INSERT INTO categories (name, allows_image, instructions) VALUES (?, ?, ?)", [name, isImageAllowed, instructions], (err) => {
        res.redirect('/admin/categories');
    });
});

router.post('/categories/delete', isAuthenticated, hasRole(['admin']), (req, res) => {
    const { id } = req.body;
    db.run("DELETE FROM categories WHERE id = ?", [id], (err) => {
        res.redirect('/admin/categories');
    });
});

// DEPARTMENT MANAGEMENT (New Dynamic System)
router.get('/departments', isAuthenticated, hasRole(['admin']), (req, res) => {
    db.all("SELECT * FROM departments ORDER BY name ASC", (err, departments) => {
        res.render('admin_departments', { departments });
    });
});

router.post('/departments/add', isAuthenticated, hasRole(['admin']), (req, res) => {
    const { name } = req.body;
    db.run("INSERT INTO departments (name) VALUES (?)", [name], (err) => {
        res.redirect('/admin/departments');
    });
});

router.post('/departments/delete', isAuthenticated, hasRole(['admin']), (req, res) => {
    const { id } = req.body;
    db.run("DELETE FROM departments WHERE id = ?", [id], (err) => {
        res.redirect('/admin/departments');
    });
});

// STAFF PERMISSIONS
router.post('/users/permissions', isAuthenticated, hasRole(['admin']), (req, res) => {
    const { user_id, permissions } = req.body;
    // permissions expected to be an array of strings in format "type:value" e.g., "category:Canteen", "department:IT"

    // Clear existing permissions
    db.run("DELETE FROM staff_permissions WHERE user_id = ?", [user_id], (err) => {
        if (!permissions) return res.redirect('/admin/users');

        const stmt = db.prepare("INSERT INTO staff_permissions (user_id, permission_type, value) VALUES (?, ?, ?)");

        const perms = Array.isArray(permissions) ? permissions : [permissions];
        perms.forEach(p => {
            const [type, value] = p.split(':', 2); // Split only on first colon
            if (type && value) {
                stmt.run(user_id, type, value);
            }
        });
        stmt.finalize();
        res.redirect('/admin/users');
    });
});

module.exports = router;
