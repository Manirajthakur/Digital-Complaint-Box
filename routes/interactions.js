const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { isAuthenticated } = require('../middleware/authMiddleware');
const notificationService = require('../services/notificationService');

// Post Comment (Complaints)
router.post('/comments', isAuthenticated, (req, res) => {
    const { complaint_id, text } = req.body;
    const userId = req.session.user.id;

    db.run("INSERT INTO comments (complaint_id, user_id, text) VALUES (?, ?, ?)", [complaint_id, userId, text], function (err) {
        if (!err) {
            // Notify Complaint Owner if comment is from someone else
            db.get("SELECT user_id FROM complaints WHERE id = ?", [complaint_id], (err, complaint) => {
                if (complaint && complaint.user_id !== userId) {
                    notificationService.createNotification(complaint.user_id, `New comment on complaint #${complaint_id}`, `/complaints/${complaint_id}`);
                }
            });
        }
        res.redirect(`/complaints/${complaint_id}`);
    });
});

// Post Comment (Suggestions)
router.post('/suggestion-comments', isAuthenticated, (req, res) => {
    const { suggestion_id, text } = req.body;
    const userId = req.session.user.id;

    db.run("INSERT INTO suggestion_comments (suggestion_id, user_id, text) VALUES (?, ?, ?)", [suggestion_id, userId, text], function (err) {
        if (!err) {
            // Notify Suggestion Owner if comment is from someone else
            db.get("SELECT user_id FROM suggestions WHERE id = ?", [suggestion_id], (err, suggestion) => {
                const notificationService = require('../services/notificationService');
                if (suggestion && suggestion.user_id !== userId) {
                    notificationService.createNotification(suggestion.user_id, `New comment on suggestion #${suggestion_id}`, `/suggestions/${suggestion_id}`);
                }
            });
        }
        res.redirect(`/suggestions/${suggestion_id}`);
    });
});

// Submit Feedback (Rating)
router.post('/feedback', isAuthenticated, (req, res) => {
    const { complaint_id, rating, feedback_text } = req.body;

    db.run("UPDATE complaints SET rating = ?, feedback = ?, status = 'Closed' WHERE id = ?", [rating, feedback_text, complaint_id], (err) => {
        res.redirect(`/complaints/${complaint_id}`);
    });
});

// Notifications JSON API (for polling if needed)
router.get('/notifications/json', isAuthenticated, (req, res) => {
    notificationService.getUserNotifications(req.session.user.id, (err, notifications) => {
        res.json(notifications);
    });
});

// Mark all as read
router.post('/notifications/mark-read', isAuthenticated, (req, res) => {
    db.run("UPDATE notifications SET is_read = 1 WHERE user_id = ?", [req.session.user.id], () => {
        res.json({ success: true });
    });
});

module.exports = router;
