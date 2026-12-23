
const mongoose = require("mongoose");

const User = require("./user.model");
const Role = require("../roles/role.model");
const Rank = require("../ranks/rank.model");
const Department = require("../departments/department.model");
const { createAuditLog } = require("../auditLogs/audit-log.service");

const createError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// Record an administrative action
const recordUserAuditLog = async ({
    actor,
    action,
    user,
    description,
    metadata = {},
    ipAddress = null,
    userAgent = null,
    session = null
}) => {
    await createAuditLog({
        actor,
        action,
        entityType: "user",
        entityId: user._id,
        description,
        metadata,
        ipAddress,
        userAgent,
        session
    });
};

// Create a safe snapshot for audit history
const getUserAuditSnapshot = (user) => ({
    personnelId: user.personnelId,
    fullName: user.fullName,
    rank: user.rank?._id || user.rank || null,
    jobTitle: user.jobTitle,
    department: user.department?._id || user.department || null,
    section: user.section,
    username: user.username,
    role: user.role?.code || user.role || null,
    accountStatus: user.accountStatus,
    isActive: user.isActive
});

// Validate user organization data
const validateUserOrganization = async ({
    roleId,
    departmentId,
    section,
    session = null
}) => {
    let roleQuery = Role.findById(roleId);

    if (session) {
        roleQuery = roleQuery.session(session);
    }

    const role = await roleQuery;

    if (!role) {
        throw createError("الدور الوظيفي غير موجود");
    }

    if (role.code === "system_admin") {
        if (departmentId) {
            throw createError("مدير النظام لا يتبع إدارة رئيسية");
        }

        if (section) {
            throw createError("لا يمكن تحديد قسم دون إدارة رئيسية");
        }

        return role;
    }

    if (!departmentId) {
        throw createError("يجب تحديد الإدارة الرئيسية");
    }

    let departmentQuery = Department.findOne({
        _id: departmentId,
        isActive: true
    });

    if (session) {
        departmentQuery = departmentQuery.session(session);
    }

    const department = await departmentQuery;

    if (!department) {
        throw createError("الإدارة الرئيسية غير موجودة أو غير نشطة");
    }

    return role;
};

// Populate user information
const populateUser = (query) => {
    return query
        .populate("rank", "name code level")
        .populate("department", "name code")
        .populate("role", "name code permissions");
};

// Return safe user data
const formatUser = (user) => ({
    _id: user._id,
    personnelId: user.personnelId,
    fullName: user.fullName,
    rank: user.rank,
    jobTitle: user.jobTitle,
    department: user.department,
    section: user.section,
    username: user.username,
    role: user.role,
    accountStatus: user.accountStatus,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
});

// Get pending registration requests
const getPendingUsers = async () => {
    const users = await populateUser(
        User.find({ accountStatus: "pending" })
    ).sort({ createdAt: 1 });

    return users.map(formatUser);
};

// Approve a pending registration request
const approveUser = async (userId, auditContext = {}) => {
    const session = await mongoose.startSession();
    let updatedUser;

    try {
        await session.withTransaction(async () => {
            const user = await User.findOneAndUpdate(
                {
                    _id: userId,
                    accountStatus: "pending"
                },
                {
                    $set: {
                        accountStatus: "active",
                        isActive: true
                    }
                },
                {
                    new: true,
                    runValidators: true,
                    session
                }
            );

            if (!user) {
                throw createError(
                    "طلب التسجيل غير موجود أو تمت مراجعته بالفعل",
                    404
                );
            }

            await recordUserAuditLog({
                ...auditContext,
                action: "USER_APPROVED",
                user,
                description: `تمت الموافقة على تسجيل الضابط ${user.fullName}`,
                metadata: {
                    personnelId: user.personnelId,
                    previousStatus: "pending",
                    newStatus: "active",
                    isActive: true
                },
                session
            });

            updatedUser = user;
        });
    } finally {
        await session.endSession();
    }

    const populatedUser = await populateUser(
        User.findById(updatedUser._id)
    );

    return formatUser(populatedUser);
};

