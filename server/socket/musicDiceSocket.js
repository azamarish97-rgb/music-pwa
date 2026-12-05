
const MAX_PLAYERS = 5;
const WINNING_SCORE = 20;

const rooms = new Map();

const DICE_VALUES = [1, 2, 3, -1, -2, -3];

function generateRoomId() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    let id = "";

    for (let i = 0; i < 6; i++) {
        id += chars[
            Math.floor(Math.random() * chars.length)
        ];
    }

    return id;
}

function publicRoom(room) {
    return {
        roomId: room.roomId,
        hostId: room.hostId,
        gameStarted: room.gameStarted,
        currentTurn: room.currentTurn,
        winner: room.winner,

        players: room.players.map((player) => ({
            userId: player.userId,
            username: player.username,
            profilePicture: player.profilePicture,
            score: player.score,
            isHost: player.userId === room.hostId,
        })),

        music: room.music,
    };
}

function emitRoom(io, room) {
    io.to(room.roomId).emit(
        "room:state",
        publicRoom(room)
    );
}

function findPlayer(room, userId) {
    return room.players.find(
        (player) => player.userId === userId
    );
}

function transferHost(room) {
    if (room.players.length === 0) {
        return;
    }

    room.hostId = room.players[0].userId;
}

function removePlayer(io, socket, room) {
    if (!room) return;

    const userId = socket.user.userId;

    const player = findPlayer(room, userId);

    if (!player || player.socketId !== socket.id) {
        return;
    }

    room.players = room.players.filter(
        (item) => item.userId !== userId
    );

    socket.leave(room.roomId);

    if (room.hostId === userId) {
        transferHost(room);
    }

    if (room.players.length === 0) {
        rooms.delete(room.roomId);
        return;
    }

    // Adjust turn if a player leaves.
    if (
        room.currentTurn >= room.players.length
    ) {
        room.currentTurn = 0;
    }

    emitRoom(io, room);
}

function getPlayerRoom(userId) {
    for (const room of rooms.values()) {
        if (findPlayer(room, userId)) {
            return room;
        }
    }

    return null;
}

