const express = require("express");

const VideoPoster = require("../models/VideoPoster");
const upload = require("../middleware/uploadMiddleware");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// Public - active video posters
router.get("/", async (req, res) => {
    try {
        const videos = await VideoPoster.find({
            active: true,
        }).sort({
            order: 1,
            createdAt: -1,
        });

        res.json(videos);
    } catch (error) {
        console.error("Video posters GET error:", error);

        res.status(500).json({
            message: "Failed to load video posters",
        });
    }
});

// Admin - all video posters
router.get("/all", protect, adminOnly, async (req, res) => {
    try {
        const videos = await VideoPoster.find().sort({
            order: 1,
            createdAt: -1,
        });

        res.json(videos);
    } catch (error) {
        console.error(
            "Admin video posters GET error:",
            error
        );

        res.status(500).json({
            message: "Failed to load video posters",
        });
    }
});

// Admin - create
router.post(
    "/",
    protect,
    adminOnly,
    upload.fields([
        {
            name: "video",
            maxCount: 1,
        },
        {
            name: "thumbnail",
            maxCount: 1,
        },
    ]),
    async (req, res) => {
        try {
            const videoFile =
                req.files?.video?.[0];

            const thumbnailFile =
                req.files?.thumbnail?.[0];

            if (!videoFile) {
                return res.status(400).json({
                    message: "Video is required",
                });
            }

            if (!thumbnailFile) {
                return res.status(400).json({
                    message: "Thumbnail is required",
                });
            }

            const videoPoster =
                await VideoPoster.create({
                    title: req.body.title || "",
                    subtitle: req.body.subtitle || "",
                    thumbnailUrl:
                        thumbnailFile.path,
                    videoUrl: videoFile.path,
                    order:
                        Number(req.body.order) || 0,
                    active:
                        req.body.active !== "false",
                });

            res.status(201).json(
                videoPoster
            );
        } catch (error) {
            console.error(
                "Create video poster error:",
                error
            );

            res.status(500).json({
                message:
                    error.message ||
                    "Failed to create video poster",
            });
        }
    }
);

// Admin - update
router.put(
    "/:id",
    protect,
    adminOnly,
    upload.fields([
        {
            name: "video",
            maxCount: 1,
        },
        {
            name: "thumbnail",
            maxCount: 1,
        },
    ]),
    async (req, res) => {
        try {
            const videoPoster =
                await VideoPoster.findById(
                    req.params.id
                );

            if (!videoPoster) {
                return res.status(404).json({
                    message:
                        "Video poster not found",
                });
            }

            if (req.body.title !== undefined) {
                videoPoster.title =
                    req.body.title;
            }

            if (
                req.body.subtitle !==
                undefined
            ) {
                videoPoster.subtitle =
                    req.body.subtitle;
            }

            if (req.body.order !== undefined) {
                videoPoster.order =
                    Number(req.body.order) || 0;
            }

            if (req.body.active !== undefined) {
                videoPoster.active =
                    req.body.active !== "false";
            }

            const videoFile =
                req.files?.video?.[0];

            const thumbnailFile =
                req.files?.thumbnail?.[0];

            if (videoFile) {
                videoPoster.videoUrl =
                    videoFile.path;
            }

            if (thumbnailFile) {
                videoPoster.thumbnailUrl =
                    thumbnailFile.path;
            }

            await videoPoster.save();

            res.json(videoPoster);
        } catch (error) {
            console.error(
                "Update video poster error:",
                error
            );

            res.status(500).json({
                message:
                    error.message ||
                    "Failed to update video poster",
            });
        }
    }
);

// Admin - delete
router.delete(
    "/:id",
    protect,
    adminOnly,
    async (req, res) => {
        try {
            const videoPoster =
                await VideoPoster.findByIdAndDelete(
                    req.params.id
                );

            if (!videoPoster) {
                return res.status(404).json({
                    message:
                        "Video poster not found",
                });
            }

            res.json({
                message:
                    "Video poster deleted successfully",
            });
        } catch (error) {
            console.error(
                "Delete video poster error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to delete video poster",
            });
        }
    }
);

module.exports = router;