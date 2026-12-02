const mongoose = require("mongoose");

const videoPosterSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            default: "",
            trim: true,
        },

        subtitle: {
            type: String,
            default: "",
            trim: true,
        },

        thumbnailUrl: {
            type: String,
            required: true,
        },

        videoUrl: {
            type: String,
            required: true,
        },

        order: {
            type: Number,
            default: 0,
        },

        active: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model(
    "VideoPoster",
    videoPosterSchema
);