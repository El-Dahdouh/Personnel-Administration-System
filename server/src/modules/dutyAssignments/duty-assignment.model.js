
const mongoose = require("mongoose");

const dutyAssignmentSchema = new mongoose.Schema(
    {
        dutySchedule: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "DutySchedule",
            required: true
        },

        date: {
            type: Date,
            required: true
        },

        officer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        assignedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        isManuallyUpdated: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

// One officer assignment per operating day in each schedule.
dutyAssignmentSchema.index(
    {
        dutySchedule: 1,
        date: 1
    },
    {
        unique: true
    }
);

const DutyAssignment = mongoose.model(
    "DutyAssignment",
    dutyAssignmentSchema
);

module.exports = DutyAssignment;
