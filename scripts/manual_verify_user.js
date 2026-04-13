const db = require('../database/db');

const emailToVerify = 'manirajthakur3@gmail.com';

db.serialize(() => {
    db.run("UPDATE users SET email_verified = 1 WHERE email = ?", [emailToVerify], function (err) {
        if (err) {
            console.error("Error verifying email:", err);
        } else if (this.changes > 0) {
            console.log(`Successfully manually verified user: ${emailToVerify}`);
        } else {
            console.log(`User not found: ${emailToVerify}`);
        }
    });
});
