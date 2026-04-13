const request = require('express'); // We might not need express, but to make requests we need something.
// Actually, let's just use the db directly to simulate the verification flow and check state.
// Since I cannot easily make HTTP requests to a running server (I would need to start it and keep it running), 
// I will verify by unit testing the logic if possible, or just starting the server in background.

// Let's try to mock the flow:
// 1. Manually insert a user with verify token (simulating register) while mocking email service?
// No, I want to test the actual route logic.

// Plan:
// 1. Start server in background.
// 2. Use fetch (available in node 18+) to hit the register endpoint.
// 3. Check DB for user and token.
// 4. Hit verify endpoint.
// 5. Check DB for verified status.

const http = require('http');
const fs = require('fs');
const path = require('path');
const db = require('../database/db');
// server import removed

// Since server.js likely starts the server, I might need to spawn it as a child process.
const { spawn } = require('child_process');

async function testVerification() {
    console.log("Starting server...");
    const serverProcess = spawn('node', ['server.js'], { stdio: 'inherit' });

    // Wait for server to start
    await new Promise(resolve => setTimeout(resolve, 3000));

    try {
        const email = `test_verify_${Date.now()}@example.com`;
        const password = 'password123';
        // 1. Register
        console.log(`Registering user ${email}...`);

        // We need to send form data.
        const postData = new URLSearchParams({
            name: 'Test Verify User',
            email: email,
            password: password
        }).toString();

        const registerReq = await fetch('http://localhost:3000/auth/register', {
            method: 'POST',
            body: postData,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            redirect: 'manual'
        });

        console.log(`Register status: ${registerReq.status}`);
        // Expect 302 redirect

        // 2. Check DB
        console.log("Checking database...");
        db.get("SELECT * FROM users WHERE email = ?", [email], async (err, user) => {
            if (err) { console.error(err); process.exit(1); }
            if (!user) { console.error("User not found in DB!"); process.exit(1); }

            console.log("User found:", user.email);
            console.log("Email Verified:", user.email_verified);
            console.log("Token:", user.verification_token);

            if (user.email_verified !== 0) {
                console.error("FAIL: User should be unverified initially.");
            }
            if (!user.verification_token) {
                console.error("FAIL: No verification token generated.");
            }

            // 3. Verify
            const verifyUrl = `http://localhost:3000/auth/verify-email/${user.verification_token}`;
            console.log(`Verifying via ${verifyUrl}...`);
            const verifyReq = await fetch(verifyUrl);
            console.log(`Verify status: ${verifyReq.status}`);

            // 4. Check DB again
            db.get("SELECT * FROM users WHERE email = ?", [email], (err, verifiedUser) => {
                if (verifiedUser.email_verified === 1) {
                    console.log("SUCCESS: User verified!");
                } else {
                    console.error("FAIL: User not verified after visiting link.");
                }

                // Cleanup
                serverProcess.kill();
                process.exit(0);
            });
        });

    } catch (e) {
        console.error("Test failed:", e);
        serverProcess.kill();
        process.exit(1);
    }
}

testVerification();
