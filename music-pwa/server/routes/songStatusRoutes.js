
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
const MAX_STATUSES = 3;
const STATUS_DURATION = 24 * 60 * 60 * 1000;
const CLIP_LENGTH = 50;
const MAX_START_TIME = 24 * 60 * 60;

// ===============================
// AVAILABLE MOODS
// ===============================

const ALLOWED_MOODS = {
    "Love": "ðŸ˜",
    "Romantic": "â¤ï¸",
    "Cute": "ðŸ¥°",
    "Happy": "ðŸ˜Š",
    "Party": "ðŸ¥³",
    "Energetic": "ðŸ”¥",
    "Cool": "ðŸ˜Ž",
    "Motivated": "ðŸ’ª",
    "Sad": "ðŸ˜¢",
    "Heartbroken": "ðŸ’”",
    "Emotional": "ðŸ¥º",
    "Lonely": "ðŸ˜”",
    "Angry": "ðŸ˜¡",
    "Crazy": "ðŸ¤¯",
    "Sleepy": "ðŸ˜´",
    "Peaceful": "ðŸ§˜",
    "Rainy": "ðŸŒ§ï¸",
    "Night Vibes": "ðŸŒ™",
    "Dreamy": "âœ¨",
    "Grateful": "ðŸ™",
};

// ===============================
// CLOUDINARY
// ===============================

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ===============================
// NOTE VALIDATION
// ===============================

const validateNote = (note) => {
    if (note === undefined || note === null) {
        return {
            valid: true,
            note: "",
        };
    }

    if (typeof note !== "string") {
        return {
            valid: false,
            message: "Invalid note",
        };
    }

    const cleanNote = note.trim();

    const words = cleanNote
        ? cleanNote.split(/\s+/)
        : [];

    if (words.length > 20) {
        return {
            valid: false,
            message: "Note cannot contain more than 20 words",
        };
    }

    if (cleanNote.length > 300) {
        return {
            valid: false,
            message: "Note is too long",
        };
    }

    return {
        valid: true,
        note: cleanNote,
    };
};

// ===============================
// MOOD VALIDATION
// ===============================

const validateMood = (mood, moodEmoji) => {
    if (!mood && !moodEmoji) {
        return {
            valid: true,
            mood: "",
            moodEmoji: "",
        };
    }

    if (
        typeof mood !== "string" ||
        typeof moodEmoji !== "string" ||
        ALLOWED_MOODS[mood] !== moodEmoji
    ) {
        return {
            valid: false,
            message: "Invalid mood selection",
        };
    }

    return {
        valid: true,
        mood,
        moodEmoji,
    };
};

// ===============================
// COUNT ACTIVE STATUSES
// ===============================

const getActiveStatusCount = async (userId) => {
    return await SongStatus.countDocuments({
        user: userId,
        expiresAt: {
            $gt: new Date(),
        },
    });
};

// ===============================
// DOWNLOAD EXISTING SONG
// ===============================

