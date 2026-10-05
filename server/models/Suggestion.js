const mongoose = require("mongoose");

const suggestionSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            default: "Anonymous",
            trim: true,
            maxlength: 50,
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500,
        },

        deleteToken: {
            type: String,
            required: true,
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


// Automatically delete after 5 days
suggestionSchema.index(
    {
        expiresAt: 1,
    },
    {
        expireAfterSeconds: 0,
    }
);


module.exports = mongoose.model(
    "Suggestion",
    suggestionSchema
);