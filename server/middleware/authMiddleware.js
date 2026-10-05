const jwt = require("jsonwebtoken");

const User = require("../models/User");


// ===============================
// Protect Routes
// ===============================

const protect = async (req, res, next) => {
    try {
        const authHeader =
            req.headers.authorization;

        // ===============================
        // CHECK TOKEN
        // ===============================

        if (
            !authHeader ||
            !authHeader.startsWith("Bearer ")
        ) {
            return res.status(401).json({
                message: "Login required",
            });
        }

        // ===============================
        // GET TOKEN
        // ===============================

        const token =
            authHeader.split(" ")[1];

        // ===============================
        // VERIFY JWT
        // ===============================

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // ===============================
        // CHECK USER
        // ===============================

        const user = await User.findById(
            decoded.userId
        ).select("_id username email role isActive");

        if (!user) {
            return res.status(401).json({
                message: "User account not found",
            });
        }

        // ===============================
        // CHECK ACCOUNT STATUS
        // ===============================

        if (user.isActive === false) {
            return res.status(403).json({
                message:
                    "Your account has been deactivated by the administrator",
                accountDeactivated: true,
            });
        }

        // ===============================
        // SET USER
        // ===============================

        req.user = {
            userId: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
            isActive: user.isActive,
        };

        // ===============================
        // CONTINUE
        // ===============================

        next();

    } catch (error) {
        console.error(
            "Auth Middleware Error:",
            error.message
        );

        return res.status(401).json({
            message:
                "Invalid or expired token",
        });
    }
};


// ===============================
// Admin Only
// ===============================

const adminOnly = (req, res, next) => {

    if (req.user?.role !== "admin") {
        return res.status(403).json({
            message:
                "Admin access required",
        });
    }

    next();
};


// ===============================
// Export
// ===============================

module.exports = {
    protect,
    adminOnly,
};