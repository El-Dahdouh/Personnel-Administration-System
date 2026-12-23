
const mongoose = require("mongoose");

const leaveLockSchema = new mongoose.Schema(
    {
        officer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
            immutable: true
        },

        lockVersion: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

module.exports = mongoose.model("LeaveLock", leaveLockSchema);
