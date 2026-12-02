
const express = require("express");
const mongoose = require("mongoose");
const cloudinary = require("cloudinary").v2;
const ffmpegPath = require("ffmpeg-static");

const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const https = require("https");

const { execFile } = require("child_process");
const { promisify } = require("util");

const { protect } = require("../middleware/authMiddleware");

const User = require("../models/User");
const Song = require("../models/Song");
const SongStatus = require("../models/SongStatus");

const router = express.Router();
const execFileAsync = promisify(execFile);

const MAX_AUDIO_SIZE = 100 * 1024 * 1024;

// ===============================
// CLOUDINARY
// ===============================

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ===============================
// DOWNLOAD EXISTING SONG
// Only trusted Cloudinary URLs
// ===============================

const downloadSongAudio = (audioUrl) => {
    return new Promise((resolve, reject) => {
        let parsedUrl;

        try {
            parsedUrl = new URL(audioUrl);
        } catch {
            return reject(new Error("Invalid song audio URL"));
        }

        if (
            parsedUrl.protocol !== "https:" ||
            parsedUrl.hostname !== "res.cloudinary.com"
        ) {
            return reject(
                new Error("Song audio must be hosted on Cloudinary")
            );
        }

        const request = https.get(
            parsedUrl,
            {
                timeout: 60000,
            },
            (response) => {
                if (response.statusCode !== 200) {
                    response.resume();

                    return reject(
                        new Error("Unable to download selected song")
                    );
                }

                const contentLength = Number(
                    response.headers["content-length"] || 0
                );

                if (
                    contentLength &&
                    contentLength > MAX_AUDIO_SIZE
                ) {
                    response.destroy();

                    return reject(
                        new Error("Song audio is too large")
                    );
                }

                const chunks = [];
                let totalSize = 0;

                response.on("data", (chunk) => {
                    totalSize += chunk.length;

                    if (totalSize > MAX_AUDIO_SIZE) {
                        response.destroy(
                            new Error("Song audio exceeds 100 MB")
                        );
                        return;
                    }

                    chunks.push(chunk);
                });

                response.on("end", () => {
                    if (!totalSize) {
                        return reject(
                            new Error("Song audio is empty")
                        );
                    }

                    resolve(Buffer.concat(chunks));
                });

                response.on("error", reject);
            }
        );

        request.on("timeout", () => {
            request.destroy(
                new Error("Song download timed out")
            );
        });

        request.on("error", reject);
    });
};

// ===============================
// TRIM FIRST 50 SECONDS
// ===============================

const trimAudio = async (buffer) => {
    if (!ffmpegPath) {
        throw new Error("FFmpeg is not available");
    }

    const id = crypto.randomUUID();

    const inputPath = path.join(
        os.tmpdir(),
        `${id}-input`
    );

    const outputPath = path.join(
        os.tmpdir(),
        `${id}-output.mp3`
    );

    try {
        await fs.promises.writeFile(inputPath, buffer);

        await execFileAsync(
            ffmpegPath,
            [
                "-y",
                "-i", inputPath,
                "-t", "50",
                "-vn",
                "-c:a", "libmp3lame",
                "-b:a", "192k",
                outputPath,
            ],
            {
                timeout: 120000,
                maxBuffer: 10 * 1024 * 1024,
            }
        );

        const outputBuffer =
            await fs.promises.readFile(outputPath);

        if (!outputBuffer.length) {
            throw new Error("Audio trimming failed");
        }

        return outputBuffer;

    } finally {
        await fs.promises.unlink(inputPath).catch(() => { });
        await fs.promises.unlink(outputPath).catch(() => { });
    }
};

// ===============================
// CLOUDINARY UPLOAD
// ===============================

const uploadToCloudinary = (buffer) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "music-pwa/song-status",
                resource_type: "video",
                format: "mp3",
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }

                resolve(result);
            }
        );

        stream.end(buffer);
    });
};

// ===============================
// DELETE CLOUDINARY AUDIO
// ===============================

const deleteCloudinaryAudio = async (publicId) => {
    if (!publicId) return;

    try {
        await cloudinary.uploader.destroy(
            publicId,
            {
                resource_type: "video",
            }
        );
    } catch (error) {
        console.error(
            "Cloudinary delete error:",
            error.message
        );
    }
};

// ===============================
// CLEAN EXPIRED STATUSES
// ===============================

