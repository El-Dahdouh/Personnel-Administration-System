
const assignmentService = require("./approval-assignment.service");

const handleError = (res, error) => {
    return res.status(error.statusCode || 500).json({
        success: false,
        message: error.message || "حدث خطأ داخلي في الخادم"
    });
};

const getAuditContext = (req) => ({
    actor: req.user,
    ipAddress: req.ip || null,
    userAgent: req.get("user-agent") || null
});

// Create assignment
const createAssignment = async (req, res) => {
    try {
        const assignment = await assignmentService.createAssignment({
            level: Number(req.body.level),
            userId: req.body.userId,
            departmentId: req.body.departmentId || null,
            ...getAuditContext(req)
        });

        return res.status(201).json({
            success: true,
            message: "تم إنشاء التكليف بنجاح",
            data: assignment
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Get all assignments
const getAssignments = async (req, res) => {
    try {
        let isActive;

        if (req.query.isActive !== undefined) {
            if (
                req.query.isActive !== "true" &&
                req.query.isActive !== "false"
            ) {
                return res.status(400).json({
                    success: false,
                    message: "قيمة حالة التكليف غير صحيحة"
                });
            }

            isActive = req.query.isActive === "true";
        }

        const result = await assignmentService.getAssignments({
            level: req.query.level,
            userId: req.query.userId,
            departmentId: req.query.departmentId,
            isActive,
            page: req.query.page || 1,
            limit: req.query.limit || 20
        });

        return res.status(200).json({
            success: true,
            data: result.assignments,
            pagination: result.pagination
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Get assignment by ID
const getAssignmentById = async (req, res) => {
    try {
        const assignment = await assignmentService.getAssignmentById(
            req.params.id
        );

        return res.status(200).json({
            success: true,
            data: assignment
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Deactivate assignment
const deactivateAssignment = async (req, res) => {
    try {
        const assignment =
            await assignmentService.deactivateAssignment({
                assignmentId: req.params.id,
                ...getAuditContext(req)
            });

        return res.status(200).json({
            success: true,
            message: "تم إنهاء التكليف بنجاح",
            data: assignment
        });
    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    createAssignment,
    getAssignments,
    getAssignmentById,
    deactivateAssignment
};
