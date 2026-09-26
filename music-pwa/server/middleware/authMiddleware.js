const jwt = require("jsonwebtoken");


// ===============================
// Protect Routes
// ===============================
const protect = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (
            !authHeader ||
            !authHeader.startsWith("Bearer ")
        ) {
            return res.status(401).json({
                message: "Login required",
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;

        next();
    } catch (error) {
        console.error(
            "Auth Middleware Error:",
            error.message
        );

        return res.status(401).json({
            message: "Invalid or expired token",
        });
    }
};


// ===============================
// Admin Only
// ===============================
const adminOnly = (req, res, next) => {
    if (req.user?.role !== "admin") {
        return res.status(403).json({
            message: "Admin access required",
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