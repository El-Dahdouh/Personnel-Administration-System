
const mongoose = require("mongoose");

const dutyExchangeSchema = new mongoose.Schema(
    {
        // Monthly duty schedule
        dutySchedule: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "DutySchedule",
            required: true,
            immutable: true
        },

        // Officer requesting the exchange
        requester: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        // Other officer participating in the exchange
        requestedOfficer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        // Requester's original assignment
        requesterAssignment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "DutyAssignment",
            required: true,
            immutable: true
        },

        // Other officer's original assignment
        requestedAssignment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "DutyAssignment",
            required: true,
            immutable: true
        },

        // Original assignment dates (audit snapshot)
        requesterOriginalDate: {
            type: Date,
            required: true,
            immutable: true
        },

        requestedOriginalDate: {
            type: Date,
            required: true,
            immutable: true
        },

        // Reason for requesting the exchange
        reason: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000
        },

        // Request status
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending"
        },

        // Level 4 officer who reviewed the request
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        reviewedAt: {
            type: Date,
            default: null
        },

        reviewNote: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Prevent an officer from exchanging with themselves
dutyExchangeSchema.pre("validate", function () {
    if (
        this.requester &&
        this.requestedOfficer &&
        this.requester.equals(this.requestedOfficer)
    ) {
        this.invalidate(
            "requestedOfficer",
            "لا يمكن طلب تبديل النوبتجية مع نفس الضابط"
        );
    }

    if (
        this.requesterAssignment &&
        this.requestedAssignment &&
        this.requesterAssignment.equals(this.requestedAssignment)
    ) {
        this.invalidate(
            "requestedAssignment",
            "يجب اختيار تكليفين مختلفين للتبديل"
        );
    }

    if (
        this.requesterOriginalDate &&
        this.requestedOriginalDate &&
        this.requesterOriginalDate.getTime() ===
            this.requestedOriginalDate.getTime()
    ) {
        this.invalidate(
            "requestedOriginalDate",
            "لا يمكن تبديل تكليفين في نفس التاريخ"
        );
    }
});

// Indexes
dutyExchangeSchema.index({
    dutySchedule: 1,
    status: 1,
    createdAt: -1
});

dutyExchangeSchema.index({
    requester: 1,
    createdAt: -1
});

dutyExchangeSchema.index({
    requestedOfficer: 1,
    createdAt: -1
});

dutyExchangeSchema.index({
    reviewedBy: 1,
    reviewedAt: -1
});

const DutyExchange = mongoose.model(
    "DutyExchange",
    dutyExchangeSchema
);

module.exports = DutyExchange;
