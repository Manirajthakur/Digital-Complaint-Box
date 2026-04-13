const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../database/db');

// Register GET
router.get('/register', (req, res) => {
    db.all("SELECT * FROM departments ORDER BY name ASC", (err, departments) => {
        res.render('register', { error: null, departments: departments || [] });
    });
});

// Register POST
router.post('/register', (req, res) => {
    const { name, email, password } = req.body;
    const role = 'guest';
    const crypto = require('crypto');
    const emailService = require('../services/emailService');

    const hashedPassword = bcrypt.hashSync(password, 10);
    const verificationToken = crypto.randomBytes(20).toString('hex');
    const verificationExpiry = Date.now() + 24 * 3600000; // 24 hours

    // Start email verification process
    db.run("INSERT INTO users (name, email, password, role, email_verified, verification_token, verification_token_expiry) VALUES (?, ?, ?, ?, 0, ?, ?)",
        [name, email, hashedPassword, role, verificationToken, verificationExpiry], function (err) {
            if (err) {
                console.error("Register Error:", err);
                return res.render('register', { error: 'Registration failed. Email might be already used.' });
            }

            // Send Email
            const verifyLink = `http://${req.headers.host}/auth/verify-email/${verificationToken}`;
            const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
                <div style="text-align: center; border-bottom: 1px solid #e0e0e0; padding-bottom: 10px; margin-bottom: 20px;">
                    <h2 style="color: #4338ca; margin: 0;">PCCOE Complaint System</h2>
                </div>
                <p style="color: #333; font-size: 16px;">Hello ${name},</p>
                <p style="color: #555; font-size: 15px; line-height: 1.5;">Thank you for registering. Please verify your email address to activate your account.</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${verifyLink}" style="background-color: #4338ca; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">Verify Email</a>
                </div>
                <p style="color: #777; font-size: 13px;">This link will expire in 24 hours.</p>
                <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;">
                <p style="color: #999; font-size: 12px; text-align: center;">&copy; ${new Date().getFullYear()} PCCOE. All rights reserved.</p>
            </div>
            `;

            emailService.sendEmail(email, 'Verify Your Email', html)
                .catch(err => console.error("Failed to send verification email after registration:", err));

            res.redirect('/auth/login?registered=true');
        });
});

// Verify Email GET
router.get('/verify-email/:token', (req, res) => {
    db.get("SELECT * FROM users WHERE verification_token = ? AND verification_token_expiry > ?", [req.params.token, Date.now()], (err, user) => {
        if (!user) {
            return res.render('login', { error: 'Verification link is invalid or has expired.', success: null });
        }

        db.run("UPDATE users SET email_verified = 1, verification_token = NULL, verification_token_expiry = NULL WHERE id = ?", [user.id], (err) => {
            if (err) {
                return res.render('login', { error: 'Verification failed due to server error.', success: null });
            }
            res.render('login', { success: 'Email verified successfully! You can now login.', error: null });
        });
    });
});

// Resend Verification GET
router.get('/resend-verification', (req, res) => {
    res.render('resend_verification', { error: null, success: null });
});

// Resend Verification POST
router.post('/resend-verification', (req, res) => {
    const { email } = req.body;
    const crypto = require('crypto');
    const emailService = require('../services/emailService');

    db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
        if (err || !user) {
            // Security: Don't reveal if user exists, but here we can just say "If account exists..."
            return res.render('resend_verification', { error: null, success: 'If an unverified account exists with this email, a verification link has been sent.' });
        }

        if (user.email_verified === 1) {
            return res.render('login', { success: 'Your email is already verified. Please login.', error: null });
        }

        // Reuse existing token if valid, otherwise generate new
        let verificationToken = user.verification_token;
        let verificationExpiry = user.verification_token_expiry;

        // If no token or expired, generate new
        if (!verificationToken || verificationExpiry < Date.now()) {
            verificationToken = crypto.randomBytes(20).toString('hex');
            verificationExpiry = Date.now() + 24 * 3600000; // 24 hours

            db.run("UPDATE users SET verification_token = ?, verification_token_expiry = ? WHERE id = ?",
                [verificationToken, verificationExpiry, user.id]);
        }

        // Send Email
        const verifyLink = `http://${req.headers.host}/auth/verify-email/${verificationToken}`;
        const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
            <div style="text-align: center; border-bottom: 1px solid #e0e0e0; padding-bottom: 10px; margin-bottom: 20px;">
                <h2 style="color: #4338ca; margin: 0;">PCCOE Complaint System</h2>
            </div>
            <p style="color: #333; font-size: 16px;">Hello ${user.name},</p>
            <p style="color: #555; font-size: 15px; line-height: 1.5;">You requested a new verification link. Please verify your email address to activate your account.</p>
            <div style="text-align: center; margin: 30px 0;">
                <a href="${verifyLink}" style="background-color: #4338ca; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">Verify Email</a>
            </div>
            <p style="color: #777; font-size: 13px;">This link will expire in 24 hours.</p>
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;">
            <p style="color: #999; font-size: 12px; text-align: center;">&copy; ${new Date().getFullYear()} PCCOE. All rights reserved.</p>
        </div>
        `;

        emailService.sendEmail(email, 'Verify Your Email (Resend)', html)
            .then((emailSent) => {
                if (emailSent) {
                    res.render('resend_verification', { error: null, success: 'Verification link sent! Please check your email.' });
                } else {
                    res.render('resend_verification', { error: 'Failed to send verification email. Please try again later.', success: null });
                }
            })
            .catch((err) => {
                console.error("Resend email failed:", err);
                res.render('resend_verification', { error: 'Failed to send verification email. Please try again later.', success: null });
            });
    });
});

// Login GET
router.get('/login', (req, res) => {
    let successMsg = null;
    if (req.query.registered) {
        successMsg = 'Registration successful! Please check your email to verify your account.';
    }
    res.render('login', { error: null, success: successMsg });
});

// Login POST
router.post('/login', (req, res) => {
    const { email, password } = req.body;

    db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
        if (err || !user) {
            return res.render('login', { error: 'Invalid credentials.', success: null });
        }

        if (user.status === 'blocked') {
            return res.render('login', { error: 'Your account has been blocked. Contact admin.', success: null });
        }

        // Verification check
        if (user.email_verified === 0) {
            return res.render('login', { error: 'Please verify your email address before logging in.', success: null });
        }

        if (bcrypt.compareSync(password, user.password)) {
            req.session.user = {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            };
            return res.redirect('/dashboard');
        } else {
            return res.render('login', { error: 'Invalid credentials.', success: null });
        }
    });
});

// Logout
router.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Error destroying session:', err);
            return res.redirect('/dashboard');
        }
        res.clearCookie('connect.sid');
        res.redirect('/');
    });
});

// Forgot Password GET
router.get('/forgot-password', (req, res) => {
    res.render('forgot_password', { error: null, success: null });
});

// Forgot Password POST
router.post('/forgot-password', (req, res) => {
    const { email } = req.body;
    const crypto = require('crypto');
    const emailService = require('../services/emailService');

    const token = crypto.randomBytes(20).toString('hex');
    const expiry = Date.now() + 3600000; // 1 hour

    db.run("UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE email = ?", [token, expiry, email], function (err) {
        if (err || this.changes === 0) {
            // Don't reveal if user exists
            return res.render('forgot_password', { error: null, success: 'If that email exists, a reset link has been sent.' });
        }

        const resetLink = `http://${req.headers.host}/auth/reset-password/${token}`;
        console.log("==================================================================");
        console.log("PASSWORD RESET LINK (Use this if email is blocked):");
        console.log(resetLink);
        console.log("==================================================================");

        const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
            <div style="text-align: center; border-bottom: 1px solid #e0e0e0; padding-bottom: 10px; margin-bottom: 20px;">
                <h2 style="color: #4338ca; margin: 0;">PCCOE Complaint System</h2>
            </div>
            <p style="color: #333; font-size: 16px;">Hello,</p>
            <p style="color: #555; font-size: 15px; line-height: 1.5;">Since you initiated the request, We received a request to reset your password for your PCCOE CMS account. If you didn't make this request, you can safely ignore this email.</p>
            <div style="text-align: center; margin: 30px 0;">
                <a href="${resetLink}" style="background-color: #4338ca; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">Reset Password</a>
            </div>
            <p style="color: #777; font-size: 13px;">This link will expire in 1 hour.</p>
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;">
            <p style="color: #999; font-size: 12px; text-align: center;">&copy; ${new Date().getFullYear()} PCCOE. All rights reserved.</p>
        </div>
        `;

        emailService.sendEmail(email, 'Password Reset Request', html);
        res.render('forgot_password', { error: null, success: 'If that email exists, a reset link has been sent.' });
    });
});

// Reset Password GET
router.get('/reset-password/:token', (req, res) => {
    db.get("SELECT * FROM users WHERE reset_token = ? AND reset_token_expiry > ?", [req.params.token, Date.now()], (err, user) => {
        if (!user) {
            return res.render('login', { error: 'Password reset token is invalid or has expired.', success: null });
        }
        res.render('reset_password', { token: req.params.token, error: null });
    });
});

// Reset Password POST
router.post('/reset-password/:token', (req, res) => {
    const { password } = req.body;
    db.get("SELECT * FROM users WHERE reset_token = ? AND reset_token_expiry > ?", [req.params.token, Date.now()], (err, user) => {
        if (!user) {
            return res.render('login', { error: 'Password reset token is invalid or has expired.', success: null });
        }

        const hashedPassword = bcrypt.hashSync(password, 10);
        db.run("UPDATE users SET password = ?, reset_token = NULL, reset_token_expiry = NULL WHERE id = ?", [hashedPassword, user.id], (err) => {
            res.render('login', { success: 'Password has been reset! Please login.', error: null });
        });
    });
});

module.exports = router;