const downloadSongAudio = (audioUrl) => {
    return new Promise((resolve, reject) => {
        let parsedUrl;

        try {
            parsedUrl = new URL(audioUrl);
        } catch {
            return reject(
                new Error("Invalid song audio URL")
            );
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
            { timeout: 60000 },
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

                if (contentLength > MAX_AUDIO_SIZE) {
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
// GET ORIGINAL AUDIO DURATION
// ===============================

const getAudioDuration = async (buffer) => {
    if (!ffmpegPath) {
        throw new Error("FFmpeg is not available");
    }

    const id = crypto.randomUUID();

    const inputPath = path.join(
        os.tmpdir(),
        `${id}-duration-input.mp3`
    );

    try {
        await fs.promises.writeFile(
            inputPath,
            buffer
        );

        let output = "";

        try {
            const result = await execFileAsync(
                ffmpegPath,
                [
                    "-hide_banner",
                    "-i",
                    inputPath,
                    "-f",
                    "null",
                    "-",
                ],
                {
                    timeout: 120000,
                    maxBuffer: 10 * 1024 * 1024,
                }
            );

            output =
                `${result.stdout || ""}\n${result.stderr || ""}`;

        } catch (error) {
            output =
                `${error.stdout || ""}\n${error.stderr || ""}`;
        }

        const match = output.match(
            /Duration:\s*(\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)/
        );

        if (!match) {
            throw new Error(
                "Unable to detect song duration"
            );
        }

        const duration =
            Number(match[1]) * 3600 +
            Number(match[2]) * 60 +
            Number(match[3]);

        if (
            !Number.isFinite(duration) ||
            duration <= 0
        ) {
            throw new Error("Invalid song duration");
        }

        return duration;

    } finally {
        await fs.promises.unlink(inputPath).catch(() => { });
    }
};

// ===============================
// TRIM SELECTED 50 SECONDS
// ===============================

const trimAudio = async (buffer, startTime) => {
    if (!ffmpegPath) {
        throw new Error("FFmpeg is not available");
    }

    const id = crypto.randomUUID();

    const inputPath = path.join(
        os.tmpdir(),
        `${id}-input.mp3`
    );

    const outputPath = path.join(
        os.tmpdir(),
        `${id}-output.mp3`
    );

    try {
        await fs.promises.writeFile(
            inputPath,
            buffer
        );

        await execFileAsync(
            ffmpegPath,
            [
                "-y",
                "-i", inputPath,
                "-ss", String(startTime),
                "-t", String(CLIP_LENGTH),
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

        const outputBuffer = await fs.promises.readFile(
            outputPath
        );

        if (!outputBuffer.length) {
            throw new Error(
                "Unable to trim audio at the selected position"
            );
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
// ===============================

router.get("/", async (req, res) => {
    try {
        const statuses = await SongStatus.find({
            expiresAt: {
                $gt: new Date(),
            },
        })
            .populate(
                "likes",
                "username profilePicture"
            )
            .sort({ createdAt: -1 })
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
// GET MY ACTIVE STATUSES
// ===============================

router.get(
    "/my",
    protect,
    async (req, res) => {
        try {
            const statuses = await SongStatus.find({
                user: req.user.userId,
                expiresAt: {
                    $gt: new Date(),
                },
            })
                .populate(
                    "likes",
                    "username profilePicture"
                )
                .sort({ createdAt: -1 })
                .lean();

            res.json({
                success: true,
                statuses,
                limit: MAX_STATUSES,
                remaining: Math.max(
                    0,
                    MAX_STATUSES - statuses.length
                ),
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message: "Unable to load your statuses",
            });
        }
    }
);

// ===============================
// CREATE STATUS FROM EXISTING SONG
// ===============================

router.post(
    "/",
    protect,
    async (req, res) => {
        let uploadedPublicId = null;

        try {
            const {
                songId,
                mood,
                moodEmoji,
                startTime,
            } = req.body;

            // Validate starting time
            const selectedStartTime = Number(startTime);

            if (
                startTime === undefined ||
                startTime === null ||
                startTime === "" ||
                !Number.isFinite(selectedStartTime) ||
                selectedStartTime < 0 ||
                selectedStartTime > MAX_START_TIME
            ) {
                return res.status(400).json({
                    message: "Invalid audio starting time",
                });
            }

            // Validate song ID
            if (
                !songId ||
                !mongoose.Types.ObjectId.isValid(songId)
            ) {
                return res.status(400).json({
                    message: "Invalid song ID",
                });
            }

            // Validate note
            const noteResult = validateNote(
                req.body.note
            );

            if (!noteResult.valid) {
                return res.status(400).json({
                    message: noteResult.message,
                });
            }

            // Validate mood
            const moodResult = validateMood(
                mood,
                moodEmoji
            );

            if (!moodResult.valid) {
                return res.status(400).json({
                    message: moodResult.message,
                });
            }

            const cleanNote = noteResult.note;

            // Check active status limit
            const existingCount = await getActiveStatusCount(
                req.user.userId
            );

            if (existingCount >= MAX_STATUSES) {
                return res.status(400).json({
                    success: false,
                    limitReached: true,
                    message:
                        "You already have 3 active statuses. Delete an old status before uploading a new one.",
                    activeCount: existingCount,
                    limit: MAX_STATUSES,
                });
            }

            // Find song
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

            // Download original song
            const originalAudio = await downloadSongAudio(
                song.audioUrl
            );

            // Detect actual original duration
            const originalDuration = await getAudioDuration(
                originalAudio
            );

            let finalAudio;
            let expectedDuration;

            // Short songs: upload complete original audio
            if (originalDuration <= CLIP_LENGTH) {
                finalAudio = originalAudio;
                expectedDuration = originalDuration;

                console.log(
                    `Short song detected: ${originalDuration.toFixed(2)}s. Uploading full audio.`
                );
            }

            // 50 seconds or longer: selected 50-second clip
            else {
                if (
                    selectedStartTime + CLIP_LENGTH >
                    originalDuration + 0.05
                ) {
                    return res.status(400).json({
                        message:
                            "Selected 50-second portion is outside the song duration.",
                    });
                }

                finalAudio = await trimAudio(
                    originalAudio,
                    selectedStartTime
                );

                expectedDuration = CLIP_LENGTH;

                console.log(
                    `Long song detected: ${originalDuration.toFixed(2)}s. Uploading selected 50-second clip.`
                );
            }

            // Upload final audio
            const cloudResult = await uploadToCloudinary(
                finalAudio
            );

            uploadedPublicId = cloudResult.public_id;

            const uploadedDuration = Number(
                cloudResult.duration
            );

            if (
                !Number.isFinite(uploadedDuration) ||
                uploadedDuration <= 0
            ) {
                throw new Error(
                    "Unable to verify uploaded audio duration"
                );
            }

            // Verify long song clip duration
            if (
                expectedDuration === CLIP_LENGTH &&
                uploadedDuration < 49
            ) {
                throw new Error(
                    "Selected portion does not contain 50 seconds. Please choose another starting point."
                );
            }

            // Check limit again before saving
            const latestCount = await getActiveStatusCount(
                user._id
            );

            if (latestCount >= MAX_STATUSES) {
                await deleteCloudinaryAudio(uploadedPublicId);

                uploadedPublicId = null;

                return res.status(400).json({
                    success: false,
                    limitReached: true,
                    message:
                        "You already have 3 active statuses. Delete an old status before uploading a new one.",
                    activeCount: latestCount,
                    limit: MAX_STATUSES,
                });
            }

            // Expire after 24 hours
            const expiresAt = new Date(
                Date.now() + STATUS_DURATION
            );

            // Save status
            const status = await SongStatus.create({
                user: user._id,

                username: user.username,

                profilePicture:
                    user.profilePicture || "",

                note: cleanNote,

                mood: moodResult.mood,
                moodEmoji: moodResult.moodEmoji,

                audioUrl: cloudResult.secure_url,

                publicId: cloudResult.public_id,

                duration: Math.min(
                    uploadedDuration,
                    CLIP_LENGTH
                ),

                likes: [],

                expiresAt,
            });

            uploadedPublicId = null;

            const activeCount = await getActiveStatusCount(
                user._id
            );

            res.status(201).json({
                success: true,
                message: "Song status uploaded successfully",
                status,
                activeCount,
                remaining: Math.max(
                    0,
                    MAX_STATUSES - activeCount
                ),
                limit: MAX_STATUSES,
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
                message:
                    error.message ||
                    "Song status upload failed",
            });
        }
    }
);

// ===============================
// LIKE / UNLIKE STATUS
// ===============================

router.post(
    "/:id/like",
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

            const status = await SongStatus.findOne({
                _id: req.params.id,
                expiresAt: {
                    $gt: new Date(),
                },
            });

            if (!status) {
                return res.status(404).json({
                    message: "Status not found or expired",
                });
            }

            const userId = req.user.userId.toString();

            const alreadyLiked = status.likes.some(
                (id) => id.toString() === userId
            );

            if (alreadyLiked) {
                await SongStatus.updateOne(
                    {
                        _id: status._id,
                    },
                    {
                        $pull: {
                            likes: req.user.userId,
                        },
                    }
                );

            } else {
                await SongStatus.updateOne(
                    {
                        _id: status._id,
                    },
                    {
                        $addToSet: {
                            likes: req.user.userId,
                        },
                    }
                );
            }

            const updatedStatus = await SongStatus.findById(
                status._id
            ).populate(
                "likes",
                "username profilePicture"
            );

            res.json({
                success: true,
                liked: !alreadyLiked,
                likes: updatedStatus.likes,
                totalLikes: updatedStatus.likes.length,
            });

        } catch (error) {
            console.error(
                "Status like error:",
                error
            );

            res.status(500).json({
                message: "Unable to update status like",
            });
        }
    }
);

// ===============================
// DELETE OWN STATUS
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

            // Only owner can delete
            if (
                status.user.toString() !==
                req.user.userId.toString()
            ) {
                return res.status(403).json({
                    message:
                        "You can only delete your own status",
                });
            }

            await deleteCloudinaryAudio(
                status.publicId
            );

            await SongStatus.deleteOne({
                _id: status._id,
            });

            const activeCount = await getActiveStatusCount(
                req.user.userId
            );

            res.json({
                success: true,
                message: "Song status deleted successfully",
                activeCount,
                remaining: Math.max(
                    0,
                    MAX_STATUSES - activeCount
                ),
                limit: MAX_STATUSES,
            });

        } catch (error) {
            console.error(
                "Status delete error:",
                error
            );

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
    console.error(
        "Song status route error:",
        error
    );

    res.status(400).json({
        message:
            error.message || "Song status error",
    });
});

module.exports = router;

