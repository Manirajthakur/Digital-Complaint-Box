const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { isAuthenticated } = require('../middleware/authMiddleware');

router.get('/', (req, res) => {
    res.render('landing');
});

router.get('/dashboard', isAuthenticated, (req, res) => {
    const user = req.session.user;
    const { status, category, priority } = req.query;

    // Fetch Categories for Filter Dropdown
    db.all("SELECT * FROM categories ORDER BY name ASC", (err, categories) => {
        const catList = categories || [];

        // Helper to build Filter Clause
        const buildFilterClause = (existingParams) => {
            let clause = "";
            let params = existingParams || [];
            if (status && status !== 'All') {
                clause += " AND status = ?";
                params.push(status);
            }
            if (category && category !== 'All') {
                clause += " AND category = ?";
                params.push(category);
            }
            if (priority && priority !== 'All') {
                clause += " AND priority = ?";
                params.push(priority);
            }
            return { clause, params };
        };

        // 1. Student/Guest: Simple View
        if (['student', 'guest'].includes(user.role)) {
            let sql = "SELECT * FROM complaints WHERE user_id = ?";
            let { clause, params } = buildFilterClause([user.id]);
            sql += clause + " ORDER BY created_at DESC";

            db.all(sql, params, (err, complaints) => {
                res.render('dashboard', { complaints, stats: null, filters: req.query, categories: catList });
            });
            return;
        }

        // 2. Admin/Staff/HOD: Advanced Logic
        db.get("SELECT COUNT(*) as total, SUM(CASE WHEN status != 'Resolved' THEN 1 ELSE 0 END) as pending, SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) as resolved FROM complaints", (err, stats) => {
            const safeStats = stats || { total: 0, pending: 0, resolved: 0 };

            // If Admin, show all
            if (user.role === 'admin') {
                let sql = "SELECT c.*, u.name as user_name FROM complaints c LEFT JOIN users u ON c.user_id = u.id WHERE 1=1";
                let { clause, params } = buildFilterClause([]);
                sql += clause + " ORDER BY c.created_at DESC";

                db.all(sql, params, (err, complaints) => {
                    res.render('dashboard', { complaints, stats: safeStats, filters: req.query, categories: catList });
                });
            } else {
                // Staff/HOD/Faculty: Check Permissions
                db.all("SELECT * FROM staff_permissions WHERE user_id = ?", [user.id], (err, perms) => {
                    let sql = "SELECT c.*, u.name as user_name FROM complaints c LEFT JOIN users u ON c.user_id = u.id WHERE (c.assigned_to = ?";
                    let params = [user.id];

                    // Add Permission Filters
                    const permCats = perms.filter(p => p.permission_type === 'category').map(p => p.value);
                    const permDepts = perms.filter(p => p.permission_type === 'department').map(p => p.value);

                    if (permCats.length > 0) {
                        sql += ` OR c.category IN (${permCats.map(() => '?').join(',')})`;
                        params.push(...permCats);
                    }

                    if (permDepts.length > 0) {
                        sql += ` OR u.department IN (${permDepts.map(() => '?').join(',')})`;
                        params.push(...permDepts);
                    }

                    sql += ")"; // Close permission group

                    // Add Dynamic Filters
                    let filterResult = buildFilterClause(params);
                    sql += filterResult.clause + " ORDER BY c.created_at DESC";

                    db.all(sql, filterResult.params, (err, complaints) => {
                        res.render('dashboard', { complaints, stats: safeStats, filters: req.query, categories: catList });
                    });
                });
            }
        });
    });
});

// User Profile
router.get('/profile', isAuthenticated, (req, res) => {
    // Re-fetch user from DB to get latest info
    db.get("SELECT * FROM users WHERE id = ?", [req.session.user.id], (err, user) => {
        if (err || !user) return res.redirect('/dashboard');
        // Pass query params for success/error messages
        res.render('profile', { user, success: req.query.success, error: req.query.error });
    });
});

// Update Profile Details
router.post('/profile/update', isAuthenticated, (req, res) => {
    const { name, department, year } = req.body;
    const userId = req.session.user.id;

    // Validate inputs if needed
    db.run("UPDATE users SET name = ?, department = ?, year = ? WHERE id = ?", [name, department, year, userId], (err) => {
        if (err) {
            return res.redirect('/profile?error=Update failed');
        }
        // Update session name if changed
        req.session.user.name = name;
        res.redirect('/profile?success=Profile updated successfully');
    });
});

// Change Password
router.post('/profile/change-password', isAuthenticated, (req, res) => {
    const { current_password, new_password, confirm_password } = req.body;
    const userId = req.session.user.id;
    const bcrypt = require('bcryptjs');

    if (new_password !== confirm_password) {
        return res.redirect('/profile?error=New passwords do not match');
    }

    db.get("SELECT password FROM users WHERE id = ?", [userId], (err, user) => {
        if (!bcrypt.compareSync(current_password, user.password)) {
            return res.redirect('/profile?error=Incorrect current password');
        }

        const hashedPassword = bcrypt.hashSync(new_password, 10);
        db.run("UPDATE users SET password = ? WHERE id = ?", [hashedPassword, userId], (err) => {
            res.redirect('/profile?success=Password changed successfully');
        });
    });
});

// Notifications Page
router.get('/notifications', isAuthenticated, (req, res) => {
    const notificationService = require('../services/notificationService');
    notificationService.getUserNotifications(req.session.user.id, (err, notifications) => {
        res.render('notifications', { notifications: notifications || [] });
    });
});

module.exports = router;
