const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("cloudinary").v2;

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

console.log("Cloudinary configured:", {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME ? "YES" : "NO",
    api_key: process.env.CLOUDINARY_API_KEY ? "YES" : "NO",
    api_secret: process.env.CLOUDINARY_API_SECRET ? "YES" : "NO",
});

const storage = new CloudinaryStorage({
    cloudinary: cloudinary,

    params: async (req, file) => {
        let folder = "music-pwa";
        let resourceType = "image";

        if (file.fieldname === "audio") {
            folder = "music-pwa/audio";
            resourceType = "video";
        }

        if (file.fieldname === "cover") {
            folder = "music-pwa/covers";
            resourceType = "image";
        }

        if (file.fieldname === "image") {
            folder = "music-pwa/posters";
            resourceType = "image";
        }

        if (file.fieldname === "profilePicture") {
            folder = "music-pwa/profile";
            resourceType = "image";
        }

        return {
            folder,
            resource_type: resourceType,
        };
    },
});

const fileFilter = (req, file, cb) => {
    const audioTypes = [
        "audio/mpeg",
        "audio/mp3",
        "audio/wav",
        "audio/ogg",
        "audio/mp4",
        "audio/x-m4a",
    ];

    const imageTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
    ];

    if (file.fieldname === "audio") {
        if (audioTypes.includes(file.mimetype)) {
            return cb(null, true);
        }

        return cb(
            new Error("Only MP3, WAV, OGG or M4A audio files are allowed"),
            false
        );
    }

    if (
        file.fieldname === "cover" ||
        file.fieldname === "image" ||
        file.fieldname === "profilePicture"
    ) {
        if (imageTypes.includes(file.mimetype)) {
            return cb(null, true);
        }

        return cb(
            new Error("Only JPG, PNG or WEBP images are allowed"),
            false
        );
    }

    return cb(
        new Error(`Invalid upload field: ${file.fieldname}`),
        false
    );
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 50 * 1024 * 1024,
        files: 2,
    },
});

module.exports = upload;