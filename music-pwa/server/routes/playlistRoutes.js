const express = require("express");

const Playlist = require("../models/Playlist");
const Song = require("../models/User");

const {
    protect,
} = require("../middleware/authMiddleware");

const router = express.Router();


// ===============================
// CREATE PLAYLIST
// LOGIN REQUIRED
// ===============================

router.post(
    "/",
    protect,
    async (req, res) => {
        try {
            const {
                name,
                description,
            } = req.body;

            if (!name?.trim()) {
                return res.status(400).json({
                    message:
                        "Playlist name is required",
                });
            }

            const playlist =
                await Playlist.create({
                    name: name.trim(),
                    description:
                        description?.trim() || "",
                    owner: req.user.userId,
                });

            res.status(201).json({
                message:
                    "Playlist created successfully 🎵",
                playlist,
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to create playlist",
            });
        }
    }
);


// ===============================
// GET MY PLAYLISTS
// LOGIN REQUIRED
// ===============================

router.get(
    "/",
    protect,
    async (req, res) => {
        try {
            const playlists =
                await Playlist.find({
                    owner: req.user.userId,
                })
                    .populate(
                        "songs",
                        "title artist album coverUrl audioUrl"
                    )
                    .sort({
                        createdAt: -1,
                    });

            res.json(playlists);

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to fetch playlists",
            });
        }
    }
);


// ===============================
// GET SINGLE PLAYLIST
// LOGIN REQUIRED
// ===============================

router.get(
    "/:id",
    protect,
    async (req, res) => {
        try {
            const playlist =
                await Playlist.findOne({
                    _id: req.params.id,
                    owner: req.user.userId,
                }).populate(
                    "songs",
                    "title artist album genre coverUrl audioUrl plays likes"
                );

            if (!playlist) {
                return res.status(404).json({
                    message:
                        "Playlist not found",
                });
            }

            res.json(playlist);

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to fetch playlist",
            });
        }
    }
);


// ===============================
// ADD SONG TO PLAYLIST
// LOGIN REQUIRED
// ===============================

router.post(
    "/:id/songs/:songId",
    protect,
    async (req, res) => {
        try {
            const playlist =
                await Playlist.findOne({
                    _id: req.params.id,
                    owner: req.user.id,
                });

            if (!playlist) {
                return res.status(404).json({
                    message:
                        "Playlist not found",
                });
            }

            const alreadyExists =
                playlist.songs.some(
                    (songId) =>
                        songId.toString() ===
                        req.params.songId
                );

            if (alreadyExists) {
                return res.status(400).json({
                    message:
                        "Song is already in this playlist",
                });
            }

            playlist.songs.push(
                req.params.songId
            );

            await playlist.save();

            await playlist.populate({
                path: "songs",
            });

            res.status(200).json({
                message:
                    "Song added to playlist",
                playlist,
            });

        } catch (error) {
            console.error(
                "Add song to playlist error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to add song to playlist",
            });
        }
    }
);


// ===============================
// REMOVE SONG FROM PLAYLIST
// LOGIN REQUIRED
// ===============================

router.delete(
    "/:id/songs/:songId",
    protect,
    async (req, res) => {
        try {
            const playlist =
                await Playlist.findOne({
                    _id: req.params.id,
                    owner: req.user.userId,
                });

            if (!playlist) {
                return res.status(404).json({
                    message:
                        "Playlist not found",
                });
            }

            playlist.songs =
                playlist.songs.filter(
                    (id) =>
                        id.toString() !==
                        req.params.songId
                );

            await playlist.save();

            res.json({
                message:
                    "Song removed from playlist",
                playlist,
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to remove song",
            });
        }
    }
);


// ===============================
// DELETE PLAYLIST
// LOGIN REQUIRED
// ===============================

router.delete(
    "/:id",
    protect,
    async (req, res) => {
        try {
            const playlist =
                await Playlist.findOneAndDelete({
                    _id: req.params.id,
                    owner: req.user.userId,
                });

            if (!playlist) {
                return res.status(404).json({
                    message:
                        "Playlist not found",
                });
            }

            res.json({
                message:
                    "Playlist deleted successfully 🗑️",
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to delete playlist",
            });
        }
    }
);


module.exports = router;