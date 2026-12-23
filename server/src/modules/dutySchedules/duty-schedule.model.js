
const mongoose = require("mongoose");

const dutyScheduleSchema = new mongoose.Schema(
    {
        dutyType: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "DutyType",
            required: true
        },

        year: {
            type: Number,
            required: true,
            min: 2020
        },

        month: {
            type: Number,
            required: true,
            min: 1,
            max: 12
        },

        participatingOfficers: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
                required: true
            }
        ],

        operatingDays: {
            type: String,
            required: true,
            enum: [
                "EXCEPT_FRIDAY_MONDAY",
                "SUNDAY_WEDNESDAY",
                "DAILY"
            ]
        },

        status: {
            type: String,
            enum: ["draft", "approved", "published"],
            default: "draft"
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        approvedAt: {
            type: Date,
            default: null
        },

        publishedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        publishedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate schedules for the same duty type and month.
dutyScheduleSchema.index(
    {
        dutyType: 1,
        year: 1,
        month: 1
    },
    {
        unique: true
    }
);

const DutySchedule = mongoose.model(
    "DutySchedule",
    dutyScheduleSchema
);

module.exports = DutySchedule;
