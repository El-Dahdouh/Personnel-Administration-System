
const authorize = (...requiredPermissions) => {
    return (req, res, next) => {
        // Ensure user is authenticated
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "يجب تسجيل الدخول أولاً"
            });
        }

        const userPermissions = req.user.role?.permissions || [];

        // Check whether the user has all required permissions
        const hasPermission = requiredPermissions.every(permission =>
            userPermissions.includes(permission)
        );

        if (!hasPermission) {
            return res.status(403).json({
                success: false,
                message: "ليس لديك صلاحية لتنفيذ هذا الإجراء"
            });
        }

        next();
    };
};

module.exports = authorize;
