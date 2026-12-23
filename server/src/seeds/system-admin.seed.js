
const User = require("../modules/users/user.model");
const Role = require("../modules/roles/role.model");
const Rank = require("../modules/ranks/rank.model");
const ApprovalAssignment = require("../modules/approvalAssignments/approval-assignment.model");

const seedSystemAdmin = async () => {
    let createdAdmin = null;

    try {
        const {
            ADMIN_PERSONNEL_ID,
            ADMIN_FULL_NAME,
            ADMIN_RANK_CODE,
            ADMIN_USERNAME,
            ADMIN_PASSWORD,
            ADMIN_JOB_TITLE
        } = process.env;

        // Validate required environment variables
        const requiredValues = {
            ADMIN_PERSONNEL_ID,
            ADMIN_FULL_NAME,
            ADMIN_RANK_CODE,
            ADMIN_USERNAME,
            ADMIN_PASSWORD,
            ADMIN_JOB_TITLE
        };

        for (const [key, value] of Object.entries(requiredValues)) {
            if (!value || !value.trim()) {
                throw new Error(`Missing environment variable: ${key}`);
            }
        }

        if (
            !ADMIN_JOB_TITLE ||
            ADMIN_JOB_TITLE === "اكتب المسمى الوظيفي الحقيقي هنا"
        ) {
            throw new Error("Please set the actual system admin job title");
        }

        // Find system admin role
        const adminRole = await Role.findOne({
            code: "system_admin"
        });

        if (!adminRole) {
            throw new Error("System admin role does not exist");
        }

        // Ensure there is no existing system admin
        const existingAdmin = await User.findOne({
            role: adminRole._id
        });

        if (existingAdmin) {
            throw new Error("A system admin account already exists");
        }

        // Ensure level 5 is not already assigned
        const existingAssignment = await ApprovalAssignment.findOne({
            level: 5,
            isActive: true
        });

        if (existingAssignment) {
            throw new Error("An active level 5 assignment already exists");
        }

        // Find admin rank
        const adminRank = await Rank.findOne({
            code: ADMIN_RANK_CODE.trim().toUpperCase(),
            isActive: true
        });

        if (!adminRank) {
            throw new Error("The specified rank does not exist or is inactive");
        }

        // Create system admin account
        createdAdmin = await User.create({
            personnelId: ADMIN_PERSONNEL_ID.trim(),
            fullName: ADMIN_FULL_NAME.trim(),
            rank: adminRank._id,
            jobTitle: ADMIN_JOB_TITLE,
            department: null,
            section: null,
            username: ADMIN_USERNAME.trim().toLowerCase(),
            password: ADMIN_PASSWORD,
            role: adminRole._id,
            accountStatus: "active",
            isActive: true
        });

        // Assign level 5 approval responsibility
        await ApprovalAssignment.create({
            level: 5,
            user: createdAdmin._id,
            department: null,
            isActive: true
        });

        console.log("System admin created successfully");
    } catch (error) {
        // Roll back the newly created user if assignment creation fails
        if (createdAdmin) {
            await User.deleteOne({
                _id: createdAdmin._id
            });
        }

        console.error("System admin seeding failed:", error.message);
        throw error;
    }
};

module.exports = seedSystemAdmin;