function setupMusicDiceSocket(io) {

    io.use((socket, next) => {
        const socketAuth = require("./socketAuth");
        socketAuth(socket, next);
    });

    io.on("connection", (socket) => {

        console.log(
            "Music Dice connected:",
            socket.user.username
        );

        // ==================================
        // CREATE ROOM
        // ==================================

        socket.on("room:create", (callback) => {
            try {
                if (typeof callback !== "function") return;

                const existingRoom =
                    getPlayerRoom(socket.user.userId);

                if (existingRoom) {
                    return callback({
                        success: false,
                        message: "You are already in a room",
                    });
                }

                let roomId;

                do {
                    roomId = generateRoomId();
                } while (rooms.has(roomId));

                const room = {
                    roomId,
                    hostId: socket.user.userId,
                    players: [
                        {
                            userId: socket.user.userId,
                            username: socket.user.username,
                            profilePicture: socket.user.profilePicture,
                            socketId: socket.id,
                            score: 0,
                        },
                    ],
                    gameStarted: false,
                    currentTurn: 0,
                    winner: null,
                    music: null,
                };

                rooms.set(roomId, room);

                socket.join(roomId);

                callback({
                    success: true,
                    room: publicRoom(room),
                });

                emitRoom(io, room);

            } catch (error) {
                console.error("Create room error:", error);

                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: "Unable to create room",
                    });
                }
            }
        });

        // ==================================
        // JOIN ROOM
        // ==================================

        socket.on("room:join", (data, callback) => {
            try {
                if (typeof callback !== "function") return;

                const roomId = String(
                    data?.roomId || ""
                ).trim().toUpperCase();

                const room = rooms.get(roomId);

                if (!room) {
                    return callback({
                        success: false,
                        message: "Room not found",
                    });
                }

                const existingRoom =
                    getPlayerRoom(socket.user.userId);

                if (
                    existingRoom &&
                    existingRoom.roomId !== roomId
                ) {
                    return callback({
                        success: false,
                        message: "Leave your current room first",
                    });
                }

                let player = findPlayer(
                    room,
                    socket.user.userId
                );

                // Reconnection / same user opening another tab.
                if (player) {
                    player.socketId = socket.id;
                } else {
                    if (room.gameStarted) {
                        return callback({
                            success: false,
                            message: "Game has already started",
                        });
                    }

                    if (room.players.length >= MAX_PLAYERS) {
                        return callback({
                            success: false,
                            message: "Room is full (maximum 5 players)",
                        });
                    }

                    player = {
                        userId: socket.user.userId,
                        username: socket.user.username,
                        profilePicture: socket.user.profilePicture,
                        socketId: socket.id,
                        score: 0,
                    };

                    room.players.push(player);
                }

                socket.join(roomId);

                callback({
                    success: true,
                    room: publicRoom(room),
                });

                emitRoom(io, room);

                // Send current music to the newly joined player.
                if (room.music) {
                    socket.emit(
                        "music:state",
                        room.music
                    );
                }

            } catch (error) {
                console.error("Join room error:", error);

                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: "Unable to join room",
                    });
                }
            }
        });

        // ==================================
        // LEAVE ROOM
        // ==================================

        socket.on("room:leave", (callback) => {
            const room = getPlayerRoom(
                socket.user.userId
            );

            if (!room) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: "You are not in a room",
                    });
                }

                return;
            }

            removePlayer(io, socket, room);

            if (typeof callback === "function") {
                callback({ success: true });
            }
        });

        // ==================================
        // START GAME
        // ==================================

        socket.on("game:start", (callback) => {
            const room = getPlayerRoom(
                socket.user.userId
            );

            if (!room) {
                return callback?.({
                    success: false,
                    message: "Room not found",
                });
            }

            if (room.hostId !== socket.user.userId) {
                return callback?.({
                    success: false,
                    message: "Only host can start the game",
                });
            }

            if (room.gameStarted) {
                return callback?.({
                    success: false,
                    message: "Game already started",
                });
            }

            if (room.players.length < 2) {
                return callback?.({
                    success: false,
                    message: "At least 2 players are required",
                });
            }

            room.gameStarted = true;
            room.currentTurn = 0;
            room.winner = null;

            room.players.forEach((player) => {
                player.score = 0;
            });

            emitRoom(io, room);

            callback?.({
                success: true,
                message: "Game started",
            });
        });

        // ==================================
        // ROLL DICE
        // ==================================

        socket.on("game:roll", (callback) => {
            const room = getPlayerRoom(
                socket.user.userId
            );

            if (!room || !room.gameStarted) {
                return callback?.({
                    success: false,
                    message: "Game is not running",
                });
            }

            if (room.winner) {
                return callback?.({
                    success: false,
                    message: "Game is already over",
                });
            }

            const currentPlayer =
                room.players[room.currentTurn];

            if (
                !currentPlayer ||
                currentPlayer.userId !== socket.user.userId
            ) {
                return callback?.({
                    success: false,
                    message: "It's not your turn",
                });
            }

            const value =
                DICE_VALUES[
                Math.floor(
                    Math.random() * DICE_VALUES.length
                )
                ];

            currentPlayer.score = Math.max(
                0,
                currentPlayer.score + value
            );

            const result = {
                userId: currentPlayer.userId,
                username: currentPlayer.username,
                diceValue: value,
                score: currentPlayer.score,
            };

            if (currentPlayer.score >= WINNING_SCORE) {
                room.winner = currentPlayer.userId;
            } else {
                room.currentTurn =
                    (room.currentTurn + 1) %
                    room.players.length;
            }

            io.to(room.roomId).emit(
                "game:result",
                result
            );

            emitRoom(io, room);

            callback?.({
                success: true,
                result,
                room: publicRoom(room),
            });
        });

        // ==================================
        // HOST MUSIC SYNC
        // ==================================

        socket.on("music:control", (data) => {
            const room = getPlayerRoom(
                socket.user.userId
            );

            if (!room) return;

            if (room.hostId !== socket.user.userId) {
                return socket.emit("room:error", {
                    message: "Only host can control music",
                });
            }

            if (!data || typeof data !== "object") return;

            const action = [
                "play",
                "pause",
                "seek",
                "stop",
            ].includes(data.action)
                ? data.action
                : null;

            if (!action) return;

            const currentTime = Number(data.currentTime);

            room.music = {
                action,
                song: data.song || room.music?.song || null,
                currentTime:
                    Number.isFinite(currentTime) && currentTime >= 0
                        ? currentTime
                        : 0,
                sentAt: Date.now(),
            };

            socket.to(room.roomId).emit(
                "music:state",
                room.music
            );
        });

        // ==================================
        // EMOJI REACTION
        // ==================================

        socket.on("room:reaction", (data) => {
            const room = getPlayerRoom(
                socket.user.userId
            );

            if (!room) return;

            const allowedEmojis = [
                "😂", "❤️", "🔥", "😍",
                "👏", "😎", "🎉", "😮",
                "😭", "💯",
            ];

            if (!allowedEmojis.includes(data?.emoji)) {
                return;
            }

            const reactionId =
                `${socket.id}-${Date.now()}`;

            io.to(room.roomId).emit(
                "room:reaction",
                {
                    reactionId,
                    userId: socket.user.userId,
                    username: socket.user.username,
                    profilePicture: socket.user.profilePicture,
                    emoji: data.emoji,
                }
            );

            setTimeout(() => {
                io.to(room.roomId).emit(
                    "room:reaction-expired",
                    { reactionId }
                );
            }, 3000);
        });

        // ==================================
        // TEMPORARY ROOM CHAT
        // ==================================

        socket.on("room:chat", (data) => {
            const room = getPlayerRoom(
                socket.user.userId
            );

            if (!room) return;

            const message = String(
                data?.message || ""
            ).trim();

            if (!message || message.length > 200) {
                return;
            }

            const messageId =
                `${socket.id}-${Date.now()}`;

            io.to(room.roomId).emit(
                "room:chat",
                {
                    messageId,
                    userId: socket.user.userId,
                    username: socket.user.username,
                    message,
                }
            );

            setTimeout(() => {
                io.to(room.roomId).emit(
                    "room:chat-expired",
                    { messageId }
                );
            }, 3000);
        });

        // ==================================
        // DISCONNECT
        // ==================================

        socket.on("disconnect", () => {
            console.log(
                "Music Dice disconnected:",
                socket.user.username
            );

            const room = getPlayerRoom(
                socket.user.userId
            );

            if (!room) return;

            const player = findPlayer(
                room,
                socket.user.userId
            );

            // Don't remove a newer connection if an old tab disconnects.
            if (player?.socketId !== socket.id) {
                return;
            }

            removePlayer(io, socket, room);
        });
    });
}

module.exports = setupMusicDiceSocket;
