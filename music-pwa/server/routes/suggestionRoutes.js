const express = require("express");
const crypto = require("crypto");

const Suggestion = require("../models/Suggestion");

const {
    protect,
    adminOnly,
} = require("../middleware/authMiddleware");

const router = express.Router();


// ===============================
// CREATE SUGGESTION
// PUBLIC
// ===============================

router.post("/", async (req, res) => {
    try {
        const {
            name,
            message,
        } = req.body;

        if (!message?.trim()) {
            return res.status(400).json({
                message:
                    "Suggestion is required",
            });
        }

        const deleteToken =
            crypto.randomBytes(32).toString("hex");

        const expiresAt =
            new Date(
                Date.now() +
                5 * 24 * 60 * 60 * 1000
            );

        const suggestion =
            await Suggestion.create({
                name:
                    name?.trim() ||
                    "Anonymous",

                message:
                    message.trim(),

                deleteToken,

                expiresAt,
            });

        res.status(201).json({
            message:
                "Suggestion submitted successfully 💡",

            suggestion: {
                _id: suggestion._id,
                name: suggestion.name,
                message: suggestion.message,
                createdAt:
                    suggestion.createdAt,
                expiresAt:
                    suggestion.expiresAt,
            },

            // Frontend ko is token ko securely
            // localStorage/cookie me save karna hoga
            deleteToken,
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message:
                "Failed to submit suggestion",
        });
    }
});


// ===============================
// GET ALL SUGGESTIONS
// PUBLIC
// ===============================

router.get("/", async (req, res) => {
    try {
        const suggestions =
            await Suggestion.find()
                .select(
                    "-deleteToken"
                )
                .sort({
                    createdAt: -1,
                });

        res.json(suggestions);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message:
                "Failed to fetch suggestions",
        });
    }
});


// ===============================
// DELETE OWN SUGGESTION
// PUBLIC
// ===============================

router.delete(
    "/:id",
    async (req, res) => {
        try {
            const {
                deleteToken,
            } = req.body;

            if (!deleteToken) {
                return res.status(401).json({
                    message:
                        "Delete token is required",
                });
            }

            const suggestion =
                await Suggestion.findById(
                    req.params.id
                );

            if (!suggestion) {
                return res.status(404).json({
                    message:
                        "Suggestion not found",
                });
            }

            if (
                suggestion.deleteToken !==
                deleteToken
            ) {
                return res.status(403).json({
                    message:
                        "You can only delete your own suggestion",
                });
            }

            await Suggestion.findByIdAndDelete(
                req.params.id
            );

            res.json({
                message:
                    "Suggestion deleted successfully 🗑️",
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to delete suggestion",
            });
        }
    }
);


// ===============================
// ADMIN DELETE SUGGESTION
// ADMIN ONLY
// ===============================

router.delete(
    "/admin/:id",
    protect,
    adminOnly,
    async (req, res) => {
        try {
            const suggestion =
                await Suggestion.findById(
                    req.params.id
                );

            if (!suggestion) {
                return res.status(404).json({
                    message:
                        "Suggestion not found",
                });
            }

            await Suggestion.findByIdAndDelete(
                req.params.id
            );

            res.json({
                message:
                    "Suggestion deleted by admin 🛡️",
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to delete suggestion",
            });
        }
    }
);


module.exports = router;



