
const PERMISSIONS = require("./permissions");

const ROLES = [
    {
        name: "ضابط",
        code: "officer",
        description: "حساب الضابط العادي",
        permissions: [
            PERMISSIONS.LEAVES_CREATE,
            PERMISSIONS.LEAVES_VIEW_OWN,
            PERMISSIONS.DUTIES_VIEW,
            PERMISSIONS.DUTY_EXCHANGE_CREATE
        ]
    },
    {
        name: "معتمد الإجازات - المستوى الأول",
        code: "leave_approver_level_1",
        description: "رئيس قسم الضابط المسؤول عن اعتماد المستوى الأول",
        permissions: [
            PERMISSIONS.LEAVES_VIEW_ASSIGNED,
            PERMISSIONS.LEAVES_APPROVE_LEVEL_1
        ]
    },
    {
        name: "معتمد الإجازات - المستوى الثاني",
        code: "leave_approver_level_2",
        description: "مسؤول اعتماد المستوى الثاني لجميع الضباط",
        permissions: [
            PERMISSIONS.LEAVES_VIEW_ASSIGNED,
            PERMISSIONS.LEAVES_APPROVE_LEVEL_2
        ]
    },
    {
        name: "معتمد الإجازات - المستوى الثالث",
        code: "leave_approver_level_3",
        description: "مسؤول اعتماد المستوى الثالث لجميع الضباط",
        permissions: [
            PERMISSIONS.LEAVES_VIEW_ASSIGNED,
            PERMISSIONS.LEAVES_APPROVE_LEVEL_3
        ]
    },
    {
        name: "معتمد الإجازات - المستوى الرابع",
        code: "leave_approver_level_4",
        description: "مسؤول اعتماد المستوى الرابع وإدارة ومراجعة ونشر جداول النوبتجيات وطلبات تبادلها",
        permissions: [
            PERMISSIONS.LEAVES_VIEW_ASSIGNED,
            PERMISSIONS.LEAVES_APPROVE_LEVEL_4,
            PERMISSIONS.DUTY_EXCHANGE_REVIEW,
            PERMISSIONS.DUTY_EXCHANGE_APPROVE,
            PERMISSIONS.DUTIES_VIEW,
            PERMISSIONS.DUTIES_MANAGE,
            PERMISSIONS.DUTIES_PUBLISH
        ]
    },
    {
        name: "معتمد الإجازات - المستوى الخامس",
        code: "leave_approver_level_5",
        description: "المسؤول عن الاعتماد النهائي لجميع الضباط",
        permissions: [
            PERMISSIONS.LEAVES_VIEW_ASSIGNED,
            PERMISSIONS.LEAVES_APPROVE_LEVEL_5
        ]
    },
    {
        name: "مدير النظام",
        code: "system_admin",
        description: "إدارة المستخدمين والهيكل التنظيمي وإعدادات النظام",
        permissions: [
            PERMISSIONS.USERS_VIEW,
            PERMISSIONS.USERS_CREATE,
            PERMISSIONS.USERS_UPDATE,
            PERMISSIONS.USERS_ACTIVATE,
            PERMISSIONS.ORGANIZATION_VIEW,
            PERMISSIONS.ORGANIZATION_MANAGE,
            PERMISSIONS.SYSTEM_SETTINGS_MANAGE,
            PERMISSIONS.REPORTS_VIEW,
            PERMISSIONS.AUDIT_LOGS_VIEW,
            PERMISSIONS.LEAVES_VIEW_ASSIGNED,
            PERMISSIONS.LEAVES_APPROVE_LEVEL_5
        ]
    }
];

module.exports = ROLES;
