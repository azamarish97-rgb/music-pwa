const express = require("express");

const Queue = require("../models/Queue");
const Song = require("../models/User");

const {
    protect,
} = require("../middleware/authMiddleware");

const router = express.Router();


// ===============================
// GET MY QUEUE
// LOGIN REQUIRED
// ===============================

router.get(
    "/",
    protect,
    async (req, res) => {
        try {
            let queue =
                await Queue.findOne({
                    user: req.user.userId,
                }).populate(
                    "songs",
                    "title artist album coverUrl audioUrl plays likes"
                );

            if (!queue) {
                queue =
                    await Queue.create({
                        user:
                            req.user.userId,
                        songs: [],
                        currentIndex: 0,
                    });
            }

            res.json(queue);

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to fetch queue",
            });
        }
    }
);


// ===============================
// REPLACE QUEUE
// LOGIN REQUIRED
// ===============================

router.put(
    "/",
    protect,
    async (req, res) => {
        try {
            const {
                songs,
                currentIndex,
                repeatMode,
                shuffle,
            } = req.body;

            if (!Array.isArray(songs)) {
                return res.status(400).json({
                    message:
                        "Songs must be an array",
                });
            }

            const validSongs =
                await Song.find({
                    _id: {
                        $in: songs,
                    },
                }).select("_id");

            const validIds =
                new Set(
                    validSongs.map(
                        (song) =>
                            song._id.toString()
                    )
                );

            const filteredSongs =
                songs.filter((id) =>
                    validIds.has(
                        id.toString()
                    )
                );

            const queue =
                await Queue.findOneAndUpdate(
                    {
                        user:
                            req.user.userId,
                    },
                    {
                        songs:
                            filteredSongs,
                        currentIndex:
                            Number.isInteger(
                                currentIndex
                            )
                                ? currentIndex
                                : 0,
                        repeatMode:
                            [
                                "off",
                                "one",
                                "all",
                            ].includes(
                                repeatMode
                            )
                                ? repeatMode
                                : "off",
                        shuffle:
                            Boolean(shuffle),
                    },
                    {
                        new: true,
                        upsert: true,
                        setDefaultsOnInsert:
                            true,
                    }
                ).populate(
                    "songs",
                    "title artist album coverUrl audioUrl plays likes"
                );

            res.json({
                message:
                    "Queue updated successfully 🎧",
                queue,
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to update queue",
            });
        }
    }
);


// ===============================
// CLEAR QUEUE
// LOGIN REQUIRED
// ===============================

router.delete(
    "/",
    protect,
    async (req, res) => {
        try {
            const queue =
                await Queue.findOneAndUpdate(
                    {
                        user:
                            req.user.userId,
                    },
                    {
                        songs: [],
                        currentIndex: 0,
                    },
                    {
                        new: true,
                    }
                );

            if (!queue) {
                return res.json({
                    message:
                        "Queue already empty",
                });
            }

            res.json({
                message:
                    "Queue cleared successfully 🗑️",
                queue,
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to clear queue",
            });
        }
    }
);


module.exports = router;


