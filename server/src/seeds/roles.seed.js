
const Role = require("../modules/roles/role.model");
const ROLES = require("../modules/roles/roles.config");

const seedRoles = async () => {
    try {
        for (const roleData of ROLES) {
            await Role.updateOne(
                { code: roleData.code },
                {
                    $set: {
                        name: roleData.name,
                        description: roleData.description,
                        permissions: roleData.permissions,
                        isSystem: true
                    }
                },
                { upsert: true }
            );
        }

        console.log("Roles seeded successfully");
    } catch (error) {
        console.error("Roles seeding failed:", error.message);
        throw error;
    }
};

module.exports = seedRoles;
