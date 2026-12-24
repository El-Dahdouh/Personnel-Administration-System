
const authService = require("./auth.service");
const tokenService = require("../tokens/token.service");

// Shared cookie configuration
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
};

// Login
const login = async (req, res) => {
    try {
        const user = await authService.login(req.body);

        const accessToken = tokenService.generateAccessToken(user._id);
        const refreshToken = tokenService.generateRefreshToken(user._id);

        res.cookie("access_token", accessToken, {
            ...cookieOptions,
            maxAge: 15 * 60 * 1000
        });

        res.cookie("refresh_token", refreshToken, {
            ...cookieOptions,
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        return res.status(200).json({
            success: true,
            message: "تم تسجيل الدخول بنجاح",
            data: { user }
        });
    } catch (error) {
        console.error("Login failed:", error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ في الخادم"
        });
    }
};

// Register
const register = async (req, res) => {
    try {
        const user = await authService.register(req.body);

        return res.status(201).json({
            success: true,
            message: "تم إرسال طلب إنشاء الحساب بنجاح، في انتظار موافقة مدير النظام",
            data: { user }
        });
    } catch (error) {
        console.error("Registration failed:", error.message);

        const statusCode = error.code === 11000
            ? 409
            : error.statusCode || 500;

        return res.status(statusCode).json({
            success: false,
            message: error.code === 11000
                ? "الرقم العسكري أو اسم المستخدم مسجل بالفعل"
                : error.statusCode
                    ? error.message
                    : "حدث خطأ في الخادم"
        });
    }
};

// Refresh access token
const refreshToken = async (req, res) => {
    try {
        const refreshTokenValue = req.cookies?.refresh_token;

        const user = await authService.refreshToken(refreshTokenValue);

        const newAccessToken = tokenService.generateAccessToken(user._id);

        res.cookie("access_token", newAccessToken, {
            ...cookieOptions,
            maxAge: 15 * 60 * 1000
        });

        return res.status(200).json({
            success: true,
            message: "تم تجديد رمز الدخول بنجاح"
        });
    } catch (error) {
        console.error("Refresh token failed:", error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ في الخادم"
        });
    }
};

// Get current authenticated user
const getCurrentUser = async (req, res) => {
    try {
        const user = await authService.getCurrentUser(req.user._id);

        // Preserve effective permissions calculated by verifyToken.
        if (user.role && req.user.role) {
            user.role.permissions = req.user.role.permissions;
        }

        return res.status(200).json({
            success: true,
            data: { user }
        });
    } catch (error) {
        console.error("Get current user failed:", error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ في الخادم"
        });
    }
};

// Logout
const logout = (req, res) => {
    res.clearCookie("access_token", cookieOptions);
    res.clearCookie("refresh_token", cookieOptions);

    return res.status(200).json({
        success: true,
        message: "تم تسجيل الخروج بنجاح"
    });
};

module.exports = {
    register,
    login,
    refreshToken,
    getCurrentUser,
    logout
};
