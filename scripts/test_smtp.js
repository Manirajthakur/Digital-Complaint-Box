const emailService = require('../services/emailService');
const db = require('../database/db');

async function testSMTP() {
    console.log("--- Testing SMTP Configuration ---");

    // 1. Check if settings exist
    db.all("SELECT * FROM settings WHERE key LIKE 'smtp_%'", async (err, rows) => {
        if (err) {
            console.error("Database Error:", err);
            return;
        }

        console.log("Current Settings in DB:");
        if (rows.length === 0) {
            console.error("NO SMTP SETTINGS FOUND in 'settings' table.");
            return;
        }

        rows.forEach(r => {
            if (r.key === 'smtp_pass') console.log(`  ${r.key}: [REDACTED]`);
            else console.log(`  ${r.key}: ${r.value}`);
        });

        // 2. Verify Connection
        console.log("\n--- Verifying SMTP Connection ---");
        try {
            const verification = await emailService.verifyConnection();
            if (verification.success) {
                console.log("✅ SMTP Connection Successful!");
            } else {
                console.error("❌ SMTP Connection Failed:", verification.message);
                // Don't try sending if connection fails
                return;
            }

            // 3. Send Test Email
            const testEmail = 'manirajthakur3@gmail.com';
            console.log(`\n--- Sending Test Email to ${testEmail} ---`);
            const sent = await emailService.sendEmail(testEmail, 'SMTP Test', '<h1>It Works!</h1><p>Your SMTP configuration is correct.</p>');

            if (sent) {
                console.log("✅ Test Email Sent Successfully!");
            } else {
                console.error("❌ Failed to send test email (check previous logs for details).");
            }

        } catch (e) {
            console.error("Error during test:", e);
        }
    });
}

testSMTP();
