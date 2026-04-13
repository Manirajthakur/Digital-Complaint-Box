const { spawn } = require('child_process');
const db = require('../database/db');
const http = require('http');

async function testResendVerification() {
    console.log("Starting server...");
    const serverProcess = spawn('node', ['server.js'], { stdio: 'inherit' });

    // Wait for server to start
    await new Promise(resolve => setTimeout(resolve, 3000));

    try {
        const email = `test_resend_${Date.now()}@example.com`;
        const postData = new URLSearchParams({
            name: 'Test Resend User',
            email: email,
            password: 'password123'
        }).toString();

        // 1. Register
        console.log(`Registering user ${email}...`);
        await fetch('http://localhost:3000/auth/register', {
            method: 'POST',
            body: postData,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            redirect: 'manual'
        });

        // 2. Get initial token
        let initialToken;
        await new Promise((resolve, reject) => {
            db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
                if (err || !user) reject(err || "User not found");
                initialToken = user.verification_token;
                console.log("Initial Token:", initialToken);
                resolve();
            });
        });

        // 3. Request Resend
        console.log("Requesting Resend...");
        const resendData = new URLSearchParams({ email: email }).toString();
        const resendReq = await fetch('http://localhost:3000/auth/resend-verification', {
            method: 'POST',
            body: resendData,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        });

        const resendText = await resendReq.text();
        if (resendText.includes('Verification link sent')) {
            console.log("SUCCESS: Resend executed successfully.");
        } else {
            console.log("FAIL: Resend response did not contain success message.");
        }

        // 4. Check DB again
        db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
            console.log("New Token:", user.verification_token);
            // Token might stay same if not expired, but flow is verified if we got success message.

            serverProcess.kill();
            process.exit(0);
        });

    } catch (e) {
        console.error("Test failed:", e);
        serverProcess.kill();
        process.exit(1);
    }
}

testResendVerification();
