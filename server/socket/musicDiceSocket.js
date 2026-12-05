
const MAX_PLAYERS = 5;
const WINNING_SCORE = 100;

const CHAT_DURATION = 60 * 1000;
const REACTION_DURATION = 3000;

const rooms = new Map();

// Positive: 70% chance
// Negative: 30% chance

const POSITIVE_DICE_VALUES = [1, 2, 3, 4, 5, 6];
const NEGATIVE_DICE_VALUES = [-1, -2, -3];

const ALLOWED_EMOJIS = [
    "😂", "❤️", "🔥", "😍",
    "👏", "😎", "🎉", "😮",
    "😭", "💯", "🥳", "🤣",
    "💖", "🙌", "🤩", "👑",
];

// ==================================
// DICE
// ==================================

function rollDiceValue() {
    const isPositive = Math.random() < 0.7;

    const values = isPositive
        ? POSITIVE_DICE_VALUES
        : NEGATIVE_DICE_VALUES;

    return values[
        Math.floor(Math.random() * values.length)
    ];
}

// ==================================
// ROOM ID
// ==================================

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

// ==================================
// PUBLIC ROOM
// ==================================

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

// ==================================
// EMIT ROOM
// ==================================

function emitRoom(io, room) {
    io.to(room.roomId).emit(
        "room:state",
        publicRoom(room)
    );
}

// ==================================
// FIND PLAYER
// ==================================

function findPlayer(room, userId) {
    return room.players.find(
        (player) => player.userId === userId
    );
}

// ==================================
// FIND PLAYER ROOM
// ==================================

function getPlayerRoom(userId) {
    for (const room of rooms.values()) {
        if (findPlayer(room, userId)) {
            return room;
        }
    }

    return null;
}

// ==================================
// TRANSFER HOST
// ==================================

function transferHost(room) {
    if (room.players.length === 0) return;

    room.hostId = room.players[0].userId;
}

// ==================================
// REMOVE PLAYER
// ==================================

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

    if (room.currentTurn >= room.players.length) {
        room.currentTurn = 0;
    }

    if (room.gameStarted && !room.winner) {
        room.currentTurn =
            room.currentTurn % room.players.length;
    }

    emitRoom(io, room);
}

// ==================================
// SOCKET SETUP
// ==================================

function setupMusicDiceSocket(io) {

    // ==================================
    // AUTHENTICATION
    // ==================================

    io.use((socket, next) => {
        const socketAuth = require("./socketAuth");

        socketAuth(socket, next);
    });

    // ==================================
    // CONNECTION
    // ==================================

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

                const existingRoom = getPlayerRoom(
                    socket.user.userId
                );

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
                            profilePicture:
                                socket.user.profilePicture,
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
                console.error(
                    "Create room error:",
                    error
                );

                callback?.({
                    success: false,
                    message: "Unable to create room",
                });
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
                )
                    .trim()
                    .toUpperCase();

                const room = rooms.get(roomId);

                if (!room) {
                    return callback({
                        success: false,
                        message: "Room not found",
                    });
                }

                const existingRoom = getPlayerRoom(
                    socket.user.userId
                );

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

                // RECONNECTION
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
                        profilePicture:
                            socket.user.profilePicture,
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

                if (room.music) {
                    socket.emit(
                        "music:state",
                        room.music
                    );
                }

            } catch (error) {
                console.error(
                    "Join room error:",
                    error
                );

                callback?.({
                    success: false,
                    message: "Unable to join room",
                });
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
                return callback?.({
                    success: false,
                    message: "You are not in a room",
                });
            }

            removePlayer(io, socket, room);

            callback?.({
                success: true,
            });
        });

        // ==================================
        // START GAME
        // ==================================


        // ==================================
        // START / RESTART GAME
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

            // Initial game requires 2 players.
            if (room.players.length < 2) {
                return callback?.({
                    success: false,
                    message: "At least 2 players are required",
                });
            }

            // Don't restart an already running game.
            if (room.gameStarted && !room.winner) {
                return callback?.({
                    success: false,
                    message: "Game is already running",
                });
            }

            // Reset scores for everyone.
            room.players.forEach((player) => {
                player.score = 0;
            });

            // Reset game state.
            room.gameStarted = true;
            room.currentTurn = 0;
            room.winner = null;

            // Update every player.
            emitRoom(io, room);

            callback?.({
                success: true,
                message: "Game started successfully",
                room: publicRoom(room),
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

            const value = rollDiceValue();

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

            const allowedActions = [
                "play",
                "pause",
                "seek",
                "stop",
            ];

            const action = allowedActions.includes(
                data.action
            )
                ? data.action
                : null;

            if (!action) return;

            const currentTime = Number(
                data.currentTime
            );

            room.music = {
                action,

                song:
                    data.song ||
                    room.music?.song ||
                    null,

                currentTime:
                    Number.isFinite(currentTime) &&
                        currentTime >= 0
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

            const emoji = String(
                data?.emoji || ""
            ).trim();

            if (!ALLOWED_EMOJIS.includes(emoji)) {
                return;
            }

            const reactionId =
                `${socket.id}-${Date.now()}-${Math.random()}`;

            const reactionData = {
                reactionId,

                userId: socket.user.userId,

                username: socket.user.username,

                profilePicture:
                    socket.user.profilePicture,

                emoji,
            };

            io.to(room.roomId).emit(
                "room:reaction",
                reactionData
            );

            setTimeout(() => {
                io.to(room.roomId).emit(
                    "room:reaction-expired",
                    { reactionId }
                );
            }, REACTION_DURATION);
        });

        // ==================================
        // CHAT - AUTO DELETE AFTER 1 MINUTE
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
                `${socket.id}-${Date.now()}-${Math.random()}`;

            const chatData = {
                messageId,

                userId: socket.user.userId,

                username: socket.user.username,

                message,

                createdAt: Date.now(),
            };

            // Send to everyone in the room
            io.to(room.roomId).emit(
                "room:chat",
                chatData
            );

            // Remove from everyone's screen after 60 seconds
            setTimeout(() => {
                io.to(room.roomId).emit(
                    "room:chat-expired",
                    { messageId }
                );
            }, CHAT_DURATION);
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

            // Protect newer connection
            if (player?.socketId !== socket.id) {
                return;
            }

            removePlayer(io, socket, room);
        });
    });
}

module.exports = setupMusicDiceSocket;
