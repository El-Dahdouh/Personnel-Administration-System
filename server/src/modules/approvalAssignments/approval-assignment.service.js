
const mongoose = require("mongoose");

const ApprovalAssignment = require("./approval-assignment.model");
const User = require("../users/user.model");
const Department = require("../departments/department.model");
const { createAuditLog } = require("../auditLogs/audit-log.service");

const createError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const validateObjectId = (id, fieldName = "المعرّف") => {
    if (!mongoose.isValidObjectId(id)) {
        throw createError(`${fieldName} غير صحيح`);
    }
};

const getAssignmentSnapshot = (assignment) => ({
    level: assignment.level,
    user: assignment.user?._id || assignment.user,
    department: assignment.department?._id || assignment.department || null,
    isActive: assignment.isActive
});

const recordAssignmentAudit = async ({
    actor,
    action,
    assignment,
    description,
    metadata,
    session,
    ipAddress,
    userAgent
}) => {
    await createAuditLog({
        actor,
        action,
        entityType: "approval_assignment",
        entityId: assignment._id,
        description,
        metadata,
        ipAddress,
        userAgent,
        session
    });
};

// Validate the target user and the assignment scope.
const validateAssignmentTarget = async ({
    level,
    userId,
    departmentId,
    session
}) => {
    if (!Number.isInteger(level) || level < 1 || level > 5) {
        throw createError("مستوى الاعتماد يجب أن يكون من 1 إلى 5");
    }

    validateObjectId(userId, "معرّف الضابط");

    const user = await User.findById(userId)
        .populate("role", "code")
        .session(session);

    if (!user) {
        throw createError("الضابط غير موجود", 404);
    }

    if (user.accountStatus !== "active" || !user.isActive) {
        throw createError("لا يمكن تكليف حساب غير نشط");
    }

    const roleCode = user.role?.code;

    if (level === 5) {
        if (roleCode !== "system_admin") {
            throw createError(
                "المستوى الخامس مخصص لمدير النظام فقط"
            );
        }

        if (departmentId) {
            throw createError(
                "تكليف المستوى الخامس لا يرتبط بإدارة"
            );
        }

        return {
            user,
            department: null
        };
    }

    if (roleCode === "system_admin") {
        throw createError(
            "مدير النظام لا يمكن تكليفه بالمستويات من الأول إلى الرابع"
        );
    }

    if (roleCode !== "officer") {
        throw createError("الدور الوظيفي للحساب غير صالح");
    }

    if (level === 1) {
        if (!departmentId) {
            throw createError(
                "يجب تحديد الإدارة لتكليف المستوى الأول"
            );
        }

        validateObjectId(departmentId, "معرّف الإدارة");

        if (
            !user.department ||
            String(user.department) !== String(departmentId)
        ) {
            throw createError(
                "يجب أن تكون إدارة تكليف المستوى الأول هي إدارة الضابط"
            );
        }

        const department = await Department.findOne({
            _id: departmentId,
            isActive: true
        }).session(session);

        if (!department) {
            throw createError(
                "الإدارة غير موجودة أو غير نشطة"
            );
        }

        return {
            user,
            department: department._id
        };
    }

    if (departmentId) {
        throw createError(
            "المستويات من الثاني إلى الرابع تكليفات عامة ولا ترتبط بإدارة"
        );
    }

    return {
        user,
        department: null
    };
};

// Create a new assignment without replacing an existing active one.
const createAssignment = async ({
    level,
    userId,
    departmentId = null,
    actor,
    ipAddress = null,
    userAgent = null
}) => {
    const session = await mongoose.startSession();
    let createdAssignment;

    try {
        await session.withTransaction(async () => {
            const target = await validateAssignmentTarget({
                level,
                userId,
                departmentId,
                session
            });

            const existingAssignment = await ApprovalAssignment.findOne({
                level,
                department: target.department,
                isActive: true
            }).session(session);

            if (existingAssignment) {
                throw createError(
                    "يوجد تكليف نشط بالفعل لهذا المستوى. يجب إنهاء التكليف الحالي أولاً",
                    409
                );
            }

            const assignment = new ApprovalAssignment({
                level,
                user: target.user._id,
                department: target.department,
                isActive: true,
                assignedBy: actor._id
            });

            await assignment.save({ session });

            await recordAssignmentAudit({
                actor,
                action: "APPROVAL_ASSIGNMENT_CREATED",
                assignment,
                description:
                    `تم تكليف ${target.user.fullName} بالمستوى ${level}`,
                metadata: {
                    level,
                    userId: String(target.user._id),
                    personnelId: target.user.personnelId,
                    departmentId: target.department
                        ? String(target.department)
                        : null,
                    isActive: true
                },
                session,
                ipAddress,
                userAgent
            });

            createdAssignment = assignment;
        });
    } catch (error) {
        if (error.code === 11000) {
            throw createError(
                "يوجد تكليف نشط بالفعل لهذا المستوى",
                409
            );
        }

        throw error;
    } finally {
        await session.endSession();
    }

    return getAssignmentById(createdAssignment._id);
};

