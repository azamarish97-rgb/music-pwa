const express = require("express");

const RecentlyPlayed = require("../models/RecentlyPlayed");
const Song = require("../models/Song");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();


// ========================================
// POST - Add Recently Played
// ========================================
router.post("/", protect, async (req, res) => {
    try {
        const userId = req.user._id || req.user.id;
        const { songId } = req.body;

        if (!songId) {
            return res.status(400).json({
                message: "songId is required",
            });
        }

        const song = await Song.findById(songId);

        if (!song) {
            return res.status(404).json({
                message: "Song not found",
            });
        }

        // Agar same song pehle se hai
        // to purani entry delete kar do
        await RecentlyPlayed.deleteOne({
            user: userId,
            song: songId,
        });

        // Latest play ko save karo
        const recentlyPlayed =
            await RecentlyPlayed.create({
                user: userId,
                song: songId,
                playedAt: new Date(),
            });

        return res.status(201).json({
            message: "Song added to recently played",
            recentlyPlayed,
        });

    } catch (error) {
        console.error(
            "Recently Played POST Error:",
            error
        );

        return res.status(500).json({
            message: "Failed to add recently played",
        });
    }
});


// ========================================
// GET - Recently Played
// ========================================
router.get("/", protect, async (req, res) => {
    try {
        const userId = req.user._id || req.user.id;

        const recentlyPlayed =
            await RecentlyPlayed.find({
                user: userId,
            })
                .sort({
                    playedAt: -1,
                })
                .limit(50)
                .populate("song");

        return res.status(200).json(
            recentlyPlayed
        );

    } catch (error) {
        console.error(
            "Recently Played GET Error:",
            error
        );

        return res.status(500).json({
            message: "Failed to load recently played",
        });
    }
});


// ========================================
// DELETE - Clear Recently Played
// ========================================
router.delete("/", protect, async (req, res) => {
    try {
        const userId = req.user._id || req.user.id;

        await RecentlyPlayed.deleteMany({
            user: userId,
        });

        return res.status(200).json({
            message: "Recently played cleared",
        });

    } catch (error) {
        console.error(
            "Recently Played DELETE Error:",
            error
        );

        return res.status(500).json({
            message: "Failed to clear recently played",
        });
    }
});


module.exports = router;