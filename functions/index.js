const { onRequest } = require("firebase-functions/v2/https");
const { getFirestore } = require("firebase-admin/firestore");
const { initializeApp } = require("firebase-admin/app");
const { Resend } = require("resend");

// Initialize the Firebase Admin connection to your database
initializeApp();
const db = getFirestore();

// Initialize the Resend mail engine with your secret key
// ⚠️ replace 'YOUR_RESEND_API_KEY_HERE' with your real re_... key
const resend = new Resend("re_7T8bFbEz_2Ynd8yhboZeQe1eUhdfT5TnN");

/**
 * HTTP Function: sendEmailVerificationCode
 * Triggers from your signup page, generates a 6-digit PIN, writes to Firestore, and emails the user.
 */
exports.sendEmailVerificationCode = onRequest({ cors: true }, async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: "Email target is required." });
        }

        // 1. Generate a secure, random 6-digit numeric PIN
        const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();

        // 2. Define expiration parameters (PIN stays active for 15 minutes)
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + 15);

        // 3. Write or overwrite the pending verification block inside Firestore
        await db.collection("pendingVerifications").doc(email.toLowerCase().trim()).set({
            code: verificationCode,
            expiresAt: expiresAt,
            attempts: 0 // Track wrong guesses to prevent brute forcing later
        });

        // 4. Dispatch the verification email using Resend
        // NOTE: Since you are on Resend's free tier without a custom domain, 
        // you MUST send "from" onboarding@resend.dev and can only test with your OWN registered email.
        await resend.emails.send({
            from: "Lodgemate Auth <onboarding@resend.dev>",
            to: email,
            subject: `${verificationCode} is your Lodgemate authentication code`,
            html: `
                <div style="font-family: sans-serif; padding: 20px; max-width: 400px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px;">
                    <h2 style="color: #1e293b; margin-bottom: 5px;">Verify your email</h2>
                    <p style="color: #64748b; font-size: 14px;">Use the following 6-digit code to complete your Lodgemate sign-up. This code expires in 15 minutes.</p>
                    <div style="background-color: #f1f5f9; padding: 15px; border-radius: 8px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 4px; color: #4f46e5; margin: 20px 0;">
                        ${verificationCode}
                    </div>
                    <p style="color: #94a3b8; font-size: 12px; margin-top: 20px;">If you did not request this, you can safely ignore this email.</p>
                </div>
            `
        });

        console.log(`Verification code successfully routed to: ${email}`);
        return res.status(200).json({ message: "Verification PIN code successfully dispatched." });

    } catch (error) {
        console.error("Cloud Function Error:", error);
        return res.status(500).json({ error: error.message });
    }
});