const nodemailer = require('nodemailer');
const db = require('../database/db');

async function getTransporter() {
    return new Promise((resolve, reject) => {
        db.all("SELECT * FROM settings", (err, rows) => {
            if (err) return reject(err);

            const settings = {};
            rows.forEach(row => settings[row.key] = row.value);

            // If no settings, create null transporter or return error
            if (!settings.smtp_host) return resolve(null);

            console.log(`[Email Debug] Configuring SMTP: Host=${settings.smtp_host}, Port=${settings.smtp_port || 587}, User=${settings.smtp_user}, Secure=${parseInt(settings.smtp_port) === 465}`);

            // Sanitize password (remove spaces)
            const cleanPass = settings.smtp_pass ? settings.smtp_pass.replace(/\s+/g, '') : '';

            const transporter = nodemailer.createTransport({
                host: settings.smtp_host,
                port: parseInt(settings.smtp_port) || 587,
                secure: parseInt(settings.smtp_port) === 465, // true for 465, false for other ports
                auth: {
                    user: settings.smtp_user,
                    pass: cleanPass
                }
            });
            resolve({ transporter, from: settings.smtp_from });
        });
    });
}

exports.sendEmail = async (to, subject, html) => {
    try {
        console.log(`[Email Debug] Attempting to send email to ${to}...`);
        const config = await getTransporter();
        if (!config || !config.transporter) {
            console.error("[Email Debug] Error: SMTP settings are missing or incomplete in the database.");
            return false;
        }

        // Create a promise that rejects in 10 seconds
        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Email sending timed out')), 10000);
        });

        const sendPromise = config.transporter.sendMail({
            from: config.from || 'noreply@pccoe.edu.in',
            to: to,
            subject: subject,
            html: html
        });

        const info = await Promise.race([sendPromise, timeoutPromise]);

        console.log("[Email Debug] Success! Email sent ID: " + info.messageId);
        return true;
    } catch (error) {
        console.error("[Email Debug] FAILED to send email.");
        console.error("Error Details:", error);
        return false;
    }
};
exports.verifyConnection = async (customSettings = null) => {
    try {
        let transporter;

        if (customSettings) {
            console.log(`[Email Debug] Testing Custom Settings: Host=${customSettings.smtp_host}`);
            // Sanitize password (remove spaces if copied directly from Google)
            const cleanPass = customSettings.smtp_pass ? customSettings.smtp_pass.replace(/\s+/g, '') : '';

            transporter = nodemailer.createTransport({
                host: customSettings.smtp_host,
                port: parseInt(customSettings.smtp_port) || 587,
                secure: parseInt(customSettings.smtp_port) === 465,
                auth: {
                    user: customSettings.smtp_user,
                    pass: cleanPass
                }
            });
        } else {
            const config = await getTransporter();
            if (!config) throw new Error("No configuration found");
            transporter = config.transporter;
        }

        await transporter.verify();
        console.log("[Email Debug] SMTP Connection Verified Successfully!");
        return { success: true, message: "Connection successful!" };
    } catch (error) {
        console.error("[Email Debug] SMTP Verification Failed:", error);
        return { success: false, message: error.message };
    }
};
