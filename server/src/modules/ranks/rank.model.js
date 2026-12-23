
const mongoose = require("mongoose");

const rankSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        code: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            uppercase: true
        },

        level: {
            type: Number,
            required: true,
            unique: true,
            min: 1
        },

        description: {
            type: String,
            trim: true,
            default: ""
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

const Rank = mongoose.model("Rank", rankSchema);

module.exports = Rank;
