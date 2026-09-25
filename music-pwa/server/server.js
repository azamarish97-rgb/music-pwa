const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");

require("dotenv").config();

// ===============================
// ROUTES
// ===============================

const authRoutes = require("./routes/authRoutes");
const songRoutes = require("./routes/songRoutes");
const adminRoutes = require("./routes/adminRoutes");
const userRoutes = require("./routes/userRoutes");
const homeRoutes = require("./routes/homeRoutes");
const playlistRoutes = require("./routes/playlistRoutes");
const queueRoutes = require("./routes/queueRoutes");
const suggestionRoutes = require("./routes/suggestionRoutes");

// ===============================
// ERROR MIDDLEWARE
// ===============================

const {
    notFound,
    errorHandler,
} = require("./middleware/errorMiddleware");

// ===============================
// APP
// ===============================

const app = express();

// ===============================
// BASIC MIDDLEWARE
// ===============================

app.use(cors());

app.use(
    express.json()
);

app.use(
    express.urlencoded({
        extended: true,
    })
);

// ===============================
// UPLOAD PATHS
// ===============================

const uploadsPath = path.resolve(
    __dirname,
    "uploads"
);

const audioPath = path.join(
    uploadsPath,
    "audio"
);

const coversPath = path.join(
    uploadsPath,
    "covers"
);

const postersPath = path.join(
    uploadsPath,
    "posters"
);

console.log(
    "Uploads folder:",
    uploadsPath
);

console.log(
    "Audio folder:",
    audioPath
);

console.log(
    "Covers folder:",
    coversPath
);

console.log(
    "Posters folder:",
    postersPath
);

// ===============================
// CHECK UPLOAD FOLDERS
// ===============================

if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(
        uploadsPath,
        {
            recursive: true,
        }
    );
}

if (!fs.existsSync(audioPath)) {
    fs.mkdirSync(
        audioPath,
        {
            recursive: true,
        }
    );
}

if (!fs.existsSync(coversPath)) {
    fs.mkdirSync(
        coversPath,
        {
            recursive: true,
        }
    );
}

if (!fs.existsSync(postersPath)) {
    fs.mkdirSync(
        postersPath,
        {
            recursive: true,
        }
    );
}

// ===============================
// STATIC FILES
// ===============================

app.use(
    "/uploads",
    express.static(
        uploadsPath
    )
);

// ===============================
// EXPLICIT AUDIO ROUTE
// ===============================

app.get(
    "/uploads/audio/:filename",
    (req, res) => {
        const filename =
            path.basename(
                req.params.filename
            );

        const filePath =
            path.join(
                audioPath,
                filename
            );

        console.log(
            "Audio request:",
            filePath
        );

        if (
            !fs.existsSync(
                filePath
            )
        ) {
            console.log(
                "Audio file NOT found ❌"
            );

            return res.status(404).json({
                message:
                    "Audio file not found",
                file: filename,
            });
        }

        console.log(
            "Audio file found ✅"
        );

        res.sendFile(
            filePath
        );
    }
);

// ===============================
// EXPLICIT COVER ROUTE
// ===============================

app.get(
    "/uploads/covers/:filename",
    (req, res) => {
        const filename =
            path.basename(
                req.params.filename
            );

        const filePath =
            path.join(
                coversPath,
                filename
            );

        if (
            !fs.existsSync(
                filePath
            )
        ) {
            return res.status(404).json({
                message:
                    "Cover file not found",
            });
        }

        res.sendFile(
            filePath
        );
    }
);

// ===============================
// EXPLICIT POSTER ROUTE
// ===============================

app.get(
    "/uploads/posters/:filename",
    (req, res) => {
        const filename =
            path.basename(
                req.params.filename
            );

        const filePath =
            path.join(
                postersPath,
                filename
            );

        if (
            !fs.existsSync(
                filePath
            )
        ) {
            return res.status(404).json({
                message:
                    "Poster file not found",
            });
        }

        res.sendFile(
            filePath
        );
    }
);

// ===============================
// API ROUTES
// ===============================

app.use(
    "/api/auth",
    authRoutes
);

app.use(
    "/api/songs",
    songRoutes
);

app.use(
    "/api/admin",
    adminRoutes
);

app.use(
    "/api/user",
    userRoutes
);

app.use(
    "/api/home",
    homeRoutes
);

app.use(
    "/api/playlists",
    playlistRoutes
);

app.use(
    "/api/queue",
    queueRoutes
);

app.use(
    "/api/suggestions",
    suggestionRoutes
);

// ===============================
// ROOT ROUTE
// ===============================

app.get(
    "/",
    (req, res) => {
        res.json({
            message:
                "Music PWA API is running 🎵",
        });
    }
);

// ===============================
// HEALTH CHECK
// ===============================

app.get(
    "/api/health",
    (req, res) => {
        res.json({
            status: "OK",
            server:
                "Music PWA API",
            uploads:
                uploadsPath,
        });
    }
);

// ===============================
// ERROR HANDLING
// ===============================

app.use(
    notFound
);

app.use(
    errorHandler
);

// ===============================
// PORT
// ===============================

const PORT =
    process.env.PORT || 5000;

// ===============================
// MONGODB + SERVER
// ===============================

mongoose
    .connect(
        process.env.MONGO_URI
    )
    .then(() => {
        console.log(
            "MongoDB Connected ✅"
        );

        app.listen(PORT, "0.0.0.0", () => {
            console.log(
                `Server running on port ${PORT}`
            );
        });
    })
    .catch(
        (error) => {
            console.error(
                "MongoDB connection failed ❌"
            );

            console.error(
                error.message
            );
        }
    );