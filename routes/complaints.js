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
    limits: { fileSize: 5000000 }, // 5MB limit
    fileFilter: function (req, file, cb) {
        checkFileType(file, cb);
    }
}).single('complaint_image');

function checkFileType(file, cb) {
    const filetypes = /jpeg|jpg|png|gif/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb('Error: Images Only!');
    }
}

// New Complaint Form
router.get('/new', isAuthenticated, (req, res) => {
    db.all("SELECT * FROM categories", (err, categories) => {
        res.render('new_complaint', { categories: categories || [] });
    });
});

// Submit Complaint
router.post('/new', isAuthenticated, (req, res) => {
    upload(req, res, (err) => {
        if (err) {
            return res.render('new_complaint', { error: err });
        }

        const { title, category, sub_category, description, priority, is_anonymous } = req.body;
        const userId = req.session.user.id;
        const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

        // Handle checkbox value for is_anonymous (html sends 'on' if checked)
        const anonymousFlag = is_anonymous === 'yes' || is_anonymous === 'on' || is_anonymous === 1 ? 1 : 0;

        db.run("INSERT INTO complaints (user_id, title, category, sub_category, description, priority, is_anonymous, image_path) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [userId, title, category, sub_category, description, priority, anonymousFlag, imagePath],
            (err) => {
                if (err) console.error(err);

                // NOTIFY ADMINS (Optional: Implement emailService.sendEmail to admin list)

                res.redirect('/dashboard');
            }
        );
    });
});

// View Complaint Details
router.get('/:id', isAuthenticated, (req, res) => {
    const sql = `SELECT c.*, u.name as user_name, u.email as user_email, u.department as user_department, s.name as staff_name 
                 FROM complaints c 
                 LEFT JOIN users u ON c.user_id = u.id 
                 LEFT JOIN users s ON c.assigned_to = s.id 
                 WHERE c.id = ?`;

    db.get(sql, [req.params.id], (err, complaint) => {
        if (!complaint) return res.redirect('/dashboard');

        // Access Check: Owner or Staff/Admin
        if (req.session.user.role !== 'admin' && req.session.user.role !== 'staff' && req.session.user.role !== 'hod' && complaint.user_id !== req.session.user.id) {
            return res.redirect('/dashboard');
        }

        // Anonymous handling: If anonymous and user is NOT the owner
        if (complaint.is_anonymous === 1 && complaint.user_id !== req.session.user.id) {
            complaint.user_name = "Anonymous User (ID Tracking)";
            complaint.user_email = "Hidden";
            complaint.user_department = "Hidden";
        }

        const commentsQuery = `SELECT c.*, u.name as user_name 
                               FROM comments c 
                               JOIN users u ON c.user_id = u.id 
                               WHERE c.complaint_id = ? 
                               ORDER BY c.created_at ASC`;

        db.all(commentsQuery, [req.params.id], (err, comments) => {
            if (err) console.error("Error fetching comments:", err);

            if (['admin', 'hod'].includes(req.session.user.role)) {
                // Smart Assignment Logic
                // 1. Fetch all eligible staff/role users
                const staffQuery = "SELECT id, name, role FROM users WHERE role IN ('staff', 'hod', 'faculty')";

                // 2. Fetch permissions relevant to this complaint
                // Matches Category OR Complainant's Department
                const permQuery = `SELECT user_id FROM staff_permissions 
                                   WHERE (permission_type = 'category' AND value = ?) 
                                   OR (permission_type = 'department' AND value = ?)`;

                db.all(staffQuery, (err, allStaff) => {
                    if (err) { console.error(err); return res.render('complaint_details', { complaint, staff: [], comments: comments || [] }); }

                    const complainantDept = complaint.user_department || ''; // fetched in modified SQL below

                    db.all(permQuery, [complaint.category, complainantDept], (err, rows) => {
                        let relevantStaffIds = new Set(rows ? rows.map(r => r.user_id) : []);

                        // Mark recommended staff
                        let sortedStaff = allStaff.map(s => {
                            return { ...s, recommended: relevantStaffIds.has(s.id) };
                        });

                        // Sort: Recommended first
                        sortedStaff.sort((a, b) => (b.recommended === a.recommended) ? 0 : b.recommended ? 1 : -1);

                        res.render('complaint_details', { complaint, staff: sortedStaff, comments: comments || [] });
                    });
                });
            } else {
                res.render('complaint_details', { complaint, staff: [], comments: comments || [] });
            }
        });
    });
});

// Resolve Complaint (With Note)
router.post('/resolve', isAuthenticated, hasRole(['admin', 'staff', 'hod']), (req, res) => {
    const { complaint_id, resolution_note } = req.body;
    const userId = req.session.user.id;

    db.serialize(() => {
        // 1. Update Status
        db.run("UPDATE complaints SET status = 'Resolved' WHERE id = ?", [complaint_id]);

        // 2. Add Resolution Note as Comment
        if (resolution_note) {
            db.run("INSERT INTO comments (complaint_id, user_id, text) VALUES (?, ?, ?)",
                [complaint_id, userId, `[RESOLUTION] ${resolution_note}`]);
        }

        // 3. Notify User (Optional: Email)
        res.redirect(`/complaints/${complaint_id}`);
    });
});

// Update Status Generic
router.post('/update-status', isAuthenticated, hasRole(['admin', 'staff', 'hod']), (req, res) => {
    const { complaint_id, status } = req.body;
    db.run("UPDATE complaints SET status = ? WHERE id = ?", [status, complaint_id], (err) => {
        // Notify User via Email
        // const emailService = require('../services/emailService');
        // ...
        res.redirect(`/complaints/${complaint_id}`);
    });
});

// Assign Complaint (Admin/HOD)
router.post('/assign', isAuthenticated, hasRole(['admin', 'hod']), (req, res) => {
    const { complaint_id, assigned_to } = req.body;
    db.run("UPDATE complaints SET assigned_to = ?, status = 'Assigned' WHERE id = ?", [assigned_to, complaint_id], (err) => {
        res.redirect(`/complaints/${complaint_id}`);
    });
});

module.exports = router;
