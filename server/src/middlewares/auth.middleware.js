
const jwt = require("jsonwebtoken");

const User = require("../modules/users/user.model");
const ApprovalAssignment = require("../modules/approvalAssignments/approval-assignment.model");
const PERMISSIONS = require("../modules/roles/permissions");

require("../modules/roles/role.model");

// Permissions that must come only from active assignments.
const ASSIGNMENT_CONTROLLED_PERMISSIONS = [
    PERMISSIONS.LEAVES_VIEW_ASSIGNED,
    PERMISSIONS.LEAVES_APPROVE_LEVEL_1,
    PERMISSIONS.LEAVES_APPROVE_LEVEL_2,
    PERMISSIONS.LEAVES_APPROVE_LEVEL_3,
    PERMISSIONS.LEAVES_APPROVE_LEVEL_4,
    PERMISSIONS.LEAVES_APPROVE_LEVEL_5,
    PERMISSIONS.DUTIES_MANAGE,
    PERMISSIONS.DUTIES_PUBLISH,
    PERMISSIONS.DUTY_EXCHANGE_REVIEW,
    PERMISSIONS.DUTY_EXCHANGE_APPROVE
];

// Verify access token and authenticate user.
const verifyToken = async (req, res, next) => {
    try {
        const accessToken = req.cookies?.access_token;

        if (!accessToken) {
            return res.status(401).json({
                success: false,
                message: "يجب تسجيل الدخول أولاً"
            });
        }

        const decoded = jwt.verify(
            accessToken,
            process.env.SECRET_ACCESS_TOKEN
        );

        if (!decoded.userId) {
            return res.status(401).json({
                success: false,
                message: "رمز الدخول غير صالح"
            });
        }

        const user = await User.findById(decoded.userId)
            .populate("role", "code permissions");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "المستخدم غير موجود"
            });
        }

        if (user.accountStatus !== "active" || !user.isActive) {
            return res.status(403).json({
                success: false,
                message: "الحساب غير نشط"
            });
        }

        const roleCode = user.role?.code;

        // Remove assignment-controlled permissions from the general role.
        const controlledPermissions = new Set(
            ASSIGNMENT_CONTROLLED_PERMISSIONS
        );

        const effectivePermissions = new Set(
            (user.role?.permissions || []).filter(
                permission => !controlledPermissions.has(permission)
            )
        );

        // Load active assignments for this user.
        const assignments = await ApprovalAssignment.find({
            user: user._id,
            isActive: true
        }).select("level department");

        for (const assignment of assignments) {
            const level = assignment.level;

            // Level 5 is exclusively for the system administrator.
            if (level === 5) {
                if (
                    roleCode === "system_admin" &&
                    !assignment.department
                ) {
                    effectivePermissions.add(
                        PERMISSIONS.LEAVES_VIEW_ASSIGNED
                    );

                    effectivePermissions.add(
                        PERMISSIONS.LEAVES_APPROVE_LEVEL_5
                    );
                }

                continue;
            }

            // The system administrator uses level 5 only.
            if (roleCode === "system_admin") {
                continue;
            }

            // Only levels 1 through 4 are valid for other accounts.
            if (level < 1 || level > 4) {
                continue;
            }

            // Level 1 must belong to the user's own department.
            if (level === 1) {
                if (
                    !user.department ||
                    !assignment.department ||
                    String(assignment.department) !==
                        String(user.department)
                ) {
                    continue;
                }
            }

            // Levels 2 through 4 must be global assignments.
            if (level >= 2 && assignment.department) {
                continue;
            }

            effectivePermissions.add(
                PERMISSIONS.LEAVES_VIEW_ASSIGNED
            );

            effectivePermissions.add(
                PERMISSIONS[`LEAVES_APPROVE_LEVEL_${level}`]
            );

            // Level 4 also manages duty schedules and duty exchanges.
            if (level === 4) {
                effectivePermissions.add(PERMISSIONS.DUTIES_VIEW);
                effectivePermissions.add(PERMISSIONS.DUTIES_MANAGE);
                effectivePermissions.add(PERMISSIONS.DUTIES_PUBLISH);
                effectivePermissions.add(
                    PERMISSIONS.DUTY_EXCHANGE_REVIEW
                );
                effectivePermissions.add(
                    PERMISSIONS.DUTY_EXCHANGE_APPROVE
                );
            }
        }

        // Apply effective permissions to this request only.
        // The database Role document is not modified.
        if (user.role) {
            user.role.permissions = [...effectivePermissions];
        }

        req.user = user;

        next();

    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError"
        ) {
            return res.status(401).json({
                success: false,
                message: "رمز الدخول غير صالح أو منتهي الصلاحية"
            });
        }

        console.error("Authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ في الخادم"
        });
    }
};

module.exports = verifyToken;
