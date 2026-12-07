
const MAX_PLAYERS = 10;
const WINNING_SCORE = 100;
const CHAT_DURATION = 60 * 1000;
const REACTION_DURATION = 3000;
const TURN_DURATION = 10 * 1000;

const rooms = new Map();

const POSITIVE_DICE_VALUES = [1, 2, 3, 4, 5, 6];
const NEGATIVE_DICE_VALUES = [-1, -2, -3];

const ALLOWED_EMOJIS = [
    "😂", "❤️", "🔥", "😍", "👏", "😎",
    "🎉", "😮", "😭", "💯", "🥳", "🤣",
    "💖", "🙌", "🤩", "👑",
];

function rollDiceValue() {
    const values = Math.random() < 0.7
        ? POSITIVE_DICE_VALUES
        : NEGATIVE_DICE_VALUES;

    return values[Math.floor(Math.random() * values.length)];
}

function generateRoomId() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    return Array.from({ length: 6 }, () =>
        chars[Math.floor(Math.random() * chars.length)]
    ).join("");
}

function isActive(player) {
    return player && !player.placement;
}

function findPlayer(room, userId) {
    return room.players.find(
        p => String(p.userId) === String(userId)
    );
}

function findNextActiveTurn(room, start = 0) {
    const total = room.players.length;

    if (!total) return 0;

    for (let i = 0; i < total; i++) {
        const index = (start + i + total) % total;

        if (isActive(room.players[index])) {
            return index;
        }
    }

    return 0;
}

function updateGameFinished(room) {
    const active = room.players.filter(isActive).length;

    room.gameFinished = room.gameStarted && (
        room.placements.length >= 4 || active === 0
    );
}

function clearTurnTimer(room) {
    if (room.turnTimer) {
        clearTimeout(room.turnTimer);
    }

    room.turnTimer = null;
    room.turnEndsAt = null;

    room.turnToken = (room.turnToken || 0) + 1;
}

function publicRoom(room) {
    return {
        roomId: room.roomId,
        hostId: room.hostId,
        gameStarted: room.gameStarted,
        gameFinished: room.gameFinished,
        currentTurn: room.currentTurn,
        turnEndsAt: room.turnEndsAt || null,
        winner: room.winner,
        placements: room.placements,

        players: room.players.map(p => ({
            userId: p.userId,
            username: p.username,
            profilePicture: p.profilePicture,
            score: p.score,
            placement: p.placement || null,
            isHost: String(p.userId) === String(room.hostId),
        })),

        music: room.music,
    };
}

function emitRoom(io, room) {
    io.to(room.roomId).emit("room:state", publicRoom(room));
}

function transferHost(room) {
    if (room.players.length) {
        room.hostId = room.players[0].userId;
    }
}

// START 10 SECOND TURN TIMER
function startTurnTimer(io, room) {
    clearTurnTimer(room);

    if (!room.gameStarted || room.gameFinished) return;

    const currentPlayer = room.players[room.currentTurn];

    if (!currentPlayer || !isActive(currentPlayer)) return;

    const token = room.turnToken;

    room.turnEndsAt = Date.now() + TURN_DURATION;

    // Broadcast timer deadline
    emitRoom(io, room);

    room.turnTimer = setTimeout(() => {
        if (
            rooms.get(room.roomId) !== room ||
            room.turnToken !== token ||
            !room.gameStarted ||
            room.gameFinished
        ) {
            return;
        }

        const player = room.players[room.currentTurn];

        if (
            !player ||
            !isActive(player) ||
            String(player.userId) !== String(currentPlayer.userId)
        ) {
            return;
        }

        room.turnTimer = null;
        room.turnEndsAt = null;

        // AUTOMATIC -3 PENALTY
        player.score = Math.max(0, player.score - 3);

        const result = {
            userId: player.userId,
            username: player.username,
            diceValue: -3,
            score: player.score,
            placement: null,
            autoSkipped: true,
        };

        // NEXT ACTIVE PLAYER
        room.currentTurn = findNextActiveTurn(
            room,
            room.currentTurn + 1
        );

        updateGameFinished(room);

        io.to(room.roomId).emit("game:result", result);

        if (!room.gameFinished) {
            startTurnTimer(io, room);
        } else {
            clearTurnTimer(room);
        }

        emitRoom(io, room);

    }, TURN_DURATION);
}

