
const express = require("express");

const userController = require("./user.controller");

const verifyToken = require("../../middlewares/auth.middleware");
const authorize = require("../../middlewares/authorize.middleware");

const PERMISSIONS = require("../roles/permissions");

const router = express.Router();

// All user management routes require authentication
router.use(verifyToken);

// Pending registration requests
router.get(
    "/pending",
    authorize(PERMISSIONS.USERS_VIEW),
    userController.getPendingUsers
);

// Approve registration request
router.patch(
    "/:id/approve",
    authorize(PERMISSIONS.USERS_CREATE),
    userController.approveUser
);

// Reject registration request
router.patch(
    "/:id/reject",
    authorize(PERMISSIONS.USERS_CREATE),
    userController.rejectUser
);

// Get all users with filters and pagination
router.get(
    "/",
    authorize(PERMISSIONS.USERS_VIEW),
    userController.getUsers
);

// Get one user
router.get(
    "/:id",
    authorize(PERMISSIONS.USERS_VIEW),
    userController.getUserById
);

// Update user information
router.patch(
    "/:id",
    authorize(PERMISSIONS.USERS_UPDATE),
    userController.updateUser
);

// Activate or deactivate user
router.patch(
    "/:id/status",
    authorize(PERMISSIONS.USERS_ACTIVATE),
    userController.updateUserStatus
);

module.exports = router;
