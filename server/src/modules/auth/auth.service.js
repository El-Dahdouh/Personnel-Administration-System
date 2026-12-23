
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const User = require("../users/user.model");
const Role = require("../roles/role.model");
const Rank = require("../ranks/rank.model");

const userService = require("../users/user.service");
const { createAuditLog } = require("../auditLogs/audit-log.service");

// Create standardized service errors
const createError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// Return safe user data without password
const formatUser = (user) => ({
    _id: user._id,
    personnelId: user.personnelId,
    fullName: user.fullName,
    username: user.username,
    rank: user.rank,
    jobTitle: user.jobTitle,
    department: user.department,
    section: user.section,
    role: user.role
});

// Check whether account is allowed to authenticate
const validateAccountStatus = (user) => {
    if (user.accountStatus === "pending") {
        throw createError(
            "الحساب في انتظار موافقة مدير النظام",
            403
        );
    }

    if (user.accountStatus === "rejected") {
        throw createError(
            "تم رفض طلب إنشاء الحساب",
            403
        );
    }

    if (!user.isActive || user.accountStatus !== "active") {
        throw createError("الحساب غير نشط", 403);
    }
};

// Register a new officer account
const register = async ({
    personnelId,
    fullName,
    rankId,
    jobTitle,
    departmentId,
    section,
    username,
    password
}) => {
    if (
        !personnelId ||
        !fullName ||
        !rankId ||
        !jobTitle ||
        !username ||
        !password
    ) {
        throw createError("جميع البيانات الأساسية مطلوبة");
    }

    if (typeof password !== "string" || password.length < 6) {
        throw createError("كلمة المرور يجب ألا تقل عن 6 أحرف");
    }

    const normalizedPersonnelId = String(personnelId).trim();
    const normalizedFullName = String(fullName).trim();
    const normalizedJobTitle = String(jobTitle).trim();
    const normalizedUsername = String(username).trim().toLowerCase();

    if (
        !normalizedPersonnelId ||
        !normalizedFullName ||
        !normalizedJobTitle ||
        !normalizedUsername
    ) {
        throw createError("جميع البيانات الأساسية مطلوبة");
    }

    // Check rank
    const rank = await Rank.findOne({
        _id: rankId,
        isActive: true
    });

    if (!rank) {
        throw createError("الرتبة غير موجودة أو غير نشطة");
    }

    // Assign officer role automatically
    const officerRole = await Role.findOne({
        code: "officer"
    });

    if (!officerRole) {
        throw createError("دور الضابط غير موجود في النظام", 500);
    }

    // Validate department and section
    await userService.validateUserOrganization({
        roleId: officerRole._id,
        departmentId,
        section
    });

    // Check duplicate personnel ID or username
    const existingUser = await User.findOne({
        $or: [
            { personnelId: normalizedPersonnelId },
            { username: normalizedUsername }
        ]
    });

    if (existingUser) {
        throw createError(
            "الرقم العسكري أو اسم المستخدم مسجل بالفعل",
            409
        );
    }

    const session = await mongoose.startSession();

    let createdUser;

    try {
        await session.withTransaction(async () => {
            // Create pending officer account
            const users = await User.create(
                [
                    {
                        personnelId: normalizedPersonnelId,
                        fullName: normalizedFullName,
                        rank: rank._id,
                        jobTitle: normalizedJobTitle,
                        department: departmentId,
                        section: section?.trim() || null,
                        username: normalizedUsername,
                        password,
                        role: officerRole._id,
                        accountStatus: "pending",
                        isActive: true
                    }
                ],
                { session }
            );

            createdUser = users[0];

            // Record account creation in audit log
            await createAuditLog({
                actor: null,
                action: "USER_REGISTERED",
                entityType: "user",
                entityId: createdUser._id,
                description: `تم إنشاء طلب تسجيل جديد للضابط ${normalizedFullName}`,
                metadata: {
                    personnelId: normalizedPersonnelId,
                    username: normalizedUsername,
                    accountStatus: "pending",
                    isActive: true
                },
                session
            });
        });
    } finally {
        await session.endSession();
    }

    await createdUser.populate("role", "code permissions");

    return formatUser(createdUser);
};

// Authenticate user with username and password
const login = async ({ username, password }) => {
    if (!username || !password) {
        throw createError("اسم المستخدم وكلمة المرور مطلوبان");
    }

    const user = await User.findOne({
        username: username.trim().toLowerCase()
    })
        .select("+password")
        .populate("role", "code permissions");

    if (!user || !(await user.comparePassword(password))) {
        throw createError(
            "اسم المستخدم أو كلمة المرور غير صحيحة",
            401
        );
    }

    validateAccountStatus(user);

    return formatUser(user);
};

// Validate refresh token and retrieve its user
const refreshToken = async (refreshTokenValue) => {
    if (!refreshTokenValue) {
        throw createError("رمز التجديد مطلوب", 401);
    }

    let decoded;

    try {
        decoded = jwt.verify(
            refreshTokenValue,
            process.env.REFRESH_ACCESS_TOKEN
        );
    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError"
        ) {
            throw createError(
                "رمز التجديد غير صالح أو منتهي الصلاحية",
                401
            );
        }

        throw error;
    }

    if (!decoded.userId) {
        throw createError("رمز التجديد غير صالح", 401);
    }

    const user = await User.findById(decoded.userId)
        .populate("role", "code permissions");

    if (!user) {
        throw createError("المستخدم غير موجود", 401);
    }

    validateAccountStatus(user);

    return formatUser(user);
};

// Get currently authenticated user's data
const getCurrentUser = async (userId) => {
    if (!userId) {
        throw createError("معرف المستخدم مطلوب", 400);
    }

    const user = await User.findById(userId)
        .populate("role", "code permissions");

    if (!user) {
        throw createError("المستخدم غير موجود", 404);
    }

    validateAccountStatus(user);

    return formatUser(user);
};

module.exports = {
    register,
    login,
    refreshToken,
    getCurrentUser
};
