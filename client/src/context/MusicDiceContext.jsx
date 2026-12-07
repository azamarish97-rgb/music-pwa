
import {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback,
} from "react";

import { useAuth } from "./AuthContext";

import {
    socket,
    connectSocket,
} from "../socket/socket";

const MusicDiceContext = createContext(null);

export function MusicDiceProvider({ children }) {
    const { token, isLoggedIn } = useAuth();

    const [connected, setConnected] = useState(false);
    const [room, setRoom] = useState(null);
    const [roomError, setRoomError] = useState("");

    const [lastRoll, setLastRoll] = useState(null);
    const [reactions, setReactions] = useState([]);
    const [messages, setMessages] = useState([]);
    const [musicState, setMusicState] = useState(null);

    // ==================================
    // SOCKET CONNECTION
    // ==================================

    useEffect(() => {
        if (!isLoggedIn || !token) {
            setConnected(false);
            setRoom(null);
            return;
        }

        connectSocket(token);

        const onConnect = () => {
            console.log("🎲 Music Dice Connected:", socket.id);
            setConnected(true);
        };

        const onDisconnect = (reason) => {
            console.log("Music Dice Disconnected:", reason);
            setConnected(false);
        };

        const onConnectError = (error) => {
            console.error("Music Dice Connection Error:", error.message);
            setConnected(false);
        };

        // ROOM STATE
        const onRoomState = (data) => {
            setRoom(data);
            setRoomError("");
        };

        const onRoomError = (data) => {
            const message =
                typeof data === "string"
                    ? data
                    : data?.message || "Something went wrong";

            setRoomError(message);
        };

        // GAME RESULT
        const onGameResult = (data) => {
            setLastRoll({
                ...data,
                value: data.diceValue,
            });
        };

        // PLAYER KICKED
        const onPlayerKicked = (data) => {
            setRoom(null);
            setLastRoll(null);
            setReactions([]);
            setMessages([]);
            setMusicState(null);

            setRoomError(
                data?.message || "You have been removed from the room"
            );
        };

        // REACTIONS
        const onReaction = (data) => {
            if (!data?.reactionId || !data?.emoji) return;

            setReactions((previous) => {
                if (
                    previous.some(
                        (item) => item.reactionId === data.reactionId
                    )
                ) {
                    return previous;
                }

                return [...previous, data];
            });
        };

        const onReactionExpired = (data) => {
            setReactions((previous) =>
                previous.filter(
                    (item) => item.reactionId !== data?.reactionId
                )
            );
        };

        // CHAT
        const onChat = (data) => {
            if (!data?.messageId || !data?.message) return;

            setMessages((previous) => {
                if (
                    previous.some(
                        (item) => item.messageId === data.messageId
                    )
                ) {
                    return previous;
                }

                return [...previous, data];
            });
        };

        const onChatExpired = (data) => {
            setMessages((previous) =>
                previous.filter(
                    (item) => item.messageId !== data?.messageId
                )
            );
        };

        // MUSIC STATE
        const onMusicState = (data) => {
            setMusicState(data);

            setRoom((previous) => {
                if (!previous) return previous;

                return {
                    ...previous,
                    music: data,
                };
            });
        };

        // REGISTER EVENTS
        socket.on("connect", onConnect);
        socket.on("disconnect", onDisconnect);
        socket.on("connect_error", onConnectError);

        socket.on("room:state", onRoomState);
        socket.on("room:error", onRoomError);

        socket.on("game:result", onGameResult);
        socket.on("room:kicked", onPlayerKicked);

        socket.on("room:reaction", onReaction);
        socket.on("room:reaction-expired", onReactionExpired);

        socket.on("room:chat", onChat);
        socket.on("room:chat-expired", onChatExpired);

        socket.on("music:state", onMusicState);

        if (socket.connected) {
            setConnected(true);
        }

        // CLEANUP
        return () => {
            socket.off("connect", onConnect);
            socket.off("disconnect", onDisconnect);
            socket.off("connect_error", onConnectError);

            socket.off("room:state", onRoomState);
            socket.off("room:error", onRoomError);

            socket.off("game:result", onGameResult);
            socket.off("room:kicked", onPlayerKicked);

            socket.off("room:reaction", onReaction);
            socket.off("room:reaction-expired", onReactionExpired);

            socket.off("room:chat", onChat);
            socket.off("room:chat-expired", onChatExpired);

            socket.off("music:state", onMusicState);
        };
    }, [isLoggedIn, token]);

    // ==================================
    // SOCKET ACKNOWLEDGEMENT
    // ==================================

    const emitWithAck = useCallback(
        (eventName, data) => {
            return new Promise((resolve) => {
                if (!socket.connected) {
                    setRoomError("Server not connected. Please wait.");

                    resolve({
                        success: false,
                        message: "Server not connected",
                    });

                    return;
                }

                const callback = (response) => {
                    if (!response?.success) {
                        setRoomError(
                            response?.message || "Something went wrong"
                        );
                    } else {
                        setRoomError("");
                    }

                    resolve(response);
                };

                if (data === undefined) {
                    socket.emit(eventName, callback);
                } else {
                    socket.emit(eventName, data, callback);
                }
            });
        },
        []
    );

    // ==================================
    // CREATE ROOM
    // ==================================

    const createRoom = useCallback(async () => {
        setRoomError("");

        const response = await emitWithAck("room:create");

        if (response?.success) {
            setRoom(response.room);
            setLastRoll(null);
            setReactions([]);
            setMessages([]);
            setMusicState(null);
        }

        return response;
    }, [emitWithAck]);

    // ==================================
    // JOIN ROOM
    // ==================================

    const joinRoom = useCallback(
        async (roomId) => {
            setRoomError("");

            const response = await emitWithAck("room:join", {
                roomId: String(roomId || "").trim().toUpperCase(),
            });

            if (response?.success) {
                setRoom(response.room);
                setLastRoll(null);
                setReactions([]);
                setMessages([]);
                setMusicState(response.room?.music || null);
            }

            return response;
        },
        [emitWithAck]
    );

    // ==================================
    // LEAVE ROOM
    // ==================================

    const leaveRoom = useCallback(async () => {
        const response = await emitWithAck("room:leave");

        if (response?.success) {
            setRoom(null);
            setLastRoll(null);
            setReactions([]);
            setMessages([]);
            setMusicState(null);
        }

        return response;
    }, [emitWithAck]);

    // ==================================
    // KICK PLAYER (HOST ONLY)
    // ==================================

    const kickPlayer = useCallback(
        async (userId) => {
            if (!userId) {
                return {
                    success: false,
                    message: "Player ID is required",
                };
            }

            return await emitWithAck("room:kick", {
                userId,
            });
        },
        [emitWithAck]
    );

    // ==================================
    // SET TURN DURATION (HOST ONLY)
    // ==================================

    const setTurnDuration = useCallback(
        async (seconds) => {
            const duration = Number(seconds);

            if (
                !Number.isInteger(duration) ||
                duration < 1 ||
                duration > 3600
            ) {
                setRoomError("Timer must be between 1 and 3600 seconds");

                return {
                    success: false,
                    message: "Invalid timer duration",
                };
            }

            const response = await emitWithAck(
                "game:set-turn-duration",
                {
                    seconds: duration,
                }
            );

            if (response?.success && response.room) {
                setRoom(response.room);
            }

            return response;
        },
        [emitWithAck]
    );

    // ==================================
    // START / RESTART GAME
    // ==================================

    const startGame = useCallback(async () => {
        setRoomError("");

        const response = await emitWithAck("game:start");

        if (response?.success && response.room) {
            setRoom(response.room);
            setLastRoll(null);
            setReactions([]);
            setMessages([]);
            setMusicState(response.room?.music || null);
        }

        return response;
    }, [emitWithAck]);

    // ==================================
    // ROLL DICE
    // ==================================

    const rollDice = useCallback(async () => {
        setRoomError("");

        return await emitWithAck("game:roll");
    }, [emitWithAck]);

    // ==================================
    // SEND REACTION
    // ==================================

    const sendReaction = useCallback(
        (emoji) => {
            if (!socket.connected) {
                setRoomError("Server not connected");
                return false;
            }

            if (!room) return false;

            socket.emit("room:reaction", { emoji });

            return true;
        },
        [room]
    );

    // ==================================
    // SEND CHAT
    // ==================================

    const sendMessage = useCallback(
        (message) => {
            if (!socket.connected) {
                setRoomError("Server not connected");
                return false;
            }

            if (!room) return false;

            const cleanMessage = String(message || "").trim();

            if (!cleanMessage) return false;

            if (cleanMessage.length > 200) {
                setRoomError(
                    "Message cannot exceed 200 characters"
                );
                return false;
            }

            socket.emit("room:chat", {
                message: cleanMessage,
            });

            return true;
        },
        [room]
    );

    // ==================================
    // MUSIC CONTROL
    // ==================================

    const controlMusic = useCallback(
        (data) => {
            if (!socket.connected) {
                setRoomError("Server not connected");
                return false;
            }

            if (!room) {
                setRoomError("Join a room first");
                return false;
            }

            if (!data?.action) return false;

            socket.emit("music:control", {
                ...data,
                sentAt: Date.now(),
            });

            return true;
        },
        [room]
    );

    // ==================================
    // CONTEXT VALUE
    // ==================================

    const value = {
        connected,
        room,
        roomError,

        placements: room?.placements || [],
        gameFinished: Boolean(room?.gameFinished),

        turnEndsAt: room?.turnEndsAt || null,
        turnDurationSeconds: room?.turnDurationSeconds || 10,

        lastRoll,
        reactions,
        messages,
        musicState,

        createRoom,
        joinRoom,
        leaveRoom,

        kickPlayer,
        setTurnDuration,

        startGame,
        rollDice,

        sendReaction,
        sendMessage,

        controlMusic,
    };

    return (
        <MusicDiceContext.Provider value={value}>
            {children}
        </MusicDiceContext.Provider>
    );
}

// ==================================
// CUSTOM HOOK
// ==================================

export function useMusicDice() {
    const context = useContext(MusicDiceContext);

    if (!context) {
        throw new Error(
            "useMusicDice must be used inside MusicDiceProvider"
        );
    }

    return context;
}
