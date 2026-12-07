
const express = require("express");
const cloudinary = require("cloudinary").v2;

const Like = require("../models/Like");
const Song = require("../models/Song");

const {
    protect,
    adminOnly,
} = require("../middleware/authMiddleware");

const upload = require("../middleware/uploadMiddleware");

const {
    reelUpload,
    validateReelFileSizes,
} = require("../middleware/reelUploadMiddleware");

const router = express.Router();

// ======================================================
// CLOUDINARY HELPERS
// ======================================================

const getCloudinaryPublicId = (url) => {
    if (!url || !url.includes("res.cloudinary.com")) {
        return null;
    }

    try {
        const uploadIndex = url.indexOf("/upload/");

        if (uploadIndex === -1) return null;

        let publicId = url.substring(uploadIndex + 8);
        const parts = publicId.split("/");

        // Remove Cloudinary version
        if (
            parts[0]?.startsWith("v") &&
            /^\d+$/.test(parts[0].substring(1))
        ) {
            parts.shift();
        }

        publicId = parts.join("/");

        // Remove file extension
        return publicId.replace(/\.[^/.]+$/, "");
    } catch (error) {
        console.error("Cloudinary public ID error:", error.message);
        return null;
    }
};

const deleteFromCloudinary = async (
    url,
    resourceType = "image"
) => {
    try {
        const publicId = getCloudinaryPublicId(url);

        if (!publicId) return;

        await cloudinary.uploader.destroy(publicId, {
            resource_type: resourceType,
        });

        console.log(`Cloudinary deleted: ${publicId}`);
    } catch (error) {
        console.error("Cloudinary delete error:", error.message);
    }
};

const deleteCloudinaryAsset = async (
    publicId,
    resourceType
) => {
    if (!publicId) return;

    try {
        await cloudinary.uploader.destroy(publicId, {
            resource_type: resourceType,
        });
    } catch (error) {
        console.error("Reel cleanup error:", error.message);
    }
};

// ======================================================
// UPLOAD REEL BUFFER TO CLOUDINARY
// ======================================================

const uploadReelBuffer = async (
    file,
    folder,
    resourceType
) => {
    const base64 = file.buffer.toString("base64");
    const dataUri = `data:${file.mimetype};base64,${base64}`;

    return cloudinary.uploader.upload(dataUri, {
        folder,
        resource_type: resourceType,
    });
};

// ======================================================
// GET ALL SONGS
// ======================================================

router.get("/", async (req, res) => {
    try {
        const songs = await Song.find()
            .populate("uploadedBy", "username profilePicture")
            .sort({ createdAt: -1 });

        return res.json(songs);
    } catch (error) {
        console.error("Get songs error:", error);

        return res.status(500).json({
            message: "Failed to fetch songs",
        });
    }
});

// ======================================================
// SEARCH SONGS
// ======================================================

router.get("/search", async (req, res) => {
    try {
        const query = req.query.q?.trim() || "";

        if (!query) {
            return res.json([]);
        }

        const regex = new RegExp(query, "i");

        const songs = await Song.find({
            $or: [
                { title: regex },
                { artist: regex },
                { album: regex },
                { genre: regex },
            ],
        })
            .populate("uploadedBy", "username profilePicture")
            .sort({ createdAt: -1 });

        return res.json(songs);
    } catch (error) {
        console.error("Search songs error:", error);

        return res.status(500).json({
            message: "Failed to search songs",
        });
    }
});

// ======================================================
// GET SONGS BY ALBUM
// ======================================================

router.get("/album/:albumName", async (req, res) => {
    try {
        const songs = await Song.find({
            album: {
                $regex: `^${req.params.albumName}$`,
                $options: "i",
            },
        })
            .populate("uploadedBy", "username profilePicture")
            .sort({ createdAt: -1 });

        return res.json(songs);
    } catch (error) {
        console.error("Album songs error:", error);

        return res.status(500).json({
            message: "Failed to fetch album songs",
        });
    }
});

// ======================================================
// GET SONGS BY ARTIST
// ======================================================

router.get("/artist/:artistName", async (req, res) => {
    try {
        const artistName = req.params.artistName;

        const songs = await Song.find({
            artist: {
                $regex: `^${artistName}$`,
                $options: "i",
            },
        })
            .populate("uploadedBy", "username profilePicture")
            .sort({ createdAt: -1 });

        res.json(songs);
    } catch (error) {
        console.error("Get artist songs error:", error);

        res.status(500).json({
            message: "Failed to fetch artist songs",
        });
    }
});


// ======================================================
// GET SONGS BY GENRE
// ======================================================

router.get("/genre/:genreName", async (req, res) => {
    try {
        const songs = await Song.find({
            genre: {
                $regex: `^${req.params.genreName}$`,
                $options: "i",
            },
        })
            .populate("uploadedBy", "username profilePicture")
            .sort({ createdAt: -1 });

        return res.json(songs);
    } catch (error) {
        console.error("Genre songs error:", error);

        return res.status(500).json({
            message: "Failed to fetch genre songs",
        });
    }
});

