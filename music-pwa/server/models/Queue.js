const mongoose = require("mongoose");

const queueSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },

        songs: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Song",
            },
        ],

        currentIndex: {
            type: Number,
            default: 0,
        },

        repeatMode: {
            type: String,
            enum: [
                "off",
                "one",
                "all",
            ],
            default: "off",
        },

        shuffle: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model(
    "Queue",
    queueSchema
);
