const express = require("express");

const leaveController = require("./leave.controller");

const verifyToken = require("../../middlewares/auth.middleware");
const authorize = require("../../middlewares/authorize.middleware");

const PERMISSIONS = require("../roles/permissions");

const router = express.Router();

// Check if user has at least one of the supplied permissions
const authorizeAny = (...requiredPermissions) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "يجب تسجيل الدخول أولاً"
            });
        }

        const userPermissions = req.user.role?.permissions || [];

        const hasPermission = requiredPermissions.some(permission =>
            userPermissions.includes(permission)
        );

        if (!hasPermission) {
            return res.status(403).json({
                success: false,
                message: "ليس لديك صلاحية لتنفيذ هذا الإجراء"
            });
        }

        next();
    };
};

// All leave routes require authentication
router.use(verifyToken);

// Create a leave request
router.post(
    "/",
    authorize(PERMISSIONS.LEAVES_CREATE),
    leaveController.createLeave
);

// Get current officer's leave requests
router.get(
    "/my-requests",
    authorize(PERMISSIONS.LEAVES_VIEW_OWN),
    leaveController.getMyLeaves
);

// Get leave requests assigned to current approver
router.get(
    "/assigned",
    authorize(PERMISSIONS.LEAVES_VIEW_ASSIGNED),
    leaveController.getAssignedLeaves
);

// Approve or reject a leave request
router.patch(
    "/:id/review",
    authorizeAny(
        PERMISSIONS.LEAVES_APPROVE_LEVEL_1,
        PERMISSIONS.LEAVES_APPROVE_LEVEL_2,
        PERMISSIONS.LEAVES_APPROVE_LEVEL_3,
        PERMISSIONS.LEAVES_APPROVE_LEVEL_4,
        PERMISSIONS.LEAVES_APPROVE_LEVEL_5
    ),
    leaveController.reviewLeave
);

module.exports = router;