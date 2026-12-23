
const Department = require("../modules/departments/department.model");

const DEPARTMENTS = [
    { name: "مجموعة العمليات البحرية", code: "NAVAL_OPERATIONS_GROUP" },
    { name: "مجموعة مساعد القائد للقوات الخاصة", code: "SPECIAL_FORCES_COMMAND_GROUP" },
    { name: "مساعد القائد للأمن", code: "SECURITY_ASSISTANT_COMMANDER" },
    { name: "محور التنمية", code: "DEVELOPMENT_AXIS" },
    { name: "قيادة المدفعية", code: "ARTILLERY_COMMAND" },
    { name: "قيادة الدفاع الجوي", code: "AIR_DEFENSE_COMMAND" },
    { name: "قيادة حرس الحدود", code: "BORDER_GUARD_COMMAND" },
    { name: "شعبة العمليات", code: "OPERATIONS_BRANCH" },
    { name: "إعداد الدولة للحرب", code: "STATE_WAR_PREPARATION" },
    { name: "مكتب المستشار السياسي", code: "POLITICAL_ADVISOR_OFFICE" },
    { name: "شعبة التدريب", code: "TRAINING_BRANCH" },
    { name: "المركز الرياضي", code: "SPORTS_CENTER" },
    { name: "شعبة التنظيم والإدارة", code: "ORGANIZATION_ADMINISTRATION_BRANCH" },
    { name: "شعبة الإمداد والتموين", code: "SUPPLY_LOGISTICS_BRANCH" },
    { name: "الشعبة الهندسية", code: "ENGINEERING_BRANCH" },
    { name: "المستشفي الميداني", code: "FIELD_HOSPITAL" },
    { name: "فرع الاشارة", code: "SIGNALS_BRANCH" },
    { name: "فرع الاستطلاع", code: "RECONNAISSANCE_BRANCH" },
    { name: "فرع الأسلحة والذخيرة", code: "WEAPONS_AMMUNITION_BRANCH" },
    { name: "قسم الأمن", code: "SECURITY_SECTION" },
    { name: "فرع القضاء العسكري", code: "MILITARY_JUSTICE_BRANCH" },
    { name: "فرع نظم المعلومات", code: "INFORMATION_SYSTEMS_BRANCH" },
    { name: "فرع شئون الضباط", code: "OFFICERS_AFFAIRS_BRANCH" },
    { name: "فرع شئون فنية مدرعات", code: "ARMORED_TECHNICAL_AFFAIRS_BRANCH" },
    { name: "فرع الحرب الكيميائية", code: "CHEMICAL_WARFARE_BRANCH" },
    { name: "فرع الحرب الالكترونية", code: "ELECTRONIC_WARFARE_BRANCH" },
    { name: "فرع المركبات", code: "VEHICLES_BRANCH" },
    { name: "فرع الشرطة العسكرية", code: "MILITARY_POLICE_BRANCH" },
    { name: "فرع الشئون المعنوية", code: "MORALE_AFFAIRS_BRANCH" },
    { name: "الفرع المالي", code: "FINANCE_BRANCH" },
    { name: "فوج المقر", code: "HEADQUARTERS_REGIMENT" },
    { name: "كتيبة الدفاع والحراسة", code: "DEFENSE_GUARD_BATTALION" },
    { name: "كتيبة النقل", code: "TRANSPORT_BATTALION" },
    { name: "كتيبة الإشارة", code: "SIGNALS_BATTALION" }
];

const seedDepartments = async () => {
    try {
        for (const departmentData of DEPARTMENTS) {
            await Department.updateOne(
                { code: departmentData.code },
                {
                    $set: {
                        name: departmentData.name,
                        isActive: true
                    }
                },
                { upsert: true }
            );
        }

        console.log("Departments seeded successfully");
    } catch (error) {
        console.error("Departments seeding failed:", error.message);
        throw error;
    }
};

module.exports = seedDepartments;