// Reject a pending registration request
const rejectUser = async (userId, auditContext = {}) => {
    const session = await mongoose.startSession();
    let updatedUser;

    try {
        await session.withTransaction(async () => {
            const user = await User.findOneAndUpdate(
                {
                    _id: userId,
                    accountStatus: "pending"
                },
                {
                    $set: {
                        accountStatus: "rejected",
                        isActive: false
                    }
                },
                {
                    new: true,
                    runValidators: true,
                    session
                }
            );

            if (!user) {
                throw createError(
                    "طلب التسجيل غير موجود أو تمت مراجعته بالفعل",
                    404
                );
            }

            await recordUserAuditLog({
                ...auditContext,
                action: "USER_REJECTED",
                user,
                description: `تم رفض تسجيل الضابط ${user.fullName}`,
                metadata: {
                    personnelId: user.personnelId,
                    previousStatus: "pending",
                    newStatus: "rejected",
                    isActive: false
                },
                session
            });

            updatedUser = user;
        });
    } finally {
        await session.endSession();
    }

    return {
        _id: updatedUser._id,
        personnelId: updatedUser.personnelId,
        fullName: updatedUser.fullName,
        accountStatus: updatedUser.accountStatus,
        isActive: updatedUser.isActive
    };
};

// Get users with optional filters and pagination
const getUsers = async ({
    search,
    departmentId,
    roleId,
    accountStatus,
    isActive,
    page = 1,
    limit = 20
} = {}) => {
    const filter = {};

    if (departmentId) {
        filter.department = departmentId;
    }

    if (roleId) {
        filter.role = roleId;
    }

    if (accountStatus) {
        filter.accountStatus = accountStatus;
    }

    if (typeof isActive === "boolean") {
        filter.isActive = isActive;
    }

    if (search && search.trim()) {
        const searchRegex = new RegExp(
            search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            "i"
        );

        filter.$or = [
            { fullName: searchRegex },
            { personnelId: searchRegex },
            { username: searchRegex },
            { jobTitle: searchRegex }
        ];
    }

    const currentPage = Math.max(Number(page) || 1, 1);
    const pageLimit = Math.min(
        Math.max(Number(limit) || 20, 1),
        100
    );

    const skip = (currentPage - 1) * pageLimit;

    const [users, total] = await Promise.all([
        populateUser(User.find(filter))
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(pageLimit),

        User.countDocuments(filter)
    ]);

    return {
        users: users.map(formatUser),
        pagination: {
            total,
            page: currentPage,
            limit: pageLimit,
            totalPages: Math.ceil(total / pageLimit)
        }
    };
};

// Get one user by ID
const getUserById = async (userId) => {
    const user = await populateUser(User.findById(userId));

    if (!user) {
        throw createError("الضابط غير موجود", 404);
    }

    return formatUser(user);
};