// ======================================================
// ADMIN SONG UPLOAD
// EXISTING NORMAL UPLOAD
// ======================================================

router.post(
    "/upload",
    protect,
    adminOnly,
    upload.fields([
        { name: "audio", maxCount: 1 },
        { name: "cover", maxCount: 1 },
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
                    message: "Title and artist are required",
                });
            }

            const audioFile = req.files?.audio?.[0];

            if (!audioFile) {
                return res.status(400).json({
                    message: "Audio file is required",
                });
            }

            const coverFile = req.files?.cover?.[0];

            const song = new Song({
                title,
                artist,
                album: album || "",
                genre: genre || "",
                duration: duration || 0,
                lyrics: lyrics || "",
                audioUrl: audioFile.path,
                coverUrl: coverFile?.path || "",
                uploadedBy: req.user.userId,
            });

            await song.save();

            const populatedSong = await Song.findById(song._id)
                .populate("uploadedBy", "username profilePicture");

            return res.status(201).json({
                message: "Song uploaded successfully",
                song: populatedSong,
            });
        } catch (error) {
            console.error("Upload song error:", error);

            return res.status(500).json({
                message: "Failed to upload song",
            });
        }
    }
);

// ======================================================
// USER REEL UPLOAD
// ONLY NORMAL USERS
// ======================================================

router.post(
    "/reel-upload",
    protect,

    // Only normal users
    (req, res, next) => {
        if (req.user.role !== "user") {
            return res.status(403).json({
                success: false,
                message: "Only normal users can upload Reels",
            });
        }

        next();
    },

    // Multer upload with JSON error handling
    (req, res, next) => {
        reelUpload.fields([
            { name: "audio", maxCount: 1 },
            { name: "cover", maxCount: 1 },
        ])(req, res, (error) => {
            if (error) {
                return res.status(400).json({
                    success: false,
                    message: error.message || "Invalid upload",
                });
            }

            next();
        });
    },

    // Validate sizes before Cloudinary upload
    validateReelFileSizes,

    async (req, res) => {
        let uploadedAudio = null;
        let uploadedCover = null;

        try {
            const title = req.body.title?.trim();

            if (!title) {
                return res.status(400).json({
                    success: false,
                    message: "Song name is required",
                });
            }

            const audioFile = req.files.audio[0];
            const coverFile = req.files.cover[0];

            // Upload MP3
            uploadedAudio = await uploadReelBuffer(
                audioFile,
                "music-pwa/reels/audio",
                "video"
            );

            // Upload cover image
            uploadedCover = await uploadReelBuffer(
                coverFile,
                "music-pwa/reels/covers",
                "image"
            );

            // Create song
            const song = new Song({
                title,
                artist: "Reel",
                album: "Shorts",
                genre: "Shorts",
                duration: 0,
                lyrics: "",
                audioUrl: uploadedAudio.secure_url,
                coverUrl: uploadedCover.secure_url,
                uploadedBy: req.user.userId,
            });

            await song.save();

            const populatedSong = await Song.findById(song._id)
                .populate("uploadedBy", "username profilePicture");

            return res.status(201).json({
                success: true,
                message: "Reel uploaded successfully!",
                song: populatedSong,
            });
        } catch (error) {
            console.error("Reel upload error:", error);

            // Cleanup uploaded files if anything fails
            await Promise.all([
                deleteCloudinaryAsset(
                    uploadedAudio?.public_id,
                    "video"
                ),
                deleteCloudinaryAsset(
                    uploadedCover?.public_id,
                    "image"
                ),
            ]);

            return res.status(500).json({
                success: false,
                message: "Reel upload failed",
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
            const song = await Song.findById(req.params.id);

            if (!song) {
                return res.status(404).json({
                    message: "Song not found",
                });
            }

            if (song.audioUrl) {
                await deleteFromCloudinary(song.audioUrl, "video");
            }

            if (song.coverUrl) {
                await deleteFromCloudinary(song.coverUrl, "image");
            }

            await Like.deleteMany({ song: song._id });
            await Song.findByIdAndDelete(song._id);

            return res.json({
                message: "Song deleted successfully",
            });
        } catch (error) {
            console.error("Admin delete song error:", error);

            return res.status(500).json({
                message: "Failed to delete song",
            });
        }
    }
);

// ======================================================
// DELETE SONG
// OWNER OR ADMIN
// ======================================================

router.delete("/:id", protect, async (req, res) => {
    try {
        const song = await Song.findById(req.params.id);

        if (!song) {
            return res.status(404).json({
                message: "Song not found",
            });
        }

        const isOwner =
            song.uploadedBy?.toString() === req.user.userId.toString();

        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                message: "You are not allowed to delete this song",
            });
        }

        if (song.audioUrl) {
            await deleteFromCloudinary(song.audioUrl, "video");
        }

        if (song.coverUrl) {
            await deleteFromCloudinary(song.coverUrl, "image");
        }

        await Like.deleteMany({ song: song._id });
        await Song.findByIdAndDelete(song._id);

        return res.json({
            message: "Song deleted successfully",
        });
    } catch (error) {
        console.error("Delete song error:", error);

        return res.status(500).json({
            message: "Failed to delete song",
        });
    }
});

