
const express = require("express");

const assignmentController = require("./approval-assignment.controller");

const verifyToken = require("../../middlewares/auth.middleware");
const authorize = require("../../middlewares/authorize.middleware");
const PERMISSIONS = require("../roles/permissions");

const router = express.Router();

router.use(verifyToken);

// Get assignments and their history
router.get(
    "/",
    authorize(PERMISSIONS.APPROVAL_ASSIGNMENTS_VIEW),
    assignmentController.getAssignments
);

// Create a new assignment
router.post(
    "/",
    authorize(PERMISSIONS.APPROVAL_ASSIGNMENTS_MANAGE),
    assignmentController.createAssignment
);

// Get one assignment
router.get(
    "/:id",
    authorize(PERMISSIONS.APPROVAL_ASSIGNMENTS_VIEW),
    assignmentController.getAssignmentById
);

// Deactivate an assignment without deleting its history
router.patch(
    "/:id/deactivate",
    authorize(PERMISSIONS.APPROVAL_ASSIGNMENTS_MANAGE),
    assignmentController.deactivateAssignment
);

module.exports = router;
