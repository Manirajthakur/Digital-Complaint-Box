const db = require('../database/db');

exports.createNotification = (userId, message, link) => {
    db.run("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)",
        [userId, message, link],
        (err) => {
            if (err) console.error("Notification Error:", err);
        }
    );
};

exports.markAsRead = (notificationId) => {
    db.run("UPDATE notifications SET is_read = 1 WHERE id = ?", [notificationId]);
};

exports.getUserNotifications = (userId, cb) => {
    db.all("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20", [userId], cb);
};

exports.getUnreadCount = (userId, cb) => {
    db.get("SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0", [userId], (err, row) => {
        cb(err, row ? row.count : 0);
    });
};
