
const express = require("express");

const dutyScheduleController = require("./duty-schedule.controller");
const verifyJWT = require("../../middlewares/auth.middleware");
const authorize = require("../../middlewares/authorize.middleware");
const PERMISSIONS = require("../roles/permissions");

const router = express.Router();

// All routes require authentication
router.use(verifyJWT);

// Get monthly schedule
router.get(
    "/:id",
    authorize(PERMISSIONS.DUTIES_VIEW),
    dutyScheduleController.getMonthlySchedule
);

// Create monthly schedule
router.post(
    "/",
    authorize(PERMISSIONS.DUTIES_MANAGE),
    dutyScheduleController.createMonthlySchedule
);

// Update participating officers
router.put(
    "/:id/officers",
    authorize(PERMISSIONS.DUTIES_MANAGE),
    dutyScheduleController.updateParticipatingOfficers
);

// Update individual duty assignment
router.patch(
    "/:id/assignments",
    authorize(PERMISSIONS.DUTIES_MANAGE),
    dutyScheduleController.updateAssignment
);

// Approve monthly schedule
router.patch(
    "/:id/approve",
    authorize(PERMISSIONS.DUTIES_MANAGE),
    dutyScheduleController.approveSchedule
);

// Publish monthly schedule
router.patch(
    "/:id/publish",
    authorize(PERMISSIONS.DUTIES_PUBLISH),
    dutyScheduleController.publishSchedule
);

module.exports = router;
