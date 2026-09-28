const express = require("express");

const User = require("../models/User");
const Song = require("../models/Song");

const {
    protect,
} = require("../middleware/authMiddleware");

const upload = require("../middleware/uploadMiddleware");

const router = express.Router();


// ===============================
// GET MY PROFILE
// LOGIN REQUIRED
// ===============================

router.get(
    "/profile",
    protect,
    async (req, res) => {
        try {
            const user = await User.findById(
                req.user.userId
            ).select("-password");

            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                });
            }

            res.json(user);
        } catch (error) {
            console.error(
                "Get profile error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to fetch profile",
            });
        }
    }
);


// ===============================
// UPDATE PROFILE
// LOGIN REQUIRED
// ===============================

router.put(
    "/profile",
    protect,
    upload.single("profilePicture"),
    async (req, res) => {
        try {
            const {
                username,
            } = req.body;

            const user = await User.findById(
                req.user.userId
            );

            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                });
            }


            // ===============================
            // UPDATE USERNAME
            // ===============================

            if (username?.trim()) {
                const existingUser =
                    await User.findOne({
                        username:
                            username.trim(),

                        _id: {
                            $ne:
                                req.user.userId,
                        },
                    });

                if (existingUser) {
                    return res.status(409).json({
                        message:
                            "Username already exists",
                    });
                }

                user.username =
                    username.trim();
            }


            // ===============================
            // UPDATE PROFILE PICTURE
            // CLOUDINARY
            // ===============================

            if (req.file) {
                console.log(
                    "Profile image uploaded:",
                    req.file.path
                );

                user.profilePicture =
                    req.file.path;
            }


            // ===============================
            // SAVE USER
            // ===============================

            await user.save();


            // ===============================
            // RESPONSE
            // ===============================

            res.json({
                message:
                    "Profile updated successfully 👤",

                user: {
                    id: user._id,
                    username:
                        user.username,

                    email:
                        user.email,

                    role:
                        user.role,

                    profilePicture:
                        user.profilePicture,
                },
            });
        } catch (error) {
            console.error(
                "Update profile error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to update profile",
            });
        }
    }
);


// ===============================
// GET MY UPLOADED SONGS
// LOGIN REQUIRED
// ===============================

router.get(
    "/my-songs",
    protect,
    async (req, res) => {
        try {
            const songs =
                await Song.find({
                    uploadedBy:
                        req.user.userId,
                })
                    .populate(
                        "uploadedBy",
                        "username profilePicture"
                    )
                    .sort({
                        createdAt: -1,
                    });

            res.json(songs);
        } catch (error) {
            console.error(
                "Get my songs error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to fetch your songs",
            });
        }
    }
);


module.exports = router;