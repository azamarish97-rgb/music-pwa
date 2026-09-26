const express = require("express");
const bcrypt = require("bcryptjs");

const Poster = require("../models/Poster");
const User = require("../models/User");
const Song = require("../models/Song");

const upload = require("../middleware/uploadMiddleware");

const {
    protect,
    adminOnly,
} = require("../middleware/authMiddleware");

const router = express.Router();


// ===============================
// GET ALL USERS
// ===============================

router.get(
    "/users",
    protect,
    adminOnly,
    async (req, res) => {
        try {
            const users = await User.find()
                .select("-password")
                .sort({ createdAt: -1 });

            res.json(users);
        } catch (error) {
            console.error(error);

            res.status(500).json({
                message: "Failed to fetch users",
            });
        }
    }
);


// ===============================
// GET ALL SONGS
// ===============================

router.get(
    "/songs",
    protect,
    adminOnly,
    async (req, res) => {
        try {
            const songs = await Song.find()
                .populate(
                    "uploadedBy",
                    "username email profilePicture"
                )
                .sort({ createdAt: -1 });

            res.json(songs);
        } catch (error) {
            console.error(
                "Admin songs error:",
                error
            );

            res.status(500).json({
                message: "Failed to fetch songs",
            });
        }
    }
);


// ===============================
// CREATE ADMIN
// ===============================

router.post(
    "/create-admin",
    protect,
    adminOnly,
    async (req, res) => {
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

            if (password.length < 6) {
                return res.status(400).json({
                    message:
                        "Password must be at least 6 characters",
                });
            }

            const existingUser =
                await User.findOne({
                    $or: [
                        {
                            email: email
                                .toLowerCase()
                                .trim(),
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

            const admin =
                await User.create({
                    username:
                        username.trim(),

                    email:
                        email
                            .toLowerCase()
                            .trim(),

                    password:
                        hashedPassword,

                    role: "admin",
                });

            res.status(201).json({
                message:
                    "Admin account created successfully",

                admin: {
                    id: admin._id,
                    username:
                        admin.username,
                    email:
                        admin.email,
                    role:
                        admin.role,
                },
            });
        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to create admin",
            });
        }
    }
);


// ===============================
// DELETE USER
// ===============================

router.delete(
    "/users/:id",
    protect,
    adminOnly,
    async (req, res) => {
        try {
            const user =
                await User.findById(
                    req.params.id
                );

            if (!user) {
                return res.status(404).json({
                    message:
                        "User not found",
                });
            }

            if (user.role === "admin") {
                return res.status(403).json({
                    message:
                        "Admin accounts cannot be deleted here",
                });
            }

            await User.findByIdAndDelete(
                req.params.id
            );

            res.json({
                message:
                    "User deleted successfully 🗑️",
            });
        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to delete user",
            });
        }
    }
);


// ===============================
// GET ALL ACTIVE POSTERS - PUBLIC
// ===============================

router.get(
    "/posters",
    async (req, res) => {
        try {
            const posters =
                await Poster.find({
                    active: true,
                }).sort({
                    order: 1,
                    createdAt: -1,
                });

            res.json(posters);
        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to fetch posters",
            });
        }
    }
);


// ===============================
// GET ALL POSTERS - ADMIN
// ===============================

router.get(
    "/posters/all",
    protect,
    adminOnly,
    async (req, res) => {
        try {
            const posters =
                await Poster.find()
                    .sort({
                        order: 1,
                        createdAt: -1,
                    });

            res.json(posters);
        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to fetch posters",
            });
        }
    }
);


// ===============================
// ADD POSTER - ADMIN
// CLOUDINARY
// ===============================

router.post(
    "/posters",
    protect,
    adminOnly,
    upload.single("image"),
    async (req, res) => {
        try {
            const {
                title,
                subtitle,
                link,
                order,
            } = req.body;

            if (!req.file) {
                return res.status(400).json({
                    message:
                        "Poster image is required",
                });
            }

            console.log(
                "========== POSTER UPLOAD =========="
            );

            console.log(
                "Poster URL:",
                req.file.path
            );

            console.log(
                "Poster filename:",
                req.file.filename
            );

            console.log(
                "Poster field:",
                req.file.fieldname
            );

            console.log(
                "===================================="
            );

            // Cloudinary URL
            const imageUrl =
                req.file.path;

            const poster =
                await Poster.create({
                    title:
                        title || "",

                    subtitle:
                        subtitle || "",

                    imageUrl,

                    link:
                        link || "",

                    order:
                        Number(order) || 0,
                });

            res.status(201).json({
                message:
                    "Poster added successfully 🖼️",

                poster,
            });
        } catch (error) {
            console.error(
                "Poster upload error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to add poster",

                error:
                    error.message,
            });
        }
    }
);


