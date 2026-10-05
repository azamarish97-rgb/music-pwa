const nodemailer = require("nodemailer");

const transporter =
    nodemailer.createTransport({
        service: "gmail",

        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });

const sendPasswordResetEmail = async (
    email,
    resetUrl
) => {
    await transporter.sendMail({
        from: `"Music PWA" <${process.env.EMAIL_USER}>`,
        to: email,

        subject:
            "Reset Your Music PWA Password",

        html: `
            <div style="
                font-family: Arial, sans-serif;
                max-width: 600px;
                margin: auto;
                padding: 30px;
                background: #09090b;
                color: white;
                border-radius: 16px;
            ">

                <h1 style="
                    margin-bottom: 10px;
                ">
                    🎵 Music PWA
                </h1>

                <h2>
                    Reset Your Password
                </h2>

                <p style="
                    color: #a1a1aa;
                    line-height: 1.6;
                ">
                    We received a request to
                    reset your Music PWA password.
                </p>

                <p style="
                    color: #a1a1aa;
                    line-height: 1.6;
                ">
                    Click the button below to
                    create a new password.
                </p>

                <a
                    href="${resetUrl}"
                    style="
                        display: inline-block;
                        margin-top: 15px;
                        padding: 12px 22px;
                        background: white;
                        color: black;
                        text-decoration: none;
                        border-radius: 10px;
                        font-weight: bold;
                    "
                >
                    Reset Password
                </a>

                <p style="
                    margin-top: 25px;
                    color: #71717a;
                    font-size: 13px;
                    line-height: 1.5;
                ">
                    This link will expire in
                    15 minutes.
                </p>

                <p style="
                    color: #52525b;
                    font-size: 12px;
                ">
                    If you did not request a
                    password reset, you can safely
                    ignore this email.
                </p>

            </div>
        `,
    });
};

module.exports = {
    sendPasswordResetEmail,
};