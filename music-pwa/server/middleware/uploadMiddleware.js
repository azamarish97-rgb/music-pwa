const multer = require("multer");
const path = require("path");
const fs = require("fs");

// ==========================================
// UPLOAD DIRECTORIES
// ==========================================

const uploadsDir = path.join(
    __dirname,
    "../uploads"
);

const audioDir = path.join(
    uploadsDir,
    "audio"
);

const coverDir = path.join(
    uploadsDir,
    "covers"
);

const posterDir = path.join(
    uploadsDir,
    "posters"
);

// ==========================================
// CREATE DIRECTORIES
// ==========================================

[
    uploadsDir,
    audioDir,
    coverDir,
    posterDir,
].forEach((directory) => {
    if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, {
            recursive: true,
        });
    }
});

// ==========================================
// STORAGE
// ==========================================

const storage =
    multer.diskStorage({
        destination: (
            req,
            file,
            cb
        ) => {
            console.log(
                "Uploading field:",
                file.fieldname
            );

            if (
                file.fieldname ===
                "audio"
            ) {
                console.log(
                    "Saving audio to:",
                    audioDir
                );

                return cb(
                    null,
                    audioDir
                );
            }

            if (
                file.fieldname ===
                "cover"
            ) {
                console.log(
                    "Saving cover to:",
                    coverDir
                );

                return cb(
                    null,
                    coverDir
                );
            }

            if (
                file.fieldname ===
                "image"
            ) {
                return cb(
                    null,
                    posterDir
                );
            }

            if (
                file.fieldname ===
                "profilePicture"
            ) {
                return cb(
                    null,
                    coverDir
                );
            }

            return cb(
                new Error(
                    `Invalid upload field: ${file.fieldname}`
                )
            );
        },

        filename: (
            req,
            file,
            cb
        ) => {
            const extension =
                path
                    .extname(
                        file.originalname
                    )
                    .toLowerCase();

            const uniqueName =
                Date.now() +
                "-" +
                Math.round(
                    Math.random() *
                    1e9
                ) +
                extension;

            cb(
                null,
                uniqueName
            );
        },
    });

// ==========================================
// FILE TYPES
// ==========================================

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

// ==========================================
// FILE FILTER
// ==========================================

const fileFilter = (
    req,
    file,
    cb
) => {
    if (
        file.fieldname ===
        "audio"
    ) {
        if (
            audioTypes.includes(
                file.mimetype
            )
        ) {
            return cb(
                null,
                true
            );
        }

        return cb(
            new Error(
                "Only MP3, WAV, OGG or M4A audio files are allowed"
            ),
            false
        );
    }

    if (
        file.fieldname ===
        "cover" ||
        file.fieldname ===
        "image" ||
        file.fieldname ===
        "profilePicture"
    ) {
        if (
            imageTypes.includes(
                file.mimetype
            )
        ) {
            return cb(
                null,
                true
            );
        }

        return cb(
            new Error(
                "Only JPG, PNG or WEBP images are allowed"
            ),
            false
        );
    }

    return cb(
        new Error(
            `Invalid upload field: ${file.fieldname}`
        ),
        false
    );
};

// ==========================================
// MULTER
// ==========================================

const upload = multer({
    storage,
    fileFilter,

    limits: {
        fileSize:
            50 * 1024 * 1024,

        files: 2,
    },
});

module.exports = upload;