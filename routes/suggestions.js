const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { isAuthenticated, hasRole } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');

// Setup Upload
const storage = multer.diskStorage({
    destination: './public/uploads/',
    filename: function (req, file, cb) {
        cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5000000 },
    fileFilter: function (req, file, cb) {
        checkFileType(file, cb);
    }
}).single('suggestion_attachment');

function checkFileType(file, cb) {
    const filetypes = /jpeg|jpg|png|gif|pdf|doc|docx/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb('Error: Invalid File Type. Images and Documents only.');
    }
}

// New Suggestion Form
router.get('/new', isAuthenticated, (req, res) => {
    res.render('new_suggestion');
});

// View All Suggestions (List Page)
router.get('/', isAuthenticated, (req, res) => {
    const user = req.session.user;

    // 1. Student/Guest: View own suggestions
    if (['student', 'guest'].includes(user.role)) {
        let sql = "SELECT * FROM suggestions WHERE user_id = ? ORDER BY created_at DESC";
        db.all(sql, [user.id], (err, suggestions) => {
            res.render('suggestions_list', { suggestions });
        });
        return;
    }

    // 2. Admin/Staff/HOD: View all (respecting roles/permissions if needed, but for suggestions we can default to showing all to admins/staff for now)
    let sql = "SELECT s.*, u.name as user_name FROM suggestions s LEFT JOIN users u ON s.user_id = u.id ORDER BY s.created_at DESC";
    db.all(sql, [], (err, suggestions) => {
        res.render('suggestions_list', { suggestions });
    });
});

// Submit Suggestion
router.post('/new', isAuthenticated, (req, res) => {
    upload(req, res, (err) => {
        if (err) {
            return res.render('new_suggestion', { error: err });
        }

        const { title, description, category, is_anonymous } = req.body;
        const userId = req.session.user.id;
        const attachmentPath = req.file ? `/uploads/${req.file.filename}` : null;

        const anonymousFlag = is_anonymous === 'yes' || is_anonymous === 'on' || is_anonymous === 1 ? 1 : 0;

        db.run("INSERT INTO suggestions (user_id, title, description, category, is_anonymous, attachment_path) VALUES (?, ?, ?, ?, ?, ?)",
            [userId, title, description, category, anonymousFlag, attachmentPath],
            (err) => {
                if (err) console.error(err);
                res.redirect('/dashboard');
            }
        );
    });
});

// View Suggestion Details
router.get('/:id', isAuthenticated, (req, res) => {
    const sql = `SELECT s.*, u.name as user_name, u.email as user_email, u.department as user_department 
                 FROM suggestions s 
                 LEFT JOIN users u ON s.user_id = u.id 
                 WHERE s.id = ?`;

    db.get(sql, [req.params.id], (err, suggestion) => {
        if (!suggestion) return res.redirect('/dashboard');

        // Access Check: Owner or Staff/Admin
        if (req.session.user.role !== 'admin' && req.session.user.role !== 'staff' && req.session.user.role !== 'hod' && suggestion.user_id !== req.session.user.id) {
            return res.redirect('/dashboard');
        }

        // Anonymous handling
        if (suggestion.is_anonymous === 1 && suggestion.user_id !== req.session.user.id) {
            suggestion.user_name = "Anonymous User (ID Tracking)";
            suggestion.user_email = "Hidden";
            suggestion.user_department = "Hidden";
        }

        // Fetch Comments
        db.all(`SELECT c.*, u.name as user_name FROM suggestion_comments c JOIN users u ON c.user_id = u.id WHERE c.suggestion_id = ? ORDER BY c.created_at ASC`, [req.params.id], (err, comments) => {
            res.render('suggestion_details', { suggestion, comments: comments || [] });
        });
    });
});

// Update Status (Admin/Staff)
router.post('/update-status', isAuthenticated, hasRole(['admin', 'staff', 'hod']), (req, res) => {
    const { suggestion_id, status } = req.body;
    db.run("UPDATE suggestions SET status = ? WHERE id = ?", [status, suggestion_id], (err) => {
        res.redirect(`/suggestions/${suggestion_id}`);
    });
});

module.exports = router;