// ======================================================
// PLAY SONG
// INCREASE PLAY COUNT
// ======================================================

router.post("/:id/play", async (req, res) => {
    try {
        const song = await Song.findByIdAndUpdate(
            req.params.id,
            {
                $inc: { plays: 1 },
            },
            {
                new: true,
            }
        );

        if (!song) {
            return res.status(404).json({
                message: "Song not found",
            });
        }

        return res.json({
            message: "Play count updated",
            plays: song.plays,
        });
    } catch (error) {
        console.error("Play song error:", error);

        return res.status(500).json({
            message: "Failed to update play count",
        });
    }
});

// ======================================================
// LIKE / UNLIKE SONG
// ======================================================

router.post("/:id/like", protect, async (req, res) => {
    try {
        const songId = req.params.id;
        const userId = req.user.userId;

        const existingLike = await Like.findOne({
            song: songId,
            user: userId,
        });

        if (existingLike) {
            await Like.findByIdAndDelete(existingLike._id);

            const count = await Like.countDocuments({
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

        const count = await Like.countDocuments({
            song: songId,
        });

        return res.json({
            liked: true,
            likes: count,
        });
    } catch (error) {
        console.error("Like song error:", error);

        return res.status(500).json({
            message: "Failed to like song",
        });
    }
});

// ======================================================
// LIKE STATUS
// ======================================================

router.get("/:id/like-status", protect, async (req, res) => {
    try {
        const songId = req.params.id;
        const userId = req.user.userId;

        const like = await Like.findOne({
            song: songId,
            user: userId,
        });

        const likes = await Like.countDocuments({
            song: songId,
        });

        return res.json({
            liked: !!like,
            likes,
        });
    } catch (error) {
        console.error("Like status error:", error);

        return res.status(500).json({
            message: "Failed to get like status",
        });
    }
});



// ======================================================
// GET USERS WHO LIKED A SONG / REEL
// PUBLIC ROUTE - LOGIN NOT REQUIRED
// ======================================================

router.get("/:id/likes", async (req, res) => {
    try {
        const songId = req.params.id;

        const song = await Song.findById(songId);

        if (!song) {
            return res.status(404).json({
                success: false,
                message: "Song not found baby",
            });
        }

        const likes = await Like.find({
            song: songId,
        })
            .populate("user", "username profilePicture")
            .sort({ createdAt: -1 });

        const likedUsers = likes
            .filter((like) => like.user)
            .map((like) => ({
                _id: like.user._id,
                username: like.user.username,
                profilePicture: like.user.profilePicture || "",
            }));

        return res.json({
            success: true,
            likes: likedUsers.length,
            likedUsers,
        });

    } catch (error) {
        console.error("Get liked users error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch liked users",
        });
    }
});


// ======================================================
// RECENTLY PLAYED - ADD
// ======================================================

router.post("/:id/recently-played", protect, async (req, res) => {
    try {
        const song = await Song.findById(req.params.id);

        if (!song) {
            return res.status(404).json({
                message: "Song not found baby",
            });
        }

        return res.json({
            message: "Recently played updated",
        });
    } catch (error) {
        console.error("Recently played error:", error);

        return res.status(500).json({
            message: "Failed to update recently played",
        });
    }
});

// ======================================================
// GET RECENTLY PLAYED
// ======================================================

router.get("/recently-played", protect, async (req, res) => {
    try {
        const songs = await Song.find()
            .populate("uploadedBy", "username profilePicture")
            .sort({ createdAt: -1 })
            .limit(20);

        return res.json(songs);
    } catch (error) {
        console.error("Recently played fetch error:", error);

        return res.status(500).json({
            message: "Failed to fetch recently played songs",
        });
    }
});

// ======================================================
// GET LIKED SONGS
// ======================================================

router.get("/liked", protect, async (req, res) => {
    try {
        const likes = await Like.find({
            user: req.user.userId,
        })
            .populate({
                path: "song",
                populate: {
                    path: "uploadedBy",
                    select: "username profilePicture",
                },
            })
            .sort({ createdAt: -1 });

        const songs = likes
            .map((like) => like.song)
            .filter(Boolean);

        return res.json(songs);
    } catch (error) {
        console.error("Liked songs error:", error);

        return res.status(500).json({
            message: "Failed to fetch liked songs",
        });
    }
});

// ======================================================
// EXPORT ROUTER
// ======================================================

module.exports = router;