// ===============================
// UPDATE POSTER - ADMIN
// CLOUDINARY
// ===============================

router.put(
    "/posters/:id",
    protect,
    adminOnly,
    upload.single("image"),
    async (req, res) => {
        try {
            const poster =
                await Poster.findById(
                    req.params.id
                );

            if (!poster) {
                return res.status(404).json({
                    message:
                        "Poster not found",
                });
            }

            if (
                req.body.title !==
                undefined
            ) {
                poster.title =
                    req.body.title;
            }

            if (
                req.body.subtitle !==
                undefined
            ) {
                poster.subtitle =
                    req.body.subtitle;
            }

            if (
                req.body.link !==
                undefined
            ) {
                poster.link =
                    req.body.link;
            }

            if (
                req.body.order !==
                undefined
            ) {
                poster.order =
                    Number(
                        req.body.order
                    ) || 0;
            }

            if (
                req.body.active !==
                undefined
            ) {
                poster.active =
                    req.body.active ===
                    "true" ||
                    req.body.active === true;
            }

            // New image uploaded
            if (req.file) {
                console.log(
                    "Poster updated with Cloudinary image:",
                    req.file.path
                );

                poster.imageUrl =
                    req.file.path;
            }

            await poster.save();

            res.json({
                message:
                    "Poster updated successfully ✏️",

                poster,
            });
        } catch (error) {
            console.error(
                "Poster update error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to update poster",

                error:
                    error.message,
            });
        }
    }
);


// ===============================
// DELETE POSTER - ADMIN
// ===============================

router.delete(
    "/posters/:id",
    protect,
    adminOnly,
    async (req, res) => {
        try {
            const poster =
                await Poster.findById(
                    req.params.id
                );

            if (!poster) {
                return res.status(404).json({
                    message:
                        "Poster not found",
                });
            }

            // Poster image is stored on
            // Cloudinary.
            // No local fs delete needed.

            await Poster.findByIdAndDelete(
                req.params.id
            );

            res.json({
                message:
                    "Poster deleted successfully 🗑️",
            });
        } catch (error) {
            console.error(
                "Poster delete error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to delete poster",

                error:
                    error.message,
            });
        }
    }
);


// ===============================
// FEATURED SONGS - PUBLIC
// ===============================

router.get(
    "/featured",
    async (req, res) => {
        try {
            const songs =
                await Song.find({
                    featured: true,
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
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to fetch featured songs",
            });
        }
    }
);


// ===============================
// TRENDING SONGS - PUBLIC
// ===============================

router.get(
    "/trending",
    async (req, res) => {
        try {
            const songs =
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
                    });

            res.json(songs);
        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to fetch trending songs",
            });
        }
    }
);


// ===============================
// UPDATE SONG STATUS - ADMIN
// ===============================

router.put(
    "/songs/:id/status",
    protect,
    adminOnly,
    async (req, res) => {
        try {
            const {
                featured,
                trending,
            } = req.body;

            const updateData = {};

            if (
                typeof featured ===
                "boolean"
            ) {
                updateData.featured =
                    featured;
            }

            if (
                typeof trending ===
                "boolean"
            ) {
                updateData.trending =
                    trending;
            }

            if (
                Object.keys(
                    updateData
                ).length === 0
            ) {
                return res.status(400).json({
                    message:
                        "No valid status provided",
                });
            }

            const song =
                await Song.findByIdAndUpdate(
                    req.params.id,
                    updateData,
                    {
                        new: true,
                        runValidators: true,
                    }
                ).populate(
                    "uploadedBy",
                    "username profilePicture"
                );

            if (!song) {
                return res.status(404).json({
                    message:
                        "Song not found",
                });
            }

            res.status(200).json({
                message:
                    "Song status updated successfully ⭐",

                song,
            });
        } catch (error) {
            console.error(
                "Admin song status error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to update song status",
            });
        }
    }
);


module.exports = router;