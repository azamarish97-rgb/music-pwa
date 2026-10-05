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

// ======================================================
// CLOUDINARY PUBLIC ID HELPER
// ======================================================

const getCloudinaryPublicId = (url) => {
    if (
        !url ||
        !url.includes("res.cloudinary.com")
    ) {
        return null;
    }

    try {
        const uploadIndex =
            url.indexOf("/upload/");

        if (uploadIndex === -1) {
            return null;
        }

        let publicId =
            url.substring(uploadIndex + 8);

        const parts =
            publicId.split("/");

        // Remove Cloudinary version
        if (
            parts[0]?.startsWith("v") &&
            /^\d+$/.test(
                parts[0].substring(1)
            )
        ) {
            parts.shift();
        }

        publicId = parts.join("/");

        // Remove file extension
        publicId = publicId.replace(
            /\.[^/.]+$/,
            ""
        );

        return publicId;
    } catch (error) {
        console.error(
            "Cloudinary public ID error:",
            error
        );

        return null;
    }
};

// ======================================================
// DELETE FILE FROM CLOUDINARY
// ======================================================

const deleteFromCloudinary = async (
    url,
    resourceType = "image"
) => {
    try {
        const publicId =
            getCloudinaryPublicId(url);

        if (!publicId) {
            return;
        }

        await cloudinary.uploader.destroy(
            publicId,
            {
                resource_type:
                    resourceType,
            }
        );

        console.log(
            `Cloudinary deleted: ${publicId}`
        );
    } catch (error) {
        console.error(
            "Cloudinary delete error:",
            error.message
        );
    }
};

// ======================================================
// GET ALL SONGS
// ======================================================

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
        console.error(
            "Get songs error:",
            error
        );

        return res.status(500).json({
            message:
                "Failed to fetch songs",
        });
    }
});

// ======================================================
// SEARCH SONGS
// ======================================================

router.get(
    "/search",
    async (req, res) => {
        try {
            const query =
                req.query.q?.trim() || "";

            if (!query) {
                return res.json([]);
            }

            const regex =
                new RegExp(query, "i");

            const songs =
                await Song.find({
                    $or: [
                        {
                            title: regex,
                        },
                        {
                            artist: regex,
                        },
                        {
                            album: regex,
                        },
                        {
                            genre: regex,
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
            console.error(
                "Search songs error:",
                error
            );

            return res.status(500).json({
                message:
                    "Failed to search songs",
            });
        }
    }
);

// ======================================================
// GET SONGS BY ALBUM
// ======================================================

router.get(
    "/album/:albumName",
    async (req, res) => {
        try {
            const songs =
                await Song.find({
                    album: {
                        $regex: `^${req.params.albumName}$`,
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
            console.error(
                "Album songs error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to fetch album songs",
            });
        }
    }
);

// ======================================================
// GET SONGS BY ARTIST
// ======================================================

router.get(
    "/artist/:artistName",
    async (req, res) => {
        try {
            const songs =
                await Song.find({
                    artist: {
                        $regex: `^${req.params.artistName}$`,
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
            console.error(
                "Artist songs error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to fetch artist songs",
            });
        }
    }
);

// ======================================================
// GET SONGS BY GENRE
// ======================================================

router.get(
    "/genre/:genreName",
    async (req, res) => {
        try {
            const songs =
                await Song.find({
                    genre: {
                        $regex: `^${req.params.genreName}$`,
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
            console.error(
                "Genre songs error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to fetch genre songs",
            });
        }
    }
);

// ======================================================
// UPLOAD SONG
// ADMIN / PROTECTED
// ======================================================

router.post(
    "/upload",
    protect,
    adminOnly,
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
                duration,
                lyrics,
            } = req.body;

            if (!title || !artist) {
                return res.status(400).json({
                    message:
                        "Title and artist are required",
                });
            }

            if (
                !req.files ||
                !req.files.audio ||
                !req.files.audio[0]
            ) {
                return res.status(400).json({
                    message:
                        "Audio file is required",
                });
            }

            const audioFile =
                req.files.audio[0];

            const coverFile =
                req.files.cover?.[0];

            const song = new Song({
                title,
                artist,
                album: album || "",
                genre: genre || "",
                duration: duration || 0,
                lyrics: lyrics || "",
                audioUrl:
                    audioFile.path,
                coverUrl:
                    coverFile?.path || "",
                uploadedBy:
                    req.user.userId,
            });

            await song.save();

            const populatedSong =
                await Song.findById(
                    song._id
                ).populate(
                    "uploadedBy",
                    "username profilePicture"
                );

            res.status(201).json({
                message:
                    "Song uploaded successfully",
                song: populatedSong,
            });
        } catch (error) {
            console.error(
                "Upload song error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to upload song",
            });
        }
    }
);

// ======================================================
// DELETE SONG - ADMIN
// ======================================================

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

            // Delete audio
            if (song.audioUrl) {
                await deleteFromCloudinary(
                    song.audioUrl,
                    "video"
                );
            }

            // Delete cover
            if (song.coverUrl) {
                await deleteFromCloudinary(
                    song.coverUrl,
                    "image"
                );
            }

            // Delete likes
            await Like.deleteMany({
                song: song._id,
            });

            await Song.findByIdAndDelete(
                song._id
            );

            res.json({
                message:
                    "Song deleted successfully",
            });
        } catch (error) {
            console.error(
                "Admin delete song error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to delete song",
            });
        }
    }
);

// ======================================================
// DELETE SONG
// ======================================================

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

            // Only uploader or admin
            const isOwner =
                song.uploadedBy?.toString() ===
                req.user.userId.toString();

            const isAdmin =
                req.user.role === "admin";

            if (!isOwner && !isAdmin) {
                return res.status(403).json({
                    message:
                        "You are not allowed to delete this song",
                });
            }

            // Delete audio
            if (song.audioUrl) {
                await deleteFromCloudinary(
                    song.audioUrl,
                    "video"
                );
            }

            // Delete cover
            if (song.coverUrl) {
                await deleteFromCloudinary(
                    song.coverUrl,
                    "image"
                );
            }

            // Delete likes
            await Like.deleteMany({
                song: song._id,
            });

            await Song.findByIdAndDelete(
                song._id
            );

            res.json({
                message:
                    "Song deleted successfully",
            });
        } catch (error) {
            console.error(
                "Delete song error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to delete song",
            });
        }
    }
);

