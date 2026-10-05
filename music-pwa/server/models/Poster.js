const mongoose = require("mongoose");

const posterSchema = new mongoose.Schema(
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

        imageUrl: {
            type: String,
            required: true,
        },

        link: {
            type: String,
            default: "",
            trim: true,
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

module.exports = mongoose.model("Poster", posterSchema);