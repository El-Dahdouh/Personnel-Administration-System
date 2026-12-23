
const mongoose = require("mongoose");

const Role = require("../modules/roles/role.model");
const User = require("../modules/users/user.model");
const ROLES = require("../modules/roles/roles.config");

const LEGACY_ROLE_CODES = [
    "leave_approver_level_1",
    "leave_approver_level_2",
    "leave_approver_level_3",
    "leave_approver_level_4",
    "leave_approver_level_5"
];

const seedRoles = async () => {
    const session = await mongoose.startSession();

    try {
        await session.withTransaction(async () => {
            // Create or update the two supported roles.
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
                    {
                        upsert: true,
                        session
                    }
                );
            }

            const officerRole = await Role.findOne({
                code: "officer"
            }).session(session);

            if (!officerRole) {
                throw new Error("Officer role was not created");
            }

            // Find old approval role documents.
            const legacyRoles = await Role.find({
                code: { $in: LEGACY_ROLE_CODES }
            }).session(session);

            const legacyRoleIds = legacyRoles.map(role => role._id);

            // Move users from legacy approval roles to the general officer role.
            // Their ApprovalAssignment documents remain unchanged.
            if (legacyRoleIds.length > 0) {
                await User.updateMany(
                    {
                        role: { $in: legacyRoleIds }
                    },
                    {
                        $set: {
                            role: officerRole._id
                        }
                    },
                    {
                        session
                    }
                );

                // Remove obsolete role documents after users have been migrated.
                await Role.deleteMany(
                    {
                        _id: { $in: legacyRoleIds }
                    },
                    {
                        session
                    }
                );
            }
        });

        console.log("Roles seeded and legacy roles migrated successfully");
    } catch (error) {
        console.error("Roles seeding failed:", error.message);
        throw error;
    } finally {
        await session.endSession();
    }
};

module.exports = seedRoles;