const cleanExpiredStatuses = async () => {
    try {
        const expiredStatuses = await SongStatus.find({
            expiresAt: {
                $lte: new Date(),
            },
        });

        for (const status of expiredStatuses) {
            await deleteCloudinaryAudio(status.publicId);

            await SongStatus.deleteOne({
                _id: status._id,
            });
        }

        if (expiredStatuses.length > 0) {
            console.log(
                `${expiredStatuses.length} expired statuses cleaned`
            );
        }

    } catch (error) {
        console.error(
            "Status cleanup error:",
            error.message
        );
    }
};

cleanExpiredStatuses();

setInterval(
    cleanExpiredStatuses,
    5 * 60 * 1000
);

// ===============================
// GET PUBLIC STATUSES
// GET /api/song-status
// ===============================

router.get("/", async (req, res) => {
    try {
        const statuses = await SongStatus.find({
            expiresAt: {
                $gt: new Date(),
            },
        })
            .sort({
                createdAt: -1,
            })
            .lean();

        res.json({
            success: true,
            statuses,
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Unable to load song statuses",
        });
    }
});

// ===============================
// CREATE STATUS FROM EXISTING SONG
// POST /api/song-status
// Body: { songId: "..." }
// ===============================

router.post(
    "/",
    protect,
    async (req, res) => {
        let uploadedPublicId = null;

        try {
            const { songId } = req.body;

            // Validate song ID
            if (
                !songId ||
                !mongoose.Types.ObjectId.isValid(songId)
            ) {
                return res.status(400).json({
                    message: "Invalid song ID",
                });
            }

            // Find existing song in database
            const song = await Song.findById(songId);

            if (!song) {
                return res.status(404).json({
                    message: "Selected song not found",
                });
            }

            if (!song.audioUrl) {
                return res.status(400).json({
                    message: "Selected song has no audio",
                });
            }

            // Find logged-in user
            const user = await User.findById(
                req.user.userId
            ).select("username profilePicture");

            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                });
            }

            // Download audio from existing song
            const originalAudio = await downloadSongAudio(
                song.audioUrl
            );

            // Trim automatically to first 50 seconds
            const trimmedAudio = await trimAudio(
                originalAudio
            );

            // Upload trimmed audio to Cloudinary
            const cloudResult = await uploadToCloudinary(
                trimmedAudio
            );

            uploadedPublicId = cloudResult.public_id;

            // Expire after 24 hours
            const expiresAt = new Date(
                Date.now() + 24 * 60 * 60 * 1000
            );

            // Save status
            const status = await SongStatus.create({
                user: user._id,

                username: user.username,

                profilePicture:
                    user.profilePicture || "",

                audioUrl: cloudResult.secure_url,

                publicId: cloudResult.public_id,

                duration: Math.min(
                    Number(cloudResult.duration) || 50,
                    50
                ),

                expiresAt,
            });

            res.status(201).json({
                success: true,
                message: "Song status uploaded successfully",
                status,
            });

        } catch (error) {
            if (uploadedPublicId) {
                await deleteCloudinaryAudio(
                    uploadedPublicId
                );
            }

            console.error(
                "Song status upload error:",
                error
            );

            res.status(500).json({
                message: error.message ||
                    "Song status upload failed",
            });
        }
    }
);

// ===============================
// DELETE OWN STATUS
// DELETE /api/song-status/:id
// ===============================

router.delete(
    "/:id",
    protect,
    async (req, res) => {
        try {
            if (
                !mongoose.Types.ObjectId.isValid(
                    req.params.id
                )
            ) {
                return res.status(400).json({
                    message: "Invalid status ID",
                });
            }

            const status = await SongStatus.findById(
                req.params.id
            );

            if (!status) {
                return res.status(404).json({
                    message: "Status not found",
                });
            }

            if (
                status.user.toString() !==
                req.user.userId.toString()
            ) {
                return res.status(403).json({
                    message: "You can only delete your own status",
                });
            }

            await deleteCloudinaryAudio(
                status.publicId
            );

            await SongStatus.deleteOne({
                _id: status._id,
            });

            res.json({
                success: true,
                message: "Song status deleted successfully",
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message: "Unable to delete status",
            });
        }
    }
);

// ===============================
// ERROR HANDLING
// ===============================

router.use((error, req, res, next) => {
    console.error("Song status route error:", error);

    res.status(400).json({
        message: error.message || "Song status error",
    });
});

module.exports = router;
