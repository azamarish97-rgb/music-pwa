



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

        note: {
            type: String,
            trim: true,
            default: "",
            maxlength: 300,
        },

        mood: {
            type: String,
            default: "",
            trim: true,
        },

        moodEmoji: {
            type: String,
            default: "",
            trim: true,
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

        // Users who liked this status
        likes: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
        ],

        expiresAt: {
            type: Date,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

songStatusSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

module.exports = mongoose.model(
    "SongStatus",
    songStatusSchema
);
