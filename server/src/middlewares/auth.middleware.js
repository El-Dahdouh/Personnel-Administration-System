
const jwt = require("jsonwebtoken");
const User = require("../modules/users/user.model");
require("../modules/roles/role.model");

// Verify access token and authenticate user
const verifyToken = async (req, res, next) => {
    try {
        // Get access token from cookies
        const accessToken = req.cookies?.access_token;

        if (!accessToken) {
            return res.status(401).json({
                success: false,
                message: "يجب تسجيل الدخول أولاً"
            });
        }

        // Verify JWT
        const decoded = jwt.verify(
            accessToken,
            process.env.SECRET_ACCESS_TOKEN
        );

        if (!decoded.userId) {
            return res.status(401).json({
                success: false,
                message: "رمز الدخول غير صالح"
            });
        }

        // Find authenticated user
        const user = await User.findById(decoded.userId)
            .populate("role", "code permissions");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "المستخدم غير موجود"
            });
        }

        // Check account status
        if (user.accountStatus !== "active" || !user.isActive) {
            return res.status(403).json({
                success: false,
                message: "الحساب غير نشط"
            });
        }

        // Attach authenticated user to request
        req.user = user;

        next();

    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError"
        ) {
            return res.status(401).json({
                success: false,
                message: "رمز الدخول غير صالح أو منتهي الصلاحية"
            });
        }

        console.error("Authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "حدث خطأ في الخادم"
        });
    }
};

module.exports = verifyToken;
