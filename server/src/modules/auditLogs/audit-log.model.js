
const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
    {
        actor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
            immutable: true
        },

        actorPersonnelId: {
            type: String,
            default: null,
            trim: true,
            immutable: true
        },

        actorName: {
            type: String,
            default: null,
            trim: true,
            immutable: true
        },

        action: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
            immutable: true
        },

        entityType: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            immutable: true
        },

        entityId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null,
            immutable: true
        },

        description: {
            type: String,
            required: true,
            trim: true,
            immutable: true
        },

        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
            immutable: true
        },

        ipAddress: {
            type: String,
            default: null,
            immutable: true
        },

        userAgent: {
            type: String,
            default: null,
            immutable: true
        }
    },
    {
        timestamps: true,
        versionKey: false,
        strict: true
    }
);

// Audit log indexes
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ actorPersonnelId: 1, createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

module.exports = AuditLog;
