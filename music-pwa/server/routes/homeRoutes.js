const express = require("express");

const Song = require("../models/Song");
const Poster = require("../models/Poster");
const VideoPoster = require("../models/VideoPoster");

const router = express.Router();

// ===============================
// HOME DATA
// PUBLIC
// ===============================

router.get("/", async (req, res) => {
    try {
        // =========================
        // FEATURED
        // =========================

        const featured =
            await Song.find({
                featured: true,
            })
                .populate(
                    "uploadedBy",
                    "username profilePicture"
                )
                .sort({
                    createdAt: -1,
                })
                .limit(10);

        // =========================
        // TRENDING
        // =========================

        const trending =
            await Song.find({
                trending: true,
            })
                .populate(
                    "uploadedBy",
                    "username profilePicture"
                )
                .sort({
                    plays: -1,
                    likes: -1,
                    createdAt: -1,
                })
                .limit(10);

        // =========================
        // NEW RELEASES
        // =========================

        const newReleases =
            await Song.find()
                .populate(
                    "uploadedBy",
                    "username profilePicture"
                )
                .sort({
                    createdAt: -1,
                })
                .limit(20);

        // =========================
        // FEATURED POSTERS
        // =========================

        const posters =
            await Poster.find({
                active: true,
            })
                .sort({
                    order: 1,
                    createdAt: -1,
                })
                .limit(10);

        // =========================
        // VIDEO POSTERS
        // =========================

        const videoPosters =
            await VideoPoster.find({
                active: true,
            })
                .sort({
                    order: 1,
                    createdAt: -1,
                })
                .limit(20);

        // =========================
        // RESPONSE
        // =========================

        res.json({
            featured,
            trending,
            newReleases,
            posters,
            videoPosters,
        });
    } catch (error) {
        console.error(
            "Home API error:",
            error
        );

        res.status(500).json({
            message:
                "Failed to load home data",
        });
    }
});

module.exports = router;