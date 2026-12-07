
const multer = require("multer");

// File types
const fileFilter = (req, file, cb) => {
    if (file.fieldname === "audio") {
        const isMp3 =
            file.mimetype === "audio/mpeg" ||
            file.mimetype === "audio/mp3";

        if (isMp3) return cb(null, true);

        return cb(new Error("Only MP3 files are allowed"), false);
    }

    if (file.fieldname === "cover") {
        const allowedImages = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (allowedImages.includes(file.mimetype)) {
            return cb(null, true);
        }

        return cb(
            new Error("Only JPG, PNG or WEBP images are allowed"),
            false
        );
    }

    return cb(new Error("Invalid upload field"), false);
};

// Memory storage: Cloudinary upload abhi nahi hoga
const reelUpload = multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits: {
        fileSize: 500 * 1024,
        files: 2,
    },
});

// Validate both files before Cloudinary upload
const validateReelFileSizes = (req, res, next) => {
    const audio = req.files?.audio?.[0];
    const cover = req.files?.cover?.[0];

    if (!audio) {
        return res.status(400).json({
            message: "Please select an MP3 file",
        });
    }

    if (!cover) {
        return res.status(400).json({
            message: "Please select a cover image",
        });
    }

    if (audio.size > 500 * 1024) {
        return res.status(400).json({
            message: "MP3 must be 500 KB or smaller",
        });
    }

    if (cover.size > 20 * 1024) {
        return res.status(400).json({
            message: "Cover image must be 20 KB or smaller",
        });
    }

    next();
};

module.exports = {
    reelUpload,
    validateReelFileSizes,
};
