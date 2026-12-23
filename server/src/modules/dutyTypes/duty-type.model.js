
const mongoose = require("mongoose");

const dutyTypeSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        code: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true
        },

        operatingDays: {
            type: String,
            required: true,
            enum: [
                "EXCEPT_FRIDAY_MONDAY",
                "SUNDAY_WEDNESDAY",
                "DAILY"
            ]
        },

        defaultOfficers: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

const DutyType = mongoose.model("DutyType", dutyTypeSchema);

module.exports = DutyType;
