
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");

const authRoutes = require("./modules/auth/auth.routes");
const userRoutes = require("./modules/users/user.routes");
const assignmentRoutes = require("./modules/approvalAssignments/approval-assignment.routes");
const dutyTypeRoutes = require("./modules/dutyTypes/duty-type.routes");
const dutyScheduleRoutes = require("./modules/dutySchedules/duty-schedule.routes");
const dutyExchangeRoutes = require("./modules/dutyExchanges/duty-exchange.routes");
const leaveRoutes = require("./modules/leaves/leave.routes");
const auditLogRoutes = require("./modules/auditLogs/audit-log.routes");

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
    cors({
        origin: process.env.CLIENT_URL,
        credentials: true
    })
);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cookie parser
app.use(cookieParser());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/approval-assignments", assignmentRoutes);
app.use("/api/duty-types", dutyTypeRoutes);
app.use("/api/duty-schedules", dutyScheduleRoutes);
app.use("/api/duty-exchanges", dutyExchangeRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/audit-logs", auditLogRoutes);

// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Server is running"
    });
});

module.exports = app;