// Update basic user information
const updateUser = async (userId, data, auditContext = {}) => {
    const session = await mongoose.startSession();
    let result;

    try {
        await session.withTransaction(async () => {
            const user = await User.findById(userId)
                .session(session)
                .populate("role", "code");

            if (!user) {
                throw createError("الضابط غير موجود", 404);
            }

            if (user.accountStatus === "pending") {
                throw createError(
                    "لا يمكن تعديل بيانات حساب لم تتم الموافقة عليه"
                );
            }

            const before = getUserAuditSnapshot(user);

            const {
                personnelId,
                fullName,
                rankId,
                jobTitle,
                departmentId,
                section,
                username
            } = data;

            if (personnelId !== undefined) {
                const normalizedPersonnelId = String(personnelId).trim();

                if (!normalizedPersonnelId) {
                    throw createError("الرقم العسكري مطلوب");
                }

                const existing = await User.findOne({
                    personnelId: normalizedPersonnelId,
                    _id: { $ne: user._id }
                }).session(session);

                if (existing) {
                    throw createError("الرقم العسكري مسجل بالفعل", 409);
                }

                user.personnelId = normalizedPersonnelId;
            }

            if (username !== undefined) {
                const normalizedUsername = String(username)
                    .trim()
                    .toLowerCase();

                if (!normalizedUsername) {
                    throw createError("اسم المستخدم مطلوب");
                }

                const existing = await User.findOne({
                    username: normalizedUsername,
                    _id: { $ne: user._id }
                }).session(session);

                if (existing) {
                    throw createError("اسم المستخدم مسجل بالفعل", 409);
                }

                user.username = normalizedUsername;
            }

            if (fullName !== undefined) {
                if (!String(fullName).trim()) {
                    throw createError("اسم الضابط مطلوب");
                }

                user.fullName = String(fullName).trim();
            }

            if (jobTitle !== undefined) {
                if (!String(jobTitle).trim()) {
                    throw createError("المسمى الوظيفي مطلوب");
                }

                user.jobTitle = String(jobTitle).trim();
            }

            if (rankId !== undefined) {
                const rank = await Rank.findOne({
                    _id: rankId,
                    isActive: true
                }).session(session);

                if (!rank) {
                    throw createError("الرتبة غير موجودة أو غير نشطة");
                }

                user.rank = rank._id;
            }

            if (
                departmentId !== undefined ||
                section !== undefined
            ) {
                const newDepartmentId =
                    departmentId !== undefined
                        ? departmentId
                        : user.department;

                const newSection =
                    section !== undefined
                        ? String(section).trim() || null
                        : user.section;

                await validateUserOrganization({
                    roleId: user.role._id,
                    departmentId: newDepartmentId,
                    section: newSection,
                    session
                });

                user.department = newDepartmentId || null;
                user.section = newSection;
            }

            await user.save({ session });

            const updatedUser = await populateUser(
                User.findById(user._id).session(session)
            );

            const after = getUserAuditSnapshot(updatedUser);
            const changes = {};

            for (const key of Object.keys(after)) {
                if (
                    String(before[key] ?? "") !==
                    String(after[key] ?? "")
                ) {
                    changes[key] = {
                        before: before[key],
                        after: after[key]
                    };
                }
            }

            if (Object.keys(changes).length > 0) {
                await recordUserAuditLog({
                    ...auditContext,
                    action: "USER_UPDATED",
                    user: updatedUser,
                    description: `تم تعديل بيانات الضابط ${updatedUser.fullName}`,
                    metadata: {
                        personnelId: updatedUser.personnelId,
                        changes
                    },
                    session
                });
            }

            result = formatUser(updatedUser);
        });
    } finally {
        await session.endSession();
    }

    return result;
};

// Activate or deactivate user account
const updateUserStatus = async (
    userId,
    isActive,
    auditContext = {}
) => {
    if (typeof isActive !== "boolean") {
        throw createError("حالة الحساب غير صحيحة");
    }

    const session = await mongoose.startSession();
    let result;

    try {
        await session.withTransaction(async () => {
            const user = await User.findById(userId)
                .session(session)
                .populate("role", "code");

            if (!user) {
                throw createError("الضابط غير موجود", 404);
            }

            if (user.role.code === "system_admin") {
                throw createError("لا يمكن تعطيل حساب مدير النظام");
            }

            if (user.accountStatus !== "active") {
                throw createError(
                    "يمكن تغيير حالة الحساب بعد الموافقة على التسجيل فقط"
                );
            }

            const previousStatus = user.isActive;

            if (previousStatus === isActive) {
                throw createError(
                    isActive
                        ? "الحساب مفعّل بالفعل"
                        : "الحساب معطّل بالفعل"
                );
            }

            user.isActive = isActive;

            await user.save({ session });

            await recordUserAuditLog({
                ...auditContext,
                action: isActive
                    ? "USER_ACTIVATED"
                    : "USER_DEACTIVATED",
                user,
                description: isActive
                    ? `تم تفعيل حساب الضابط ${user.fullName}`
                    : `تم تعطيل حساب الضابط ${user.fullName}`,
                metadata: {
                    personnelId: user.personnelId,
                    previousIsActive: previousStatus,
                    newIsActive: isActive
                },
                session
            });

            const updatedUser = await populateUser(
                User.findById(user._id).session(session)
            );

            result = formatUser(updatedUser);
        });
    } finally {
        await session.endSession();
    }

    return result;
};

module.exports = {
    validateUserOrganization,
    getPendingUsers,
    approveUser,
    rejectUser,
    getUsers,
    getUserById,
    updateUser,
    updateUserStatus
};
