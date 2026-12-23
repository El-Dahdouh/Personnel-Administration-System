
const mongoose = require("mongoose");

const Leave = require("./leave.model");
const LeaveLock = require("./leave-lock.model");
const User = require("../users/user.model");
const ApprovalAssignment = require("../approvalAssignments/approval-assignment.model");

const { createAuditLog } = require("../auditLogs/audit-log.service");

// Helpers
const createError = (statusCode, message) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const validateObjectId = (id, fieldName = "ID") => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw createError(400, `${fieldName} غير صالح`);
    }
};

const normalizeDate = (value, fieldName) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        throw createError(400, `${fieldName} غير صالح`);
    }

    return new Date(
        Date.UTC(
            date.getUTCFullYear(),
            date.getUTCMonth(),
            date.getUTCDate()
        )
    );
};

const getPendingStatus = (level) => `pending_level_${level}`;

// Ensure that an officer has a lock document.
// This initialization happens outside the transaction.
const ensureLeaveLock = async (officerId) => {
    try {
        await LeaveLock.updateOne(
            { officer: officerId },
            {
                $setOnInsert: {
                    officer: officerId
                }
            },
            {
                upsert: true,
                setDefaultsOnInsert: true
            }
        );
    } catch (error) {
        // Another concurrent request may have created the same lock.
        if (error.code !== 11000) {
            throw error;
        }

        const existingLock = await LeaveLock.exists({
            officer: officerId
        });

        if (!existingLock) {
            throw error;
        }
    }
};

// Acquire the officer's lock inside the transaction.
// Concurrent operations for the same officer will conflict on this write.
const acquireLeaveLock = async (officerId, session) => {
    const lock = await LeaveLock.findOneAndUpdate(
        { officer: officerId },
        {
            $inc: {
                lockVersion: 1
            }
        },
        {
            new: true,
            session
        }
    );

    if (!lock) {
        throw createError(
            500,
            "تعذر الحصول على قفل عمليات الإجازات"
        );
    }

    return lock;
};

const getActiveAssignment = async (
    userId,
    level,
    departmentId = null,
    session = null
) => {
    const query = {
        user: userId,
        level,
        isActive: true,
        department: level === 1 ? departmentId : null
    };

    return ApprovalAssignment.findOne(query).session(session);
};

const findOverlappingApprovedLeave = async (
    officerId,
    startDate,
    endDate,
    excludedLeaveId = null,
    session = null
) => {
    const query = {
        officer: officerId,
        status: "approved",
        startDate: { $lt: endDate },
        endDate: { $gt: startDate }
    };

    if (excludedLeaveId) {
        query._id = { $ne: excludedLeaveId };
    }

    return Leave.findOne(query).session(session);
};

// Create Leave Request
const createLeave = async (
    officerId,
    data,
    auditContext = {}
) => {
    const { startDate, endDate, reason = "" } = data;

    if (!startDate || !endDate) {
        throw createError(400, "يجب تحديد تاريخ النزول والعودة");
    }

    if (
        typeof reason !== "string" ||
        reason.trim().length > 1000
    ) {
        throw createError(400, "سبب الإجازة غير صالح");
    }

    const normalizedStartDate = normalizeDate(
        startDate,
        "تاريخ النزول"
    );

    const normalizedEndDate = normalizeDate(
        endDate,
        "تاريخ العودة"
    );

    if (normalizedEndDate <= normalizedStartDate) {
        throw createError(
            400,
            "تاريخ العودة يجب أن يكون بعد تاريخ النزول"
        );
    }

    // Return date is excluded from the leave duration.
    const numberOfDays = Math.round(
        (normalizedEndDate - normalizedStartDate) /
        (1000 * 60 * 60 * 24)
    );

    // Initialize the lock before starting the transaction.
    await ensureLeaveLock(officerId);

    const session = await mongoose.startSession();

    let createdLeave;

    try {
        await session.withTransaction(async () => {
            // Acquire the officer's lock before checking overlaps.
            await acquireLeaveLock(officerId, session);

            const officer = await User.findById(officerId)
                .session(session);

            if (
                !officer ||
                !officer.isActive ||
                officer.accountStatus !== "active"
            ) {
                throw createError(403, "الحساب غير نشط");
            }

            const overlappingLeave = await findOverlappingApprovedLeave(
                officerId,
                normalizedStartDate,
                normalizedEndDate,
                null,
                session
            );

            if (overlappingLeave) {
                throw createError(
                    409,
                    "توجد إجازة معتمدة متداخلة مع هذه الفترة"
                );
            }

            const leave = new Leave({
                officer: officerId,
                startDate: normalizedStartDate,
                endDate: normalizedEndDate,
                numberOfDays,
                reason: reason.trim(),
                status: getPendingStatus(1),
                currentApprovalLevel: 1
            });

            await leave.save({ session });

            await createAuditLog({
                actor: officer,
                action: "LEAVE_CREATED",
                entityType: "leave",
                entityId: leave._id,
                description: "تم تقديم طلب إجازة جديد",
                metadata: {
                    startDate: normalizedStartDate,
                    endDate: normalizedEndDate,
                    numberOfDays,
                    reason: leave.reason,
                    status: leave.status,
                    currentApprovalLevel: 1
                },
                ipAddress: auditContext.ipAddress || null,
                userAgent: auditContext.userAgent || null,
                session
            });

            createdLeave = leave;
        });
    } finally {
        await session.endSession();
    }

    return createdLeave;
};

