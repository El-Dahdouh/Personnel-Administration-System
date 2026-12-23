const mongoose = require("mongoose");
const PERMISSIONS = require("./permissions");

const ROLE_CODES = [
    "officer",
    "leave_approver_level_1",
    "leave_approver_level_2",
    "leave_approver_level_3",
    "leave_approver_level_4",
    "leave_approver_level_5",
    "system_admin"
];

const roleSchema = new mongoose.Schema(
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
            immutable: true,
            enum: ROLE_CODES
        },

        description: {
            type: String,
            trim: true,
            default: ""
        },

        permissions: {
            type: [{
                type: String,
                enum: Object.values(PERMISSIONS)
            }],
            default: []
        },

        isSystem: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

const Role = mongoose.model("Role", roleSchema);

module.exports = Role;