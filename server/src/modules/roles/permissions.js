
const PERMISSIONS = {
    // User Management
    USERS_VIEW: "users.view",
    USERS_CREATE: "users.create",
    USERS_UPDATE: "users.update",
    USERS_ACTIVATE: "users.activate",

    // Approval Assignment Management
    APPROVAL_ASSIGNMENTS_VIEW: "approval_assignments.view",
    APPROVAL_ASSIGNMENTS_MANAGE: "approval_assignments.manage",

    // Leave Management
    LEAVES_CREATE: "leaves.create",
    LEAVES_VIEW_OWN: "leaves.view_own",
    LEAVES_VIEW_ASSIGNED: "leaves.view_assigned",
    LEAVES_APPROVE_LEVEL_1: "leaves.approve_level_1",
    LEAVES_APPROVE_LEVEL_2: "leaves.approve_level_2",
    LEAVES_APPROVE_LEVEL_3: "leaves.approve_level_3",
    LEAVES_APPROVE_LEVEL_4: "leaves.approve_level_4",
    LEAVES_APPROVE_LEVEL_5: "leaves.approve_level_5",

    // Duty Schedule
    DUTIES_VIEW: "duties.view",
    DUTIES_MANAGE: "duties.manage",
    DUTIES_PUBLISH: "duties.publish",

    // Duty Exchange
    DUTY_EXCHANGE_CREATE: "duty_exchange.create",
    DUTY_EXCHANGE_REVIEW: "duty_exchange.review",
    DUTY_EXCHANGE_APPROVE: "duty_exchange.approve",

    // Reports
    REPORTS_VIEW: "reports.view",

    // Audit Logs
    AUDIT_LOGS_VIEW: "audit_logs.view",

    // Organizational Structure
    ORGANIZATION_VIEW: "organization.view",
    ORGANIZATION_MANAGE: "organization.manage",

    // System Settings
    SYSTEM_SETTINGS_MANAGE: "system_settings.manage"
};

module.exports = PERMISSIONS;
