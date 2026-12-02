const multer = require("multer");


// ===============================
// 404 NOT FOUND
// ===============================

const notFound = (
    req,
    res,
    next
) => {

    res.status(404).json({
        message:
            `Route not found: ${req.method} ${req.originalUrl}`,
    });
};


// ===============================
// GLOBAL ERROR HANDLER
// ===============================

const errorHandler = (
    error,
    req,
    res,
    next
) => {

    console.error(
        "Server Error:",
        error
    );


    // =========================
    // MULTER ERROR
    // =========================

    if (
        error instanceof
        multer.MulterError
    ) {

        if (
            error.code ===
            "LIMIT_FILE_SIZE"
        ) {
            return res.status(400).json({
                message:
                    "File size is too large. Maximum 50MB allowed.",
            });
        }

        return res.status(400).json({
            message:
                error.message ||
                "File upload error",
        });
    }


    // =========================
    // CUSTOM UPLOAD ERROR
    // =========================

    if (
        error.message?.includes(
            "Only MP3"
        ) ||
        error.message?.includes(
            "Only JPG"
        ) ||
        error.message?.includes(
            "Invalid upload field"
        )
    ) {

        return res.status(400).json({
            message:
                error.message,
        });
    }


    // =========================
    // MONGOOSE INVALID ID
    // =========================

    if (
        error.name ===
        "CastError"
    ) {

        return res.status(400).json({
            message:
                "Invalid ID",
        });
    }


    // =========================
    // MONGOOSE VALIDATION
    // =========================

    if (
        error.name ===
        "ValidationError"
    ) {

        return res.status(400).json({
            message:
                Object.values(
                    error.errors
                )
                    .map(
                        (err) =>
                            err.message
                    )
                    .join(", "),
        });
    }


    // =========================
    // DEFAULT ERROR
    // =========================

    res.status(
        error.statusCode || 500
    ).json({

        message:
            error.message ||
            "Internal server error",
    });
};


module.exports = {
    notFound,
    errorHandler,
};