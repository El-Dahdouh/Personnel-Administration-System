
const express = require("express");

const dutyTypeController = require("./duty-type.controller");
const verifyJWT = require("../../middlewares/auth.middleware");
const authorize = require("../../middlewares/authorize.middleware");
const PERMISSIONS = require("../roles/permissions");

const router = express.Router();

// All routes require authentication
router.use(verifyJWT);

// Get all duty types
router.get(
    "/",
    authorize(PERMISSIONS.DUTIES_VIEW),
    dutyTypeController.getAllDutyTypes
);

// Get duty type by ID
router.get(
    "/:id",
    authorize(PERMISSIONS.DUTIES_VIEW),
    dutyTypeController.getDutyTypeById
);

// Create duty type
router.post(
    "/",
    authorize(PERMISSIONS.DUTIES_MANAGE),
    dutyTypeController.createDutyType
);

// Update duty type
router.put(
    "/:id",
    authorize(PERMISSIONS.DUTIES_MANAGE),
    dutyTypeController.updateDutyType
);

// Activate duty type
router.patch(
    "/:id/activate",
    authorize(PERMISSIONS.DUTIES_MANAGE),
    dutyTypeController.activateDutyType
);

// Deactivate duty type
router.patch(
    "/:id/deactivate",
    authorize(PERMISSIONS.DUTIES_MANAGE),
    dutyTypeController.deactivateDutyType
);

module.exports = router;