// REMOVE PLAYER
function removePlayerById(io, room, userId) {
    if (!room) return;

    const removedIndex = room.players.findIndex(
        p => String(p.userId) === String(userId)
    );

    if (removedIndex === -1) return;

    const oldTurn = room.currentTurn;
    const removedCurrentPlayer = removedIndex === oldTurn;

    // Invalidate the existing timer before changing turn indexes
    clearTurnTimer(room);

    room.players.splice(removedIndex, 1);

    if (String(room.hostId) === String(userId)) {
        transferHost(room);
    }

    if (!room.players.length) {
        rooms.delete(room.roomId);
        return;
    }

    let nextStart = oldTurn;

    if (removedIndex < oldTurn) {
        nextStart--;
    }

    if (removedIndex > oldTurn) {
        nextStart = oldTurn;
    }

    room.currentTurn = room.gameStarted
        ? findNextActiveTurn(room, nextStart)
        : 0;

    updateGameFinished(room);

    if (room.gameFinished) {
        clearTurnTimer(room);
    } else if (room.gameStarted && removedCurrentPlayer) {
        startTurnTimer(io, room);
    } else if (room.gameStarted) {
        // Preserve the current player's remaining turn time
        startTurnTimer(io, room);
    }

    emitRoom(io, room);
}

// GET PLAYER ROOM
function getPlayerRoom(userId, io) {
    for (const room of rooms.values()) {
        const player = findPlayer(room, userId);

        if (!player) continue;

        if (!io.sockets.sockets.has(player.socketId)) {
            removePlayerById(io, room, userId);
            continue;
        }

        return room;
    }

    return null;
}

// REMOVE CONNECTED PLAYER
function removePlayer(io, socket, room) {
    if (!room) return;

    const userId = socket.user.userId;
    const player = findPlayer(room, userId);

    if (!player || player.socketId !== socket.id) return;

    socket.leave(room.roomId);

    removePlayerById(io, room, userId);
}

