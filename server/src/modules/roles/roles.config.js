
const PERMISSIONS = require("./permissions");

const ROLES = [
    {
        name: "ضابط",
        code: "officer",
        description:
            "حساب الضابط العادي، وتُمنح صلاحيات الاعتماد من خلال التكليفات النشطة",
        permissions: [
            PERMISSIONS.LEAVES_CREATE,
            PERMISSIONS.LEAVES_VIEW_OWN,
            PERMISSIONS.DUTIES_VIEW,
            PERMISSIONS.DUTY_EXCHANGE_CREATE
        ]
    },
    {
        name: "مدير النظام",
        code: "system_admin",
        description:
            "إدارة المستخدمين والتكليفات والهيكل التنظيمي وإعدادات النظام",
        permissions: [
            PERMISSIONS.USERS_VIEW,
            PERMISSIONS.USERS_CREATE,
            PERMISSIONS.USERS_UPDATE,
            PERMISSIONS.USERS_ACTIVATE,

            PERMISSIONS.APPROVAL_ASSIGNMENTS_VIEW,
            PERMISSIONS.APPROVAL_ASSIGNMENTS_MANAGE,

            PERMISSIONS.ORGANIZATION_VIEW,
            PERMISSIONS.ORGANIZATION_MANAGE,
            PERMISSIONS.SYSTEM_SETTINGS_MANAGE,
            PERMISSIONS.REPORTS_VIEW,
            PERMISSIONS.AUDIT_LOGS_VIEW
        ]
    }
];

module.exports = ROLES;
