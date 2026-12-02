const mongoose = require("mongoose");

const songSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },

        artist: {
            type: String,
            required: true,
            trim: true,
        },

        album: {
            type: String,
            default: "Unknown Album",
            trim: true,
        },

        genre: {
            type: String,
            default: "Unknown",
            trim: true,
        },

        audioUrl: {
            type: String,
            required: true,
        },

        coverUrl: {
            type: String,
            default: "",
        },

        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        plays: {
            type: Number,
            default: 0,
        },

        likes: {
            type: Number,
            default: 0,
        },

        featured: {
            type: Boolean,
            default: false,
        },

        trending: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model(
    "Song",
    songSchema
);