function setupMusicDiceSocket(io) {
    io.use((socket, next) => {
        require("./socketAuth")(socket, next);
    });

    io.on("connection", socket => {
        console.log("Music Dice connected:", socket.user.username);

        // CREATE ROOM
        socket.on("room:create", callback => {
            try {
                if (typeof callback !== "function") return;

                if (getPlayerRoom(socket.user.userId, io)) {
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

                    players: [{
                        userId: socket.user.userId,
                        username: socket.user.username,
                        profilePicture: socket.user.profilePicture,
                        socketId: socket.id,
                        score: 0,
                        placement: null,
                    }],

                    gameStarted: false,
                    gameFinished: false,
                    currentTurn: 0,
                    winner: null,
                    placements: [],
                    music: null,

                    turnTimer: null,
                    turnEndsAt: null,
                    turnToken: 0,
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

                callback?.({
                    success: false,
                    message: "Unable to create room",
                });
            }
        });

        // JOIN ROOM
        socket.on("room:join", (data, callback) => {
            try {
                if (typeof callback !== "function") return;

                const roomId = String(data?.roomId || "")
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
                    socket.user.userId,
                    io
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
                            message: "Room is full",
                        });
                    }

                    player = {
                        userId: socket.user.userId,
                        username: socket.user.username,
                        profilePicture: socket.user.profilePicture,
                        socketId: socket.id,
                        score: 0,
                        placement: null,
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
                    socket.emit("music:state", room.music);
                }

            } catch (error) {
                console.error("Join room error:", error);

                callback?.({
                    success: false,
                    message: "Unable to join room",
                });
            }
        });

        // LEAVE ROOM
        socket.on("room:leave", callback => {
            const room = getPlayerRoom(
                socket.user.userId,
                io
            );

            if (!room) {
                return callback?.({
                    success: false,
                    message: "You are not in a room",
                });
            }

            const player = findPlayer(
                room,
                socket.user.userId
            );

            if (player?.socketId !== socket.id) {
                return callback?.({
                    success: false,
                    message: "Room connection changed. Please reconnect.",
                });
            }

            removePlayer(io, socket, room);

            callback?.({ success: true });
        });

        // START / RESTART GAME
        socket.on("game:start", callback => {
            const room = getPlayerRoom(
                socket.user.userId,
                io
            );

            if (!room) {
                return callback?.({
                    success: false,
                    message: "Room not found",
                });
            }

            if (
                String(room.hostId) !==
                String(socket.user.userId)
            ) {
                return callback?.({
                    success: false,
                    message: "Only host can start the game",
                });
            }

            if (room.players.length < 2) {
                return callback?.({
                    success: false,
                    message: "At least 2 players are required",
                });
            }

            if (room.gameStarted && !room.gameFinished) {
                return callback?.({
                    success: false,
                    message: "Game is already running",
                });
            }

            clearTurnTimer(room);

            room.players.forEach(p => {
                p.score = 0;
                p.placement = null;
            });

            room.placements = [];
            room.gameStarted = true;
            room.gameFinished = false;
            room.currentTurn = 0;
            room.winner = null;

            startTurnTimer(io, room);

            emitRoom(io, room);

            callback?.({
                success: true,
                message: "Game started successfully",
                room: publicRoom(room),
            });
        });

        // ROLL DICE
        socket.on("game:roll", callback => {
            const room = getPlayerRoom(
                socket.user.userId,
                io
            );

            if (
                !room ||
                !room.gameStarted ||
                room.gameFinished
            ) {
                return callback?.({
                    success: false,
                    message: "Game is not running",
                });
            }

            const currentPlayer =
                room.players[room.currentTurn];

            if (
                !currentPlayer ||
                !isActive(currentPlayer) ||
                String(currentPlayer.userId) !==
                String(socket.user.userId)
            ) {
                return callback?.({
                    success: false,
                    message: "It's not your turn",
                });
            }

            // Cancel current timer before processing roll
            clearTurnTimer(room);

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
                placement: null,
                autoSkipped: false,
            };

            // LOCK PLAYER POSITION
            if (currentPlayer.score >= WINNING_SCORE) {
                const position = room.placements.length + 1;

                currentPlayer.placement = position;

                const placement = {
                    userId: currentPlayer.userId,
                    username: currentPlayer.username,
                    profilePicture: currentPlayer.profilePicture,
                    score: currentPlayer.score,
                    placement: position,
                };

                room.placements.push(placement);

                result.placement = position;

                // First place remains the winner
                if (position === 1) {
                    room.winner = currentPlayer.userId;
                }
            }

            // NEXT ACTIVE PLAYER
            room.currentTurn = findNextActiveTurn(
                room,
                room.currentTurn + 1
            );

            updateGameFinished(room);

            io.to(room.roomId).emit("game:result", result);

            if (!room.gameFinished) {
                startTurnTimer(io, room);
            } else {
                clearTurnTimer(room);
            }

            emitRoom(io, room);

            callback?.({
                success: true,
                result,
                room: publicRoom(room),
            });
        });

        // MUSIC CONTROL
        socket.on("music:control", data => {
            const room = getPlayerRoom(
                socket.user.userId,
                io
            );

            if (!room) return;

            if (
                String(room.hostId) !==
                String(socket.user.userId)
            ) {
                return socket.emit("room:error", {
                    message: "Only host can control music",
                });
            }

            if (!data || typeof data !== "object") return;

            const actions = [
                "play",
                "pause",
                "seek",
                "stop",
            ];

            if (!actions.includes(data.action)) return;

            const currentTime = Number(data.currentTime);

            room.music = {
                action: data.action,
                song: data.song || room.music?.song || null,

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

        // EMOJI REACTION
        socket.on("room:reaction", data => {
            const room = getPlayerRoom(
                socket.user.userId,
                io
            );

            if (!room) return;

            const emoji = String(data?.emoji || "").trim();

            if (!ALLOWED_EMOJIS.includes(emoji)) return;

            const reactionId =
                `${socket.id}-${Date.now()}-${Math.random()}`;

            io.to(room.roomId).emit("room:reaction", {
                reactionId,
                userId: socket.user.userId,
                username: socket.user.username,
                profilePicture: socket.user.profilePicture,
                emoji,
            });

            setTimeout(() => {
                io.to(room.roomId).emit(
                    "room:reaction-expired",
                    { reactionId }
                );
            }, REACTION_DURATION);
        });

        // CHAT
        socket.on("room:chat", data => {
            const room = getPlayerRoom(
                socket.user.userId,
                io
            );

            if (!room) return;

            const message = String(
                data?.message || ""
            ).trim();

            if (!message || message.length > 200) return;

            const messageId =
                `${socket.id}-${Date.now()}-${Math.random()}`;

            io.to(room.roomId).emit("room:chat", {
                messageId,
                userId: socket.user.userId,
                username: socket.user.username,
                message,
                createdAt: Date.now(),
            });

            setTimeout(() => {
                io.to(room.roomId).emit(
                    "room:chat-expired",
                    { messageId }
                );
            }, CHAT_DURATION);
        });

        // DISCONNECT
        socket.on("disconnect", () => {
            console.log(
                "Music Dice disconnected:",
                socket.user.username
            );

            const room = getPlayerRoom(
                socket.user.userId,
                io
            );

            if (!room) return;

            const player = findPlayer(
                room,
                socket.user.userId
            );

            if (player?.socketId !== socket.id) return;

            removePlayer(io, socket, room);
        });
    });
}

module.exports = setupMusicDiceSocket;
