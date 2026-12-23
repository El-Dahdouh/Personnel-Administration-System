
const leaveService = require("./leave.service");

const handleError = (res, error) => {
    return res.status(error.statusCode || 500).json({
        success: false,
        message: error.statusCode
            ? error.message
            : "حدث خطأ داخلي في الخادم"
    });
};

// Audit Context
const getAuditContext = (req) => ({
    ipAddress: req.ip || null,
    userAgent: req.get("user-agent") || null
});

// Create Leave Request
const createLeave = async (req, res) => {
    try {
        const leave = await leaveService.createLeave(
            req.user.id,
            req.body,
            getAuditContext(req)
        );

        return res.status(201).json({
            success: true,
            message: "تم إرسال طلب الإجازة بنجاح",
            data: leave
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Get My Leave Requests
const getMyLeaves = async (req, res) => {
    try {
        const leaves = await leaveService.getMyLeaves(req.user.id);

        return res.status(200).json({
            success: true,
            results: leaves.length,
            data: leaves
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Get Assigned Leave Requests
const getAssignedLeaves = async (req, res) => {
    try {
        const leaves = await leaveService.getAssignedLeaves(req.user.id);

        return res.status(200).json({
            success: true,
            results: leaves.length,
            data: leaves
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Review Leave Request
const reviewLeave = async (req, res) => {
    try {
        const leave = await leaveService.reviewLeave(
            req.user.id,
            req.params.id,
            req.body,
            getAuditContext(req)
        );

        return res.status(200).json({
            success: true,
            message: "تم تسجيل قرار مراجعة الإجازة بنجاح",
            data: leave
        });
    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    createLeave,
    getMyLeaves,
    getAssignedLeaves,
    reviewLeave
};
