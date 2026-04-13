const db = require('../database/db');

db.serialize(() => {
    // Add verification_token column
    db.run("ALTER TABLE users ADD COLUMN verification_token VARCHAR(100) NULL", (err) => {
        if (err) {
            if (err.message.includes('duplicate column name')) {
                console.log('Column verification_token already exists.');
            } else {
                console.error('Error adding verification_token:', err.message);
            }
        } else {
            console.log('Added verification_token column.');
        }
    });

    // Add verification_token_expiry column
    db.run("ALTER TABLE users ADD COLUMN verification_token_expiry DATETIME NULL", (err) => {
        if (err) {
            if (err.message.includes('duplicate column name')) {
                console.log('Column verification_token_expiry already exists.');
            } else {
                console.error('Error adding verification_token_expiry:', err.message);
            }
        } else {
            console.log('Added verification_token_expiry column.');
        }
    });
});