// Get Officer's Own Leave Requests
const getMyLeaves = async (officerId) => {
    return Leave.find({
        officer: officerId
    })
        .populate("officer", "personnelId fullName")
        .sort({ createdAt: -1 });
};

// Get Requests Assigned to Current Approver
const getAssignedLeaves = async (approverId) => {
    const assignments = await ApprovalAssignment.find({
        user: approverId,
        isActive: true
    });

    if (!assignments.length) {
        return [];
    }

    const conditions = [];

    for (const assignment of assignments) {
        if (assignment.level === 1) {
            const officers = await User.find({
                department: assignment.department
            }).select("_id");

            const officerIds = officers.map(officer => officer._id);

            if (officerIds.length > 0) {
                conditions.push({
                    status: getPendingStatus(1),
                    officer: { $in: officerIds }
                });
            }
        } else {
            conditions.push({
                status: getPendingStatus(assignment.level)
            });
        }
    }

    if (!conditions.length) {
        return [];
    }

    return Leave.find({
        $or: conditions
    })
        .populate(
            "officer",
            "personnelId fullName department section"
        )
        .sort({ createdAt: 1 });
};

// Approve or Reject Leave Request
const reviewLeave = async (
    approverId,
    leaveId,
    data,
    auditContext = {}
) => {
    validateObjectId(leaveId, "رقم طلب الإجازة");

    const { decision, note = "" } = data;

    if (!["approved", "rejected"].includes(decision)) {
        throw createError(400, "قرار الموافقة غير صالح");
    }

    if (
        typeof note !== "string" ||
        note.trim().length > 1000
    ) {
        throw createError(400, "الملاحظة غير صالحة");
    }

    if (decision === "rejected" && !note.trim()) {
        throw createError(400, "يجب كتابة سبب الرفض");
    }

    // Find the officer to initialize the lock before the transaction.
    const leaveForLock = await Leave.findById(leaveId)
        .select("officer")
        .lean();

    if (leaveForLock) {
        await ensureLeaveLock(leaveForLock.officer);
    }

    const session = await mongoose.startSession();

    let reviewedLeave;

    try {
        await session.withTransaction(async () => {
            const leave = await Leave.findById(leaveId)
                .session(session);

            if (!leave) {
                throw createError(404, "طلب الإجازة غير موجود");
            }

            // Serialize review operations for this officer.
            await acquireLeaveLock(leave.officer, session);

            if (!leave.status.startsWith("pending_level_")) {
                throw createError(
                    400,
                    "لا يمكن مراجعة طلب الإجازة في حالته الحالية"
                );
            }

            const currentLevel = leave.currentApprovalLevel;
            const previousStatus = leave.status;

            if (leave.status !== getPendingStatus(currentLevel)) {
                throw createError(
                    400,
                    "حالة الطلب لا تتوافق مع مستوى الموافقة الحالي"
                );
            }

            const officer = await User.findById(leave.officer)
                .session(session);

            if (!officer) {
                throw createError(
                    404,
                    "بيانات الضابط صاحب الطلب غير موجودة"
                );
            }

            const approver = await User.findById(approverId)
                .session(session);

            if (
                !approver ||
                !approver.isActive ||
                approver.accountStatus !== "active"
            ) {
                throw createError(403, "الحساب غير نشط");
            }

            const assignment = await getActiveAssignment(
                approverId,
                currentLevel,
                currentLevel === 1 ? officer.department : null,
                session
            );

            if (!assignment) {
                throw createError(
                    403,
                    "ليس لديك تكليف نشط لمراجعة هذا الطلب في المستوى الحالي"
                );
            }

            if (decision === "approved" && currentLevel === 5) {
                const overlappingLeave = await findOverlappingApprovedLeave(
                    leave.officer,
                    leave.startDate,
                    leave.endDate,
                    leave._id,
                    session
                );

                if (overlappingLeave) {
                    throw createError(
                        409,
                        "لا يمكن اعتماد الإجازة لوجود إجازة معتمدة متداخلة معها"
                    );
                }
            }

            leave.approvals.push({
                level: currentLevel,
                approver: approverId,
                decision,
                note: note.trim(),
                decidedAt: new Date()
            });

            if (decision === "rejected") {
                leave.status = "rejected";
            } else if (currentLevel === 5) {
                leave.status = "approved";
            } else {
                const nextLevel = currentLevel + 1;

                leave.currentApprovalLevel = nextLevel;
                leave.status = getPendingStatus(nextLevel);
            }

            await leave.save({ session });

            const action = decision === "rejected"
                ? "LEAVE_REJECTED"
                : "LEAVE_APPROVED";

            await createAuditLog({
                actor: approver,
                action,
                entityType: "leave",
                entityId: leave._id,
                description: decision === "rejected"
                    ? `تم رفض طلب الإجازة في المستوى ${currentLevel}`
                    : `تم اعتماد طلب الإجازة في المستوى ${currentLevel}`,
                metadata: {
                    officerId: officer._id,
                    officerPersonnelId: officer.personnelId,
                    previousStatus,
                    newStatus: leave.status,
                    approvalLevel: currentLevel,
                    decision,
                    note: note.trim(),
                    isFinalApproval:
                        decision === "approved" && currentLevel === 5
                },
                ipAddress: auditContext.ipAddress || null,
                userAgent: auditContext.userAgent || null,
                session
            });

            reviewedLeave = leave;
        });
    } finally {
        await session.endSession();
    }

    return reviewedLeave;
};

module.exports = {
    createLeave,
    getMyLeaves,
    getAssignedLeaves,
    reviewLeave
};
