
const AuditLog = require("./audit-log.model");

const createAuditLog = async ({
    actor = null,
    action,
    entityType,
    entityId = null,
    description,
    metadata = {},
    ipAddress = null,
    userAgent = null,
    session = null
}) => {
    if (!action || typeof action !== "string") {
        throw new Error("Audit log action is required");
    }

    if (!entityType || typeof entityType !== "string") {
        throw new Error("Audit log entityType is required");
    }

    if (!description || typeof description !== "string") {
        throw new Error("Audit log description is required");
    }

    const actorPersonnelId = actor?.personnelId || null;
    const actorName = actor?.fullName || null;

    const auditLog = new AuditLog({
        actor: actor?._id || null,
        actorPersonnelId,
        actorName,
        action,
        entityType,
        entityId,
        description,
        metadata,
        ipAddress,
        userAgent
    });

    return auditLog.save(session ? { session } : {});
};

module.exports = {
    createAuditLog
};