// ======================================================
// PLAY SONG
// INCREASE PLAY COUNT
// ======================================================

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
                    "Play count updated",
                plays: song.plays,
            });
        } catch (error) {
            console.error(
                "Play song error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to update play count",
            });
        }
    }
);

// ======================================================
// LIKE SONG
// ======================================================

router.post(
    "/:id/like",
    protect,
    async (req, res) => {
        try {
            const songId =
                req.params.id;

            const userId =
                req.user.userId;

            const existingLike =
                await Like.findOne({
                    song: songId,
                    user: userId,
                });

            if (existingLike) {
                await Like.findByIdAndDelete(
                    existingLike._id
                );

                const count =
                    await Like.countDocuments({
                        song: songId,
                    });

                return res.json({
                    liked: false,
                    likes: count,
                });
            }

            await Like.create({
                song: songId,
                user: userId,
            });

            const count =
                await Like.countDocuments({
                    song: songId,
                });

            res.json({
                liked: true,
                likes: count,
            });
        } catch (error) {
            console.error(
                "Like song error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to like song",
            });
        }
    }
);

// ======================================================
// LIKE STATUS
// ======================================================

router.get(
    "/:id/like-status",
    protect,
    async (req, res) => {
        try {
            const songId =
                req.params.id;

            const userId =
                req.user.userId;

            const like =
                await Like.findOne({
                    song: songId,
                    user: userId,
                });

            const likes =
                await Like.countDocuments({
                    song: songId,
                });

            res.json({
                liked: !!like,
                likes,
            });
        } catch (error) {
            console.error(
                "Like status error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to get like status",
            });
        }
    }
);

// ======================================================
// RECENTLY PLAYED - ADD
// ======================================================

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

            res.json({
                message:
                    "Recently played updated",
            });
        } catch (error) {
            console.error(
                "Recently played error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to update recently played",
            });
        }
    }
);

// ======================================================
// GET RECENTLY PLAYED
// ======================================================

router.get(
    "/recently-played",
    protect,
    async (req, res) => {
        try {
            const songs =
                await Song.find()
                    .populate(
                        "uploadedBy",
                        "username profilePicture"
                    )
                    .sort({
                        createdAt: -1,
                    })
                    .limit(20);

            res.json(songs);
        } catch (error) {
            console.error(
                "Recently played fetch error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to fetch recently played songs",
            });
        }
    }
);

// ======================================================
// GET LIKED SONGS
// ======================================================

router.get(
    "/liked",
    protect,
    async (req, res) => {
        try {
            const likes =
                await Like.find({
                    user: req.user.userId,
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

            const songs = likes
                .map(
                    (like) =>
                        like.song
                )
                .filter(Boolean);

            res.json(songs);
        } catch (error) {
            console.error(
                "Liked songs error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to fetch liked songs",
            });
        }
    }
);

// ======================================================
// EXPORT ROUTER
// ======================================================

module.exports = router;