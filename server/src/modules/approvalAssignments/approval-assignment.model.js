
const mongoose = require("mongoose");

const approvalAssignmentSchema = new mongoose.Schema(
    {
        level: {
            type: Number,
            required: true,
            enum: [1, 2, 3, 4, 5]
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Department",
            default: null
        },

        isActive: {
            type: Boolean,
            default: true
        },

        assignedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Validate department according to approval level
approvalAssignmentSchema.pre("validate", function () {
    if (this.level === 1 && !this.department) {
        this.invalidate(
            "department",
            "يجب تحديد الإدارة لمسؤول المستوى الأول"
        );
    }

    if (this.level !== 1 && this.department) {
        this.invalidate(
            "department",
            "المستويات من الثاني إلى الخامس لا ترتبط بإدارة محددة"
        );
    }
});

// Allow only one active assignment per level and department
approvalAssignmentSchema.index(
    { level: 1, department: 1 },
    {
        unique: true,
        partialFilterExpression: { isActive: true }
    }
);

const ApprovalAssignment = mongoose.model(
    "ApprovalAssignment",
    approvalAssignmentSchema
);

module.exports = ApprovalAssignment;
