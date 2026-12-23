
const userService = require("./user.service");

// Handle service errors
const handleError = (res, error) => {
    return res.status(error.statusCode || 500).json({
        success: false,
        message: error.message || "حدث خطأ داخلي في الخادم"
    });
};

// Build audit context from authenticated request
const getAuditContext = (req) => ({
    actor: req.user,
    ipAddress: req.ip || null,
    userAgent: req.get("user-agent") || null
});

// Get pending registration requests
const getPendingUsers = async (req, res) => {
    try {
        const users = await userService.getPendingUsers();

        return res.status(200).json({
            success: true,
            count: users.length,
            data: users
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Approve a registration request
const approveUser = async (req, res) => {
    try {
        const user = await userService.approveUser(
            req.params.id,
            getAuditContext(req)
        );

        return res.status(200).json({
            success: true,
            message: "تمت الموافقة على طلب التسجيل بنجاح",
            data: user
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Reject a registration request
const rejectUser = async (req, res) => {
    try {
        const user = await userService.rejectUser(
            req.params.id,
            getAuditContext(req)
        );

        return res.status(200).json({
            success: true,
            message: "تم رفض طلب التسجيل",
            data: user
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Get users with filters and pagination
const getUsers = async (req, res) => {
    try {
        const result = await userService.getUsers({
            search: req.query.search,
            departmentId: req.query.departmentId,
            roleId: req.query.roleId,
            accountStatus: req.query.accountStatus,
            isActive:
                req.query.isActive === undefined
                    ? undefined
                    : req.query.isActive === "true"
                        ? true
                        : req.query.isActive === "false"
                            ? false
                            : undefined,
            page: req.query.page,
            limit: req.query.limit
        });

        return res.status(200).json({
            success: true,
            data: result.users,
            pagination: result.pagination
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Get one user
const getUserById = async (req, res) => {
    try {
        const user = await userService.getUserById(req.params.id);

        return res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Update user information
const updateUser = async (req, res) => {
    try {
        const user = await userService.updateUser(
            req.params.id,
            req.body,
            getAuditContext(req)
        );

        return res.status(200).json({
            success: true,
            message: "تم تحديث بيانات الضابط بنجاح",
            data: user
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Activate or deactivate user
const updateUserStatus = async (req, res) => {
    try {
        const user = await userService.updateUserStatus(
            req.params.id,
            req.body.isActive,
            getAuditContext(req)
        );

        return res.status(200).json({
            success: true,
            message: req.body.isActive
                ? "تم تفعيل الحساب بنجاح"
                : "تم تعطيل الحساب بنجاح",
            data: user
        });
    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    getPendingUsers,
    approveUser,
    rejectUser,
    getUsers,
    getUserById,
    updateUser,
    updateUserStatus
};
