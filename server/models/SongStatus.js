const mongoose = require("mongoose");

const songStatusSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        username: {
            type: String,
            required: true,
        },

        profilePicture: {
            type: String,
            default: "",
        },

        audioUrl: {
            type: String,
            required: true,
        },

        publicId: {
            type: String,
            required: true,
        },

        duration: {
            type: Number,
            default: 0,
        },

        expiresAt: {
            type: Date,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model(
    "SongStatus",
    songStatusSchema
);