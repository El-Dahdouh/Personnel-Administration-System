
const express = require("express");

const dutyExchangeController = require("./duty-exchange.controller");
const verifyJWT = require("../../middlewares/auth.middleware");
const authorize = require("../../middlewares/authorize.middleware");
const PERMISSIONS = require("../roles/permissions");

const router = express.Router();

// All routes require authentication
router.use(verifyJWT);

// Create exchange request
router.post(
    "/",
    authorize(PERMISSIONS.DUTY_EXCHANGE_CREATE),
    dutyExchangeController.createDutyExchange
);

// Get current officer's exchange requests
router.get(
    "/my-requests",
    authorize(PERMISSIONS.DUTY_EXCHANGE_CREATE),
    dutyExchangeController.getMyDutyExchanges
);

// Get pending requests for level 4
router.get(
    "/pending",
    authorize(PERMISSIONS.DUTY_EXCHANGE_REVIEW),
    dutyExchangeController.getPendingDutyExchanges
);

// Review exchange request
router.patch(
    "/:id/review",
    authorize(PERMISSIONS.DUTY_EXCHANGE_APPROVE),
    dutyExchangeController.reviewDutyExchange
);

module.exports = router;
