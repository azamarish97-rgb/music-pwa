const express = require("express");

const Like = require("../models/Like");
const Song = require("../models/Song");

const {
    protect,
    adminOnly,
} = require("../middleware/authMiddleware");

const upload = require("../middleware/uploadMiddleware");
const cloudinary = require("cloudinary").v2;

const router = express.Router();


// ===============================
// CLOUDINARY PUBLIC ID HELPER
// ===============================

const getCloudinaryPublicId = (url) => {
    if (!url || !url.includes("res.cloudinary.com")) {
        return null;
    }

    try {
        const uploadIndex = url.indexOf("/upload/");

        if (uploadIndex === -1) {
            return null;
        }

        let publicId = url.substring(uploadIndex + 8);

        const parts = publicId.split("/");

        // Remove version like v1234567890
        if (
            parts[0]?.startsWith("v") &&
            /^\d+$/.test(parts[0].substring(1))
        ) {
            parts.shift();
        }

        publicId = parts.join("/");

        // Remove extension
        publicId = publicId.replace(/\.[^/.]+$/, "");

        return publicId;
    } catch (error) {
        console.error(
            "Cloudinary public ID error:",
            error
        );

        return null;
    }
};


// ===============================
// DELETE FILE FROM CLOUDINARY
// ===============================

const deleteFromCloudinary = async (
    url,
    resourceType = "image"
) => {
    try {
        const publicId = getCloudinaryPublicId(url);

        // Old local /uploads files
        if (!publicId) {
            return;
        }

        await cloudinary.uploader.destroy(
            publicId,
            {
                resource_type: resourceType,
            }
        );

        console.log(
            `Cloudinary file deleted: ${publicId}`
        );
    } catch (error) {
        console.error(
            "Cloudinary delete error:",
            error.message
        );
    }
};


// ===============================
// GET ALL SONGS
// PUBLIC
// ===============================

router.get("/", async (req, res) => {
    try {
        const songs = await Song.find()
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
            message: "Failed to fetch songs",
        });
    }
});


// ===============================
// SEARCH SONGS
// PUBLIC
// ===============================

router.get("/search", async (req, res) => {
    try {
        const query = req.query.q?.trim();

        if (!query) {
            return res.json([]);
        }

        const songs = await Song.find({
            $or: [
                {
                    title: {
                        $regex: query,
                        $options: "i",
                    },
                },
                {
                    artist: {
                        $regex: query,
                        $options: "i",
                    },
                },
                {
                    album: {
                        $regex: query,
                        $options: "i",
                    },
                },
                {
                    genre: {
                        $regex: query,
                        $options: "i",
                    },
                },
            ],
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
            message: "Search failed",
        });
    }
});


// ===============================
// GET SONGS BY ALBUM
// PUBLIC
// ===============================

router.get(
    "/album/:albumName",
    async (req, res) => {
        try {
            const albumName =
                req.params.albumName;

            const songs = await Song.find({
                album: {
                    $regex: `^${albumName}$`,
                    $options: "i",
                },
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
                    "Failed to fetch album songs",
            });
        }
    }
);


// ===============================
// GET SONGS BY ARTIST
// PUBLIC
// ===============================

router.get(
    "/artist/:artistName",
    async (req, res) => {
        try {
            const artistName =
                req.params.artistName;

            const songs = await Song.find({
                artist: {
                    $regex: `^${artistName}$`,
                    $options: "i",
                },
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
                    "Failed to fetch artist songs",
            });
        }
    }
);


// ===============================
// GET SONGS BY GENRE
// PUBLIC
// ===============================

router.get(
    "/genre/:genreName",
    async (req, res) => {
        try {
            const genreName =
                req.params.genreName;

            const songs = await Song.find({
                genre: {
                    $regex: `^${genreName}$`,
                    $options: "i",
                },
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
                    "Failed to fetch genre songs",
            });
        }
    }
);


// ===============================
// UPLOAD SONG
// LOGIN REQUIRED
// ===============================