// Get one assignment with its related data.
const getAssignmentById = async (assignmentId) => {
    validateObjectId(assignmentId, "معرّف التكليف");

    const assignment = await ApprovalAssignment.findById(assignmentId)
        .populate("user", "personnelId fullName username jobTitle")
        .populate("department", "name code")
        .populate("assignedBy", "personnelId fullName");

    if (!assignment) {
        throw createError("التكليف غير موجود", 404);
    }

    return assignment;
};

// Get assignments with filters and pagination.
// Historical assignments are included unless isActive is specified.
const getAssignments = async ({
    level,
    userId,
    departmentId,
    isActive,
    page = 1,
    limit = 20
} = {}) => {
    const filter = {};

    if (level !== undefined) {
        const parsedLevel = Number(level);

        if (
            !Number.isInteger(parsedLevel) ||
            parsedLevel < 1 ||
            parsedLevel > 5
        ) {
            throw createError("مستوى الاعتماد غير صحيح");
        }

        filter.level = parsedLevel;
    }

    if (userId) {
        validateObjectId(userId, "معرّف الضابط");
        filter.user = userId;
    }

    if (departmentId) {
        validateObjectId(departmentId, "معرّف الإدارة");
        filter.department = departmentId;
    }

    if (typeof isActive === "boolean") {
        filter.isActive = isActive;
    }

    const currentPage = Number(page);
    const pageLimit = Number(limit);

    if (
        !Number.isSafeInteger(currentPage) ||
        currentPage < 1 ||
        !Number.isSafeInteger(pageLimit) ||
        pageLimit < 1 ||
        pageLimit > 100
    ) {
        throw createError("قيم الصفحة أو عدد النتائج غير صحيحة");
    }

    const skip = (currentPage - 1) * pageLimit;

    if (!Number.isSafeInteger(skip)) {
        throw createError("رقم الصفحة أكبر من النطاق المسموح");
    }

    const [assignments, total] = await Promise.all([
        ApprovalAssignment.find(filter)
            .populate("user", "personnelId fullName username jobTitle")
            .populate("department", "name code")
            .populate("assignedBy", "personnelId fullName")
            .sort({ createdAt: -1, _id: -1 })
            .skip(skip)
            .limit(pageLimit),

        ApprovalAssignment.countDocuments(filter)
    ]);

    return {
        assignments,
        pagination: {
            total,
            page: currentPage,
            limit: pageLimit,
            totalPages: Math.ceil(total / pageLimit)
        }
    };
};

// Deactivate an assignment while preserving its history.
const deactivateAssignment = async ({
    assignmentId,
    actor,
    ipAddress = null,
    userAgent = null
}) => {
    validateObjectId(assignmentId, "معرّف التكليف");

    const session = await mongoose.startSession();
    let updatedAssignment;

    try {
        await session.withTransaction(async () => {
            const assignment = await ApprovalAssignment.findOne({
                _id: assignmentId,
                isActive: true
            })
                .populate("user", "personnelId fullName")
                .session(session);

            if (!assignment) {
                throw createError(
                    "التكليف غير موجود أو تم إنهاؤه بالفعل",
                    404
                );
            }

            const before = getAssignmentSnapshot(assignment);

            assignment.isActive = false;

            await assignment.save({ session });

            await recordAssignmentAudit({
                actor,
                action: "APPROVAL_ASSIGNMENT_DEACTIVATED",
                assignment,
                description:
                    `تم إنهاء تكليف ${assignment.user.fullName} بالمستوى ${assignment.level}`,
                metadata: {
                    before: {
                        ...before,
                        user: String(before.user),
                        department: before.department
                            ? String(before.department)
                            : null
                    },
                    after: {
                        level: assignment.level,
                        user: String(assignment.user._id),
                        department: assignment.department
                            ? String(assignment.department)
                            : null,
                        isActive: false
                    }
                },
                session,
                ipAddress,
                userAgent
            });

            updatedAssignment = assignment;
        });
    } finally {
        await session.endSession();
    }

    return getAssignmentById(updatedAssignment._id);
};

module.exports = {
    createAssignment,
    getAssignmentById,
    getAssignments,
    deactivateAssignment
};
