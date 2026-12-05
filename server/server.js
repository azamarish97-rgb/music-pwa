
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");

require("dotenv").config();

// ==================================
// EXISTING ROUTES
// ==================================

const authRoutes = require("./routes/authRoutes");
const songRoutes = require("./routes/songRoutes");
const adminRoutes = require("./routes/adminRoutes");
const userRoutes = require("./routes/userRoutes");
const homeRoutes = require("./routes/homeRoutes");
const playlistRoutes = require("./routes/playlistRoutes");
const queueRoutes = require("./routes/queueRoutes");
const suggestionRoutes = require("./routes/suggestionRoutes");
const videoPosterRoutes = require("./routes/videoPosterRoutes");
const recentlyPlayedRoutes = require("./routes/recentlyPlayedRoutes");
const songStatusRoutes = require("./routes/songStatusRoutes");

// ==================================
// MUSIC DICE SOCKET
// ==================================

const setupMusicDiceSocket = require("./socket/musicDiceSocket");

// ==================================
// ERROR MIDDLEWARE
// ==================================

const {
    notFound,
    errorHandler,
} = require("./middleware/errorMiddleware");

// ==================================
// EXPRESS APP
// ==================================

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==================================
// HTTP SERVER
// ==================================

const server = http.createServer(app);

// ==================================
// SOCKET.IO SERVER
// ==================================

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"],
    },
    transports: ["websocket", "polling"],
});

// Initialize Music Dice Party
setupMusicDiceSocket(io);

// ==================================
// API ROUTES
// ==================================

app.use("/api/auth", authRoutes);
app.use("/api/songs", songRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/user", userRoutes);
app.use("/api/home", homeRoutes);
app.use("/api/playlists", playlistRoutes);
app.use("/api/queue", queueRoutes);
app.use("/api/suggestions", suggestionRoutes);
app.use("/api/recently-played", recentlyPlayedRoutes);
app.use("/api/video-posters", videoPosterRoutes);
app.use("/api/song-status", songStatusRoutes);

// ==================================
// ROOT ROUTE
// ==================================

app.get("/", (req, res) => {
    res.json({
        message: "Music PWA API is running 🎵",
    });
});

// ==================================
// HEALTH CHECK
// ==================================

app.get("/api/health", (req, res) => {
    res.json({
        status: "OK",
        server: "Music PWA API",
        cloudinary: process.env.CLOUDINARY_CLOUD_NAME
            ? "Configured"
            : "Not configured",
        socketIO: "Enabled",
    });
});

// ==================================
// ERROR HANDLING
// ==================================

app.use(notFound);
app.use(errorHandler);

// ==================================
// DATABASE + START SERVER
// ==================================

const PORT = process.env.PORT || 5000;

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected ✅");

        console.log(
            "Cloudinary:",
            process.env.CLOUDINARY_CLOUD_NAME
                ? "Configured ✅"
                : "NOT CONFIGURED ❌"
        );

        server.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT} 🚀`);
            console.log("Socket.IO Music Dice Party ready 🎲");
        });
    })
    .catch((error) => {
        console.error("MongoDB connection failed ❌");
        console.error(error.message);
    });