router.post(
    "/upload",
    protect,

    upload.fields([
        {
            name: "audio",
            maxCount: 1,
        },
        {
            name: "cover",
            maxCount: 1,
        },
    ]),

    async (req, res) => {
        try {
            const {
                title,
                artist,
                album,
                genre,
            } = req.body;

            // Check title
            if (!title || !artist) {
                return res.status(400).json({
                    message:
                        "Title and artist are required",
                });
            }

            // Check audio
            if (!req.files?.audio?.[0]) {
                return res.status(400).json({
                    message:
                        "Audio file is required",
                });
            }

            const audioFile =
                req.files.audio[0];

            const coverFile =
                req.files.cover?.[0];

            // ===============================
            // CLOUDINARY DEBUG
            // ===============================

            console.log(
                "========== CLOUDINARY UPLOAD =========="
            );

            console.log(
                "Audio URL:",
                audioFile.path
            );

            console.log(
                "Audio filename:",
                audioFile.filename
            );

            console.log(
                "Audio field:",
                audioFile.fieldname
            );

            console.log(
                "Cover URL:",
                coverFile?.path || "No cover"
            );

            console.log(
                "Cover filename:",
                coverFile?.filename || "No cover"
            );

            console.log(
                "========================================"
            );


            // ===============================
            // CLOUDINARY URLS
            // ===============================

            const audioUrl =
                audioFile.path;

            const coverUrl =
                coverFile
                    ? coverFile.path
                    : "";


            // ===============================
            // SAVE SONG TO MONGODB
            // ===============================

            const song = await Song.create({
                title,
                artist,

                album:
                    album ||
                    "Unknown Album",

                genre:
                    genre ||
                    "Unknown",

                audioUrl,

                coverUrl,

                uploadedBy:
                    req.user.userId,
            });


            // ===============================
            // RESPONSE
            // ===============================

            res.status(201).json({
                message:
                    "Song uploaded successfully 🎵",

                song,
            });

        } catch (error) {
            console.error(
                "Song upload error:",
                error
            );

            res.status(500).json({
                message:
                    "Song upload failed",

                error:
                    error.message,
            });
        }
    }
);


// ===============================
// ADMIN DELETE ANY SONG
// ADMIN ONLY
// ===============================

router.delete(
    "/admin/:id",
    protect,
    adminOnly,

    async (req, res) => {
        try {
            const song =
                await Song.findById(
                    req.params.id
                );

            if (!song) {
                return res.status(404).json({
                    message:
                        "Song not found",
                });
            }


            // Delete audio from Cloudinary
            if (song.audioUrl) {
                await deleteFromCloudinary(
                    song.audioUrl,
                    "video"
                );
            }


            // Delete cover from Cloudinary
            if (song.coverUrl) {
                await deleteFromCloudinary(
                    song.coverUrl,
                    "image"
                );
            }


            // Delete MongoDB document
            await Song.findByIdAndDelete(
                req.params.id
            );


            res.json({
                message:
                    "Song deleted by admin 🗑️",
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to delete song",
            });
        }
    }
);


// ===============================
// DELETE OWN SONG
// ADMIN CAN ALSO DELETE
// ===============================

router.delete(
    "/:id",
    protect,

    async (req, res) => {
        try {
            const song =
                await Song.findById(
                    req.params.id
                );

            if (!song) {
                return res.status(404).json({
                    message:
                        "Song not found",
                });
            }


            const isOwner =
                song.uploadedBy.toString() ===
                req.user.userId;

            const isAdmin =
                req.user.role === "admin";


            if (!isOwner && !isAdmin) {
                return res.status(403).json({
                    message:
                        "You can only delete your own songs",
                });
            }


            // Delete audio from Cloudinary
            if (song.audioUrl) {
                await deleteFromCloudinary(
                    song.audioUrl,
                    "video"
                );
            }


            // Delete cover from Cloudinary
            if (song.coverUrl) {
                await deleteFromCloudinary(
                    song.coverUrl,
                    "image"
                );
            }


            // Delete MongoDB document
            await Song.findByIdAndDelete(
                req.params.id
            );


            res.json({
                message:
                    "Song deleted successfully 🗑️",
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to delete song",
            });
        }
    }
);


// ===============================
// PLAY SONG
// PUBLIC
// ===============================

router.post(
    "/:id/play",
    async (req, res) => {
        try {
            const song =
                await Song.findByIdAndUpdate(
                    req.params.id,

                    {
                        $inc: {
                            plays: 1,
                        },
                    },

                    {
                        new: true,
                    }
                );

            if (!song) {
                return res.status(404).json({
                    message:
                        "Song not found",
                });
            }

            res.json({
                message:
                    "Play counted ▶️",

                plays:
                    song.plays,
            });

        } catch (error) {
            console.error(
                "Play count error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to count play",
            });
        }
    }
);


// ===============================
// LIKE / UNLIKE SONG
// LOGIN REQUIRED
// ===============================

router.post(
    "/:id/like",
    protect,

    async (req, res) => {
        try {
            const song =
                await Song.findById(
                    req.params.id
                );

            if (!song) {
                return res.status(404).json({
                    message:
                        "Song not found",
                });
            }


            const existingLike =
                await Like.findOne({
                    user:
                        req.user.userId,

                    song:
                        req.params.id,
                });


            // UNLIKE
            if (existingLike) {
                await Like.findByIdAndDelete(
                    existingLike._id
                );

                song.likes =
                    Math.max(
                        0,
                        song.likes - 1
                    );

                await song.save();

                return res.json({
                    liked: false,

                    likes:
                        song.likes,

                    message:
                        "Song unliked",
                });
            }


            // LIKE
            await Like.create({
                user:
                    req.user.userId,

                song:
                    req.params.id,
            });


            song.likes += 1;

            await song.save();


            res.json({
                liked: true,

                likes:
                    song.likes,

                message:
                    "Song liked ❤️",
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to like song",
            });
        }
    }
);


// ===============================
// CHECK LIKE STATUS
// LOGIN REQUIRED
// ===============================

router.get(
    "/:id/like-status",
    protect,

    async (req, res) => {
        try {
            const like =
                await Like.findOne({
                    user:
                        req.user.userId,

                    song:
                        req.params.id,
                });

            res.json({
                liked:
                    !!like,
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to check like status",
            });
        }
    }
);


// ===============================
// ADD TO RECENTLY PLAYED
// LOGIN REQUIRED
// ===============================

router.post(
    "/:id/recently-played",
    protect,

    async (req, res) => {
        try {
            const song =
                await Song.findById(
                    req.params.id
                );

            if (!song) {
                return res.status(404).json({
                    message:
                        "Song not found",
                });
            }


            const RecentlyPlayed =
                require(
                    "../models/RecentlyPlayed"
                );


            await RecentlyPlayed.findOneAndUpdate(
                {
                    user:
                        req.user.userId,

                    song:
                        req.params.id,
                },

                {
                    user:
                        req.user.userId,

                    song:
                        req.params.id,

                    playedAt:
                        new Date(),
                },

                {
                    upsert: true,

                    new: true,

                    setDefaultsOnInsert: true,
                }
            );


            res.json({
                message:
                    "Added to recently played 🎧",
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to update recently played",
            });
        }
    }
);


// ===============================
// GET RECENTLY PLAYED
// LOGIN REQUIRED
// ===============================

router.get(
    "/recently-played",
    protect,

    async (req, res) => {
        try {
            const RecentlyPlayed =
                require(
                    "../models/RecentlyPlayed"
                );


            const songs =
                await RecentlyPlayed.find({
                    user:
                        req.user.userId,
                })

                    .populate({
                        path: "song",

                        populate: {
                            path: "uploadedBy",

                            select:
                                "username profilePicture",
                        },
                    })

                    .sort({
                        playedAt: -1,
                    })

                    .limit(50);


            res.json(songs);

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to fetch recently played",
            });
        }
    }
);


// ===============================
// GET MY LIKED SONGS
// LOGIN REQUIRED
// ===============================

router.get(
    "/liked",
    protect,

    async (req, res) => {
        try {
            const likedSongs =
                await Like.find({
                    user:
                        req.user.userId,
                })

                    .populate({
                        path: "song",

                        populate: {
                            path: "uploadedBy",

                            select:
                                "username profilePicture",
                        },
                    })

                    .sort({
                        createdAt: -1,
                    });


            const songs =
                likedSongs
                    .map(
                        (like) =>
                            like.song
                    )
                    .filter(Boolean);


            res.json(songs);

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message:
                    "Failed to fetch liked songs",
            });
        }
    }
);


module.exports = router;