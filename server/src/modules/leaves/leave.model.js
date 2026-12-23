
const mongoose = require("mongoose");

const leaveApprovalSchema = new mongoose.Schema(
    {
        level: {
            type: Number,
            required: true,
            enum: [1, 2, 3, 4, 5]
        },

        approver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        decision: {
            type: String,
            enum: ["approved", "rejected"],
            required: true
        },

        note: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },

        decidedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        _id: false
    }
);

const leaveSchema = new mongoose.Schema(
    {
        officer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        startDate: {
            type: Date,
            required: true
        },

        endDate: {
            type: Date,
            required: true
        },

        numberOfDays: {
            type: Number,
            required: true,
            min: 1
        },

        reason: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },

        status: {
            type: String,
            enum: [
                "pending_level_1",
                "pending_level_2",
                "pending_level_3",
                "pending_level_4",
                "pending_level_5",
                "approved",
                "rejected",
                "cancelled"
            ],
            default: "pending_level_1"
        },

        currentApprovalLevel: {
            type: Number,
            enum: [1, 2, 3, 4, 5],
            default: 1
        },

        approvals: {
            type: [leaveApprovalSchema],
            default: []
        }
    },
    {
        timestamps: true
    }
);

// Validate leave dates
leaveSchema.pre("validate", function () {
    if (
        this.startDate &&
        this.endDate &&
        this.endDate < this.startDate
    ) {
        this.invalidate(
            "endDate",
            "تاريخ نهاية الإجازة يجب ألا يسبق تاريخ بدايتها"
        );
    }
});

// Prevent overlapping approved leaves from being handled
// at the service layer where date-range checks are performed.

leaveSchema.index({ officer: 1, status: 1 });
leaveSchema.index({ status: 1, currentApprovalLevel: 1 });
leaveSchema.index({ officer: 1, startDate: 1, endDate: 1 });

const Leave = mongoose.model("Leave", leaveSchema);

module.exports = Leave;
