
const express = require("express");
const authController = require("./auth.controller");
const verifyToken = require("../../middlewares/auth.middleware");
const authorize = require("../../middlewares/authorize.middleware");
const PERMISSIONS = require("../roles/permissions");

const router = express.Router();

// Public routes
router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/refresh-token", authController.refreshToken);

// Protected routes
router.get("/me", verifyToken, authController.getCurrentUser);

router.post("/logout", authController.logout);

// Temporary RBAC test route
router.get(
    "/test-permission",
    verifyToken,
    authorize(PERMISSIONS.USERS_VIEW),
    (req, res) => {
        return res.status(200).json({
            success: true,
            message: "لديك صلاحية عرض المستخدمين"
        });
    }
);

module.exports = router;
