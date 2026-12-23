
const express = require("express");

const { getAuditLogs } = require("./audit-log.controller");

const verifyToken = require("../../middlewares/auth.middleware");
const authorize = require("../../middlewares/authorize.middleware");

const router = express.Router();

router.use(verifyToken);

router.get(
    "/",
    authorize("audit_logs.view"),
    getAuditLogs
);

module.exports = router;
