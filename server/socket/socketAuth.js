
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const socketAuth = async (socket, next) => {
    try {
        const token =
            socket.handshake.auth?.token;

        if (!token) {
            return next(
                new Error("Login required")
            );
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await User.findById(
            decoded.userId
        ).select(
            "_id username email role isActive profilePicture"
        );

        if (!user) {
            return next(
                new Error("User account not found")
            );
        }

        if (user.isActive === false) {
            return next(
                new Error("Account deactivated")
            );
        }

        socket.user = {
            userId: user._id.toString(),
            username: user.username,
            email: user.email,
            role: user.role,
            profilePicture: user.profilePicture || "",
        };

        next();

    } catch (error) {
        console.error(
            "Socket authentication error:",
            error.message
        );

        next(
            new Error("Invalid or expired token")
        );
    }
};

module.exports = socketAuth;
