const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const {
    sendPasswordResetEmail,
} = require("../services/emailService");

const User = require("../models/User");

const router = express.Router();

// ==========================================
// SIGNUP
// ==========================================

router.post("/signup", async (req, res) => {
    try {
        const {
            username,
            email,
            password,
        } = req.body;

        if (
            !username ||
            !email ||
            !password
        ) {
            return res.status(400).json({
                message:
                    "All fields are required",
            });
        }

        const existingUser =
            await User.findOne({
                $or: [
                    {
                        email: email
                            .trim()
                            .toLowerCase(),
                    },
                    {
                        username:
                            username.trim(),
                    },
                ],
            });

        if (existingUser) {
            return res.status(409).json({
                message:
                    "Username or email already exists",
            });
        }

        const hashedPassword =
            await bcrypt.hash(
                password,
                10
            );

        const user =
            await User.create({
                username:
                    username.trim(),

                email: email
                    .trim()
                    .toLowerCase(),

                password:
                    hashedPassword,
            });

        res.status(201).json({
            message:
                "Account created successfully",

            user: {
                id: user._id,
                username:
                    user.username,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        console.error(
            "Signup error:",
            error
        );

        res.status(500).json({
            message:
                "Server error",
        });
    }
});

// ==========================================
// LOGIN
// ==========================================

router.post("/login", async (req, res) => {
    try {
        const {
            email,
            password,
        } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message:
                    "Email and password are required",
            });
        }

        const user =
            await User.findOne({
                email: email
                    .trim()
                    .toLowerCase(),
            });

        if (!user) {
            return res.status(401).json({
                message:
                    "Invalid email or password",
            });
        }

        const passwordMatch =
            await bcrypt.compare(
                password,
                user.password
            );

        if (!passwordMatch) {
            return res.status(401).json({
                message:
                    "Invalid email or password",
            });
        }

        const token =
            jwt.sign(
                {
                    userId:
                        user._id,

                    role:
                        user.role,
                },

                process.env.JWT_SECRET,

                {
                    expiresIn:
                        "7d",
                }
            );

        res.json({
            message:
                "Login successful",

            token,

            user: {
                id: user._id,
                username:
                    user.username,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        console.error(
            "Login error:",
            error
        );

        res.status(500).json({
            message:
                "Server error",
        });
    }
});

// ==========================================
// FORGOT PASSWORD
// ==========================================

router.post(
    "/forgot-password",
    async (req, res) => {
        try {
            const { email } =
                req.body;

            if (!email) {
                return res.status(400).json({
                    message:
                        "Email is required",
                });
            }

            const normalizedEmail =
                email
                    .trim()
                    .toLowerCase();

            const user =
                await User.findOne({
                    email:
                        normalizedEmail,
                });

            // Same response whether
            // account exists or not.
            if (!user) {
                return res.json({
                    message:
                        "If an account exists with this email, a password reset link has been sent.",
                });
            }

            // Generate secure random token
            const resetToken =
                crypto
                    .randomBytes(32)
                    .toString("hex");

            // Token expires in 15 minutes
            const resetTokenExpires =
                Date.now() +
                15 * 60 * 1000;

            user.resetPasswordToken =
                resetToken;

            user.resetPasswordExpires =
                resetTokenExpires;

            await user.save();

            // Reset URL
            const resetUrl =
                `http://localhost:5173/reset-password/${resetToken}`;

            // Send email
            await sendPasswordResetEmail(
                user.email,
                resetUrl
            );

            // Do NOT return token
            // or reset URL to frontend.
            res.json({
                message:
                    "If an account exists with this email, a password reset link has been sent.",
            });
        } catch (error) {
            console.error(
                "Forgot password error:",
                error
            );

            res.status(500).json({
                message:
                    "Unable to send password reset email",
            });
        }
    }
);

// ==========================================
// RESET PASSWORD
// ==========================================

router.post(
    "/reset-password/:token",
    async (req, res) => {
        try {
            const { token } =
                req.params;

            const { password } =
                req.body;

            if (!password) {
                return res.status(400).json({
                    message:
                        "New password is required",
                });
            }

            if (password.length < 6) {
                return res.status(400).json({
                    message:
                        "Password must be at least 6 characters",
                });
            }

            const user =
                await User.findOne({
                    resetPasswordToken:
                        token,

                    resetPasswordExpires: {
                        $gt: new Date(),
                    },
                });

            if (!user) {
                return res.status(400).json({
                    message:
                        "Invalid or expired password reset link",
                });
            }

            // Hash new password
            const hashedPassword =
                await bcrypt.hash(
                    password,
                    10
                );

            user.password =
                hashedPassword;

            // Delete reset token
            // so it cannot be reused
            user.resetPasswordToken =
                null;

            user.resetPasswordExpires =
                null;

            await user.save();

            res.json({
                message:
                    "Password reset successfully. You can now login.",
            });
        } catch (error) {
            console.error(
                "Reset password error:",
                error
            );

            res.status(500).json({
                message:
                    "Server error",
            });
        }
    }
);

module.exports = router;