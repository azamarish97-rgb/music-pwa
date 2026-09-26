const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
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
const videoPosterRoutes = require("./routes/videoPosterRoutes");

// Recently Played
const recentlyPlayedRoutes = require("./routes/recentlyPlayedRoutes");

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

app.use(express.json());

app.use(
    express.urlencoded({
        extended: true,
    })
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

// Recently Played
app.use(
    "/api/recently-played",
    recentlyPlayedRoutes
);

app.use(
    "/api/video-posters",
    videoPosterRoutes
);

// ===============================
// ROOT ROUTE
// ===============================

app.get("/", (req, res) => {
    res.json({
        message:
            "Music PWA API is running 🎵",
    });
});

// ===============================
// HEALTH CHECK
// ===============================

app.get("/api/health", (req, res) => {
    res.json({
        status: "OK",
        server: "Music PWA API",

        cloudinary:
            process.env.CLOUDINARY_CLOUD_NAME
                ? "Configured"
                : "Not configured",
    });
});

// ===============================
// ERROR HANDLING
// ===============================

app.use(notFound);
app.use(errorHandler);

// ===============================
// PORT
// ===============================

const PORT =
    process.env.PORT || 5000;

// ===============================
// MONGODB + SERVER
// ===============================

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log(
            "MongoDB Connected ✅"
        );

        console.log(
            "Cloudinary:",
            process.env.CLOUDINARY_CLOUD_NAME
                ? "Configured ✅"
                : "NOT CONFIGURED ❌"
        );

        app.listen(
            PORT,
            "0.0.0.0",
            () => {
                console.log(
                    `Server running on port ${PORT}`
                );
            }
        );
    })
    .catch((error) => {
        console.error(
            "MongoDB connection failed ❌"
        );

        console.error(
            error.message
        );
    });