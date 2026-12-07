
import { useEffect, useRef, useState } from "react";

import { useAuth } from "../context/AuthContext";
import { useMusicDice } from "../context/MusicDiceContext";
import API_URL from "../api/api";

const EMOJIS = ["😂", "❤️", "🔥", "😍", "👏", "😎", "🎉", "😮"];
const WINNING_SCORE = 100;
const MAX_PLAYERS = 10;

function MusicDiceParty() {
    const { user } = useAuth();

    const {
        connected,
        room,
        roomError,
        lastRoll,
        reactions,
        messages,
        musicState,
        controlMusic: sendMusicControl,
        createRoom,
        joinRoom,
        leaveRoom,
        startGame,
        rollDice,
        sendReaction,
        sendMessage,
        kickPlayer,
        setTurnDuration,
    } = useMusicDice();

    const [roomId, setRoomId] = useState("");
    const [chatText, setChatText] = useState("");
    const [loading, setLoading] = useState(false);
    const [actionMessage, setActionMessage] = useState("");

    const [songs, setSongs] = useState([]);
    const [songsLoading, setSongsLoading] = useState(false);
    const [songsError, setSongsError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedSong, setSelectedSong] = useState(null);
    const [isPartyPlaying, setIsPartyPlaying] = useState(false);
    const [partyProgress, setPartyProgress] = useState(0);
    const [partyDuration, setPartyDuration] = useState(0);
    const [audioBlocked, setAudioBlocked] = useState(false);

    const [rollNotification, setRollNotification] = useState(null);
    const [turnSecondsLeft, setTurnSecondsLeft] = useState(10);

    const [customTimer, setCustomTimer] = useState("");
    const [timerLoading, setTimerLoading] = useState(false);
    const [kickingPlayerId, setKickingPlayerId] = useState(null);

    const [announcementQueue, setAnnouncementQueue] = useState([]);
    const [currentAnnouncement, setCurrentAnnouncement] = useState(null);

    const [keyboardOffset, setKeyboardOffset] = useState(0);
    const [chatInputFocused, setChatInputFocused] = useState(false);

    const chatMessagesRef = useRef(null);

    const announcedPlacementsRef = useRef(new Set());

    const partyAudioRef = useRef(null);
    const appliedMusicRef = useRef(null);
    const chatEndRef = useRef(null);

    const myId = user?.id || user?._id;

    const isHost =
        String(room?.hostId) === String(myId);

    const currentPlayer =
        room?.players?.[room.currentTurn];

    const isMyTurn =
        room?.gameStarted &&
        String(currentPlayer?.userId) === String(myId) &&
        !room?.gameFinished &&
        !currentPlayer?.placement;

    const placements = room?.placements || [];

    const winner =
        placements.find((player) => player.placement === 1) ||
        room?.players?.find(
            (player) =>
                String(player.userId) === String(room?.winner)
        );

    const gameFinished = Boolean(room?.gameFinished);



    // MOBILE KEYBOARD POSITION FIX
    useEffect(() => {
        const viewport = window.visualViewport;

        if (!viewport) return;

        const updateKeyboardPosition = () => {
            if (!chatInputFocused) {
                setKeyboardOffset(0);
                return;
            }

            const keyboardHeight = Math.max(
                0,
                window.innerHeight -
                viewport.height -
                viewport.offsetTop
            );

            setKeyboardOffset(keyboardHeight);
        };

        updateKeyboardPosition();

        viewport.addEventListener("resize", updateKeyboardPosition);
        viewport.addEventListener("scroll", updateKeyboardPosition);

        window.addEventListener("resize", updateKeyboardPosition);

        return () => {
            viewport.removeEventListener("resize", updateKeyboardPosition);
            viewport.removeEventListener("scroll", updateKeyboardPosition);

            window.removeEventListener("resize", updateKeyboardPosition);
        };
    }, [chatInputFocused]);


    // RESET ANNOUNCEMENTS WHEN ROOM CHANGES
    useEffect(() => {
        announcedPlacementsRef.current = new Set();
        setAnnouncementQueue([]);
        setCurrentAnnouncement(null);
    }, [room?.roomId]);

    // DETECT NEW PLACEMENTS
    useEffect(() => {
        if (!room?.placements?.length) return;

        const newAnnouncements = room.placements
            .filter((player) => {
                const key = `${player.userId}-${player.placement}`;

                if (
                    player.placement > 3 ||
                    announcedPlacementsRef.current.has(key)
                ) {
                    return false;
                }

                announcedPlacementsRef.current.add(key);
                return true;
            })
            .sort((a, b) => a.placement - b.placement);

        if (newAnnouncements.length > 0) {
            setAnnouncementQueue((prev) => [
                ...prev,
                ...newAnnouncements,
            ]);
        }
    }, [room?.placements]);

    // SHOW EACH WINNER FOR 5 SECONDS
    useEffect(() => {
        if (currentAnnouncement) {
            const timer = setTimeout(() => {
                setCurrentAnnouncement(null);
            }, 5000);

            return () => clearTimeout(timer);
        }

        if (announcementQueue.length > 0) {
            setCurrentAnnouncement(announcementQueue[0]);
            setAnnouncementQueue((prev) => prev.slice(1));
        }
    }, [currentAnnouncement, announcementQueue]);

    // LOAD SONGS
    useEffect(() => {
        let cancelled = false;

        const loadSongs = async () => {
            setSongsLoading(true);
            setSongsError("");

            try {
                const response = await fetch(`${API_URL}/api/songs`);

                if (!response.ok) {
                    throw new Error("Unable to load songs");
                }

                const data = await response.json();

                const list = Array.isArray(data)
                    ? data
                    : Array.isArray(data.songs)
                        ? data.songs
                        : [];

                if (!cancelled) {
                    setSongs(list);
                }
            } catch (error) {
                if (!cancelled) {
                    setSongsError(error.message || "Failed to load songs");
                }
            } finally {
                if (!cancelled) {
                    setSongsLoading(false);
                }
            }
        };

        loadSongs();

        return () => {
            cancelled = true;
        };
    }, []);

    // AUDIO CLEANUP
    useEffect(() => {
        return () => {
            const audio = partyAudioRef.current;

            if (audio) {
                audio.pause();
                audio.removeAttribute("src");
                audio.load();
            }
        };
    }, []);

    // RESET WHEN LEAVING ROOM
    useEffect(() => {
        if (!room) {
            const audio = partyAudioRef.current;

            if (audio) {
                audio.pause();
                audio.currentTime = 0;
            }

            setIsPartyPlaying(false);
            setPartyProgress(0);
            setSelectedSong(null);
            setChatText("");
            appliedMusicRef.current = null;
        }
    }, [room]);

    // TURN COUNTDOWN
    useEffect(() => {
        if (
            !room?.gameStarted ||
            room?.gameFinished ||
            !room?.turnEndsAt
        ) {
            setTurnSecondsLeft(room?.turnDurationSeconds || 10);
            return;
        }

        const updateTimer = () => {
            const remaining = Math.max(
                0,
                Math.ceil((room.turnEndsAt - Date.now()) / 1000)
            );

            setTurnSecondsLeft(remaining);
        };

        updateTimer();

        const interval = setInterval(updateTimer, 250);

        return () => clearInterval(interval);
    }, [
        room?.turnEndsAt,
        room?.currentTurn,
        room?.gameStarted,
        room?.gameFinished,
        room?.turnDurationSeconds,
    ]);

    // DICE RESULT NOTIFICATION
    useEffect(() => {
        if (!lastRoll) return;

        setRollNotification(lastRoll);

        const timeout = setTimeout(() => {
            setRollNotification(null);
        }, 2000);

        return () => clearTimeout(timeout);
    }, [lastRoll]);

    // AUTO SCROLL ONLY CHAT MESSAGES
    useEffect(() => {
        const chatBox = chatMessagesRef.current;

        if (!chatBox) return;

        chatBox.scrollTo({
            top: chatBox.scrollHeight,
            behavior: "smooth",
        });
    }, [messages]);

    const getAudioUrl = (song) =>
        song?.audioUrl ||
        song?.audio ||
        song?.audioFile ||
        song?.url ||
        "";

    const getSongId = (song) =>
        String(song?._id || song?.id || "");

    const getSongName = (song) =>
        song?.title || song?.name || "Untitled Song";

    const getArtist = (song) =>
        song?.artist ||
        song?.uploadedBy?.username ||
        "Unknown Artist";

    const filteredSongs = songs.filter((song) => {
        const search = searchTerm.toLowerCase();

        return (
            getSongName(song).toLowerCase().includes(search) ||
            getArtist(song).toLowerCase().includes(search)
        );
    });

    const formatTime = (time) => {
        if (!Number.isFinite(time)) return "0:00";

        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);

        return `${minutes}:${String(seconds).padStart(2, "0")}`;
    };

    // HOST PLAY SONG
    const playPartySong = async (song, startTime = 0) => {
        const audio = partyAudioRef.current;
        const audioUrl = getAudioUrl(song);

        if (!audio || !audioUrl) {
            setActionMessage("This song has no playable audio URL.");
            return;
        }

        try {
            const songId = getSongId(song);

            if (audio.dataset.songId !== songId) {
                audio.pause();
                audio.src = audioUrl;
                audio.dataset.songId = songId;
                audio.load();

                await new Promise((resolve, reject) => {
                    const onReady = () => {
                        cleanup();
                        resolve();
                    };

                    const onError = () => {
                        cleanup();
                        reject(new Error("Unable to load this song"));
                    };

                    const cleanup = () => {
                        audio.removeEventListener("canplay", onReady);
                        audio.removeEventListener("error", onError);
                    };

                    audio.addEventListener("canplay", onReady, {
                        once: true,
                    });

                    audio.addEventListener("error", onError, {
                        once: true,
                    });
                });
            }

            audio.currentTime = Math.max(0, startTime);

            await audio.play();

            setSelectedSong(song);
            setIsPartyPlaying(true);
            setAudioBlocked(false);
            setActionMessage("");
        } catch (error) {
            console.error("Party audio error:", error);

            setAudioBlocked(true);
            setIsPartyPlaying(false);

            setActionMessage(
                error.message || "Browser could not play this song."
            );
        }
    };

    const handlePartyPlay = async () => {
        if (!isHost || !selectedSong) return;

        const audio = partyAudioRef.current;
        const currentTime = audio?.currentTime || 0;

        await playPartySong(selectedSong, currentTime);

        if (audio && !audio.paused) {
            sendMusicControl({
                action: "play",
                song: selectedSong,
                currentTime: audio.currentTime,
            });
        }
    };

    const handlePartyPause = () => {
        if (!isHost) return;

        const audio = partyAudioRef.current;
        if (!audio) return;

        audio.pause();
        setIsPartyPlaying(false);

        sendMusicControl({
            action: "pause",
            song: selectedSong,
            currentTime: audio.currentTime,
        });
    };

    const handlePartyStop = () => {
        if (!isHost) return;

        const audio = partyAudioRef.current;
        if (!audio) return;

        audio.pause();
        audio.currentTime = 0;

        setIsPartyPlaying(false);
        setPartyProgress(0);

        sendMusicControl({
            action: "stop",
            song: selectedSong,
            currentTime: 0,
        });
    };

    const handlePartyNext = async () => {
        if (!isHost || !songs.length) return;

        const currentIndex = songs.findIndex(
            (song) => getSongId(song) === getSongId(selectedSong)
        );

        const nextIndex =
            currentIndex < 0
                ? 0
                : (currentIndex + 1) % songs.length;

        const nextSong = songs[nextIndex];

        setSelectedSong(nextSong);

        await playPartySong(nextSong, 0);

        const audio = partyAudioRef.current;

        if (audio && !audio.paused) {
            sendMusicControl({
                action: "play",
                song: nextSong,
                currentTime: 0,
            });
        }
    };

    const handlePartySeek = (value) => {
        if (!isHost) return;

        const audio = partyAudioRef.current;
        if (!audio) return;

        const newTime = Number(value);

        audio.currentTime = newTime;
        setPartyProgress(newTime);

        sendMusicControl({
            action: audio.paused ? "pause" : "play",
            song: selectedSong,
            currentTime: newTime,
        });
    };

    // GUEST MUSIC SYNC
    useEffect(() => {
        if (!room || isHost || !musicState) return;

        const audio = partyAudioRef.current;
        if (!audio) return;

        const stateKey = [
            musicState.action,
            getSongId(musicState.song),
            musicState.currentTime,
            musicState.sentAt,
        ].join("-");

        if (appliedMusicRef.current === stateKey) return;

        appliedMusicRef.current = stateKey;

        const syncRemoteMusic = async () => {
            const song = musicState.song;
            const audioUrl = getAudioUrl(song);

            if (!song || !audioUrl) return;

            setSelectedSong(song);

            try {
                if (audio.dataset.songId !== getSongId(song)) {
                    audio.pause();
                    audio.src = audioUrl;
                    audio.dataset.songId = getSongId(song);
                    audio.load();

                    await new Promise((resolve, reject) => {
                        const onReady = () => {
                            cleanup();
                            resolve();
                        };

                        const onError = () => {
                            cleanup();
                            reject(new Error("Unable to load party song"));
                        };

                        const cleanup = () => {
                            audio.removeEventListener("canplay", onReady);
                            audio.removeEventListener("error", onError);
                        };

                        audio.addEventListener("canplay", onReady, {
                            once: true,
                        });

                        audio.addEventListener("error", onError, {
                            once: true,
                        });
                    });
                }

                const action = musicState.action;

                let targetTime =
                    Number(musicState.currentTime) || 0;

                if (action === "play" && musicState.sentAt) {
                    const elapsed = Math.max(
                        0,
                        (Date.now() - musicState.sentAt) / 1000
                    );

                    targetTime += elapsed;
                }

                if (Number.isFinite(audio.duration)) {
                    targetTime = Math.min(targetTime, audio.duration);
                }

                audio.currentTime = targetTime;

                if (action === "play") {
                    try {
                        await audio.play();

                        setIsPartyPlaying(true);
                        setAudioBlocked(false);
                    } catch {
                        setAudioBlocked(true);
                        setIsPartyPlaying(false);
                    }
                } else if (action === "pause" || action === "stop") {
                    audio.pause();

                    if (action === "stop") {
                        audio.currentTime = 0;
                    }

                    setIsPartyPlaying(false);
                    setAudioBlocked(false);
                }
            } catch (error) {
                console.error("Party sync error:", error);
            }
        };

        syncRemoteMusic();
    }, [musicState, isHost, room?.roomId]);

    // ROOM ACTIONS
    const handleCreateRoom = async () => {
        setLoading(true);
        setActionMessage("");

        const result = await createRoom();

        if (!result?.success) {
            setActionMessage(result?.message || "Room creation failed");
        }

        setLoading(false);
    };

    const handleJoinRoom = async () => {
        if (!roomId.trim()) {
            setActionMessage("Please enter Room ID");
            return;
        }

        setLoading(true);
        setActionMessage("");

        const result = await joinRoom(roomId);

        if (!result?.success) {
            setActionMessage(result?.message || "Unable to join room");
        }

        setLoading(false);
    };

    const handleLeaveRoom = async () => {
        setLoading(true);

        const result = await leaveRoom();

        if (!result?.success) {
            setActionMessage(result?.message || "Unable to leave room");
        }

        setLoading(false);
    };

    const handleStartGame = async () => {
        setActionMessage("");

        const result = await startGame();

        if (!result?.success) {
            setActionMessage(result?.message || "Unable to start game");
        }
    };

    const handleRoll = async () => {
        setActionMessage("");

        const result = await rollDice();

        if (!result?.success) {
            setActionMessage(result?.message || "Dice roll failed");
        }
    };

    // SET TIMER
    const handleSetTimer = async (seconds) => {
        if (!isHost || timerLoading) return;

        setTimerLoading(true);
        setActionMessage("");

        try {
            const result = await setTurnDuration(Number(seconds));

            if (!result?.success) {
                setActionMessage(
                    result?.message || "Unable to change timer"
                );
            } else {
                setActionMessage(
                    `Turn timer set to ${seconds} seconds`
                );
                setCustomTimer("");
            }
        } finally {
            setTimerLoading(false);
        }
    };

    const handleCustomTimer = async () => {
        const seconds = Number(customTimer);

        if (
            !Number.isInteger(seconds) ||
            seconds < 1 ||
            seconds > 3600
        ) {
            setActionMessage(
                "Timer must be between 1 and 3600 seconds"
            );
            return;
        }

        await handleSetTimer(seconds);
    };

    // KICK PLAYER
    const handleKickPlayer = async (player) => {
        if (!isHost || !player?.userId || kickingPlayerId) return;

        const confirmed = window.confirm(
            `Are you sure you want to remove ${player.username} from the room?`
        );

        if (!confirmed) return;

        setKickingPlayerId(String(player.userId));
        setActionMessage("");

        try {
            const result = await kickPlayer(player.userId);

            setActionMessage(
                result?.success
                    ? `${player.username} removed from room`
                    : result?.message || "Unable to kick player"
            );
        } finally {
            setKickingPlayerId(null);
        }
    };

    const handleSendMessage = (event) => {
        event.preventDefault();

        const message = chatText.trim();

        if (!message) return;

        const result = sendMessage(message);

        if (result !== false) {
            setChatText("");
        }
    };

    // CHAT
    const renderChat = (mobile = false) => (
        <div className="flex flex-col overflow-hidden rounded-3xl border border-purple-400/20 bg-[#130d22] shadow-2xl shadow-purple-950/30">

            <div
                ref={chatMessagesRef}
                className={`flex flex-col gap-3 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4 ${mobile ? "h-32" : "h-80"
                    }`}
            >
                {messages.length === 0 && (
                    <div className="flex flex-1 flex-col items-center justify-center py-5 text-center">
                        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/10 text-3xl">
                            👋
                        </div>

                        <p className="text-sm font-bold text-gray-300">
                            It's quiet in here!
                        </p>

                        <p className="mt-1 text-[10px] text-gray-500">
                            Send the first message and start the fun.
                        </p>
                    </div>
                )}

                {messages.map((item) => {
                    const mine =
                        String(item.userId) === String(myId);

                    return (
                        <div
                            key={item.messageId}
                            className={`flex w-full ${mine ? "justify-end" : "justify-start"
                                }`}
                        >
                            <div
                                className={`max-w-[88%] rounded-2xl px-3 py-2.5 shadow-lg ${mine
                                        ? "rounded-br-sm border border-purple-400/20 bg-gradient-to-br from-purple-600 to-purple-700"
                                        : "rounded-bl-sm border border-white/10 bg-[#241b35]"
                                    }`}
                            >
                                {!mine && (
                                    <p className="mb-1 text-[10px] font-extrabold text-pink-300">
                                        {item.username}
                                    </p>
                                )}

                                <p className="break-words text-xs leading-relaxed text-white sm:text-sm">
                                    {item.message}
                                </p>

                                {mine && (
                                    <p className="mt-1 text-right text-[9px] text-purple-200/70">
                                        You
                                    </p>
                                )}
                            </div>
                        </div>
                    );
                })}

             
            </div>

            <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-2 border-t border-white/10 bg-black/20 p-3"
            >
                <input
                    value={chatText}
                    onChange={(event) => setChatText(event.target.value)}
                    onFocus={() => setChatInputFocused(true)}
                    onBlur={() => setChatInputFocused(false)}
                    maxLength={200}
                    placeholder="Type something fun..."
                    className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-[#211830] px-4 py-3 text-base text-white outline-none transition placeholder:text-gray-500 focus:border-purple-400/60 focus:ring-2 focus:ring-purple-500/10"
                />
                <button
                    type="button"
                    onClick={handleRoll}
                    disabled={!isMyTurn || !connected}
                    className="shrink-0 whitespace-nowrap rounded-xl bg-gradient-to-r from-yellow-400 to-orange-500 px-3 py-2 text-xs font-black text-black shadow-md transition active:scale-95 disabled:opacity-30 sm:px-4 sm:py-2.5 sm:text-sm"
                >
                    🎲 ROLL
                </button>

                <button
                    type="submit"
                    disabled={!chatText.trim() || !connected}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-pink-600 text-xl shadow-lg shadow-purple-500/20 transition hover:scale-105 active:scale-90 disabled:opacity-30"
                >
                    ➤
                </button>
            </form>
        </div>
    );

    // REACTIONS
    const renderReactions = () => (
        <div className="overflow-hidden rounded-3xl border border-purple-400/20 bg-[#130d22] shadow-xl">

            <div className="border-b border-white/10 bg-gradient-to-r from-pink-500/15 to-purple-500/10 p-5">
                <h3 className="text-lg font-black">
                    ⚡ Live Reactions
                </h3>

                <p className="mt-1 text-xs text-gray-400">
                    React to every dice roll!
                </p>
            </div>

            <div className="grid grid-cols-4 gap-2 p-4">
                {EMOJIS.map((emoji) => (
                    <button
                        key={emoji}
                        type="button"
                        onClick={() => sendReaction(emoji)}
                        disabled={!connected}
                        className="rounded-2xl border border-white/5 bg-white/5 py-4 text-2xl transition hover:-translate-y-1 hover:border-pink-400/30 hover:bg-pink-500/15 active:scale-90 disabled:opacity-30"
                    >
                        {emoji}
                    </button>
                ))}
            </div>

            <div className="border-t border-white/5 p-4">
                <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold text-gray-300">
                        Recent reactions
                    </p>

                    <span className="text-[10px] text-gray-500">
                        {reactions.length} active
                    </span>
                </div>

                <div className="space-y-2">
                    {reactions.length === 0 && (
                        <p className="py-5 text-center text-xs text-gray-500">
                            Waiting for reactions...
                        </p>
                    )}

                    {reactions.map((reaction) => (
                        <div
                            key={reaction.reactionId}
                            className="flex items-center justify-between rounded-2xl border border-purple-400/10 bg-purple-500/10 px-3 py-2"
                        >
                            <span className="truncate text-xs font-semibold text-gray-300">
                                {reaction.username}
                            </span>

                            <span className="text-2xl">
                                {reaction.emoji}
                            </span>
                        </div>
                    ))}
                </div>

                <p className="mt-3 text-center text-[10px] text-gray-500">
                    Reactions disappear after 3 seconds.
                </p>
            </div>
        </div>
    );

    return (
        <div
            className={`min-h-screen overflow-x-hidden bg-gradient-to-br from-[#10051f] via-[#160d2e] to-black px-3 py-5 pb-8 text-white sm:px-5 sm:py-8 ${room ? "pb-8" : ""
                }`}
        >

            {/* DICE RESULT NOTIFICATION */}
            {rollNotification && room?.gameStarted && (
                <div className="pointer-events-none fixed left-1/2 top-2 z-[100] w-max max-w-[90%] -translate-x-1/2">
                    <div
                        className={`flex animate-[fadeIn_0.2s_ease-out] items-center gap-2 rounded-lg border px-3 py-2 shadow-lg backdrop-blur-xl ${rollNotification.autoSkipped
                                ? "border-red-400/40 bg-[#250b18]/95"
                                : "border-yellow-300/40 bg-[#160d2e]/95"
                            }`}
                    >
                        <span className="text-lg">
                            {rollNotification.autoSkipped ? "⏰" : "🎲"}
                        </span>

                        <p className="max-w-[110px] truncate text-xs font-bold text-white">
                            {rollNotification.username || "Player"}
                        </p>

                        <span
                            className={`text-xs font-bold ${rollNotification.autoSkipped
                                    ? "text-red-300"
                                    : "text-yellow-200"
                                }`}
                        >
                            {rollNotification.autoSkipped
                                ? "TIME OUT -3 Points"
                                : `${rollNotification.diceValue > 0
                                    ? `+${rollNotification.diceValue}`
                                    : rollNotification.diceValue
                                } Points`}
                        </span>
                    </div>
                </div>
            )}

            {/* WINNER ANNOUNCEMENT */}
            {currentAnnouncement && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#080414]/95 px-5 backdrop-blur-xl">

                    <div className="w-full max-w-md animate-[fadeIn_0.3s_ease-out] text-center">

                        <div className="relative mx-auto mb-8 h-36 w-36 sm:h-44 sm:w-44">

                            <div className="absolute inset-0 rounded-full bg-yellow-400/30 blur-2xl" />

                            {currentAnnouncement.profilePicture ? (
                                <img
                                    src={currentAnnouncement.profilePicture}
                                    alt={currentAnnouncement.username}
                                    className="relative h-full w-full rounded-full border-4 border-yellow-400 object-cover shadow-[0_0_35px_rgba(250,204,21,0.5)]"
                                />
                            ) : (
                                <div className="relative flex h-full w-full items-center justify-center rounded-full border-4 border-yellow-400 bg-purple-900 text-6xl shadow-[0_0_35px_rgba(250,204,21,0.5)]">
                                    👤
                                </div>
                            )}

                            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 text-5xl">
                                {currentAnnouncement.placement === 1
                                    ? "🏆"
                                    : currentAnnouncement.placement === 2
                                        ? "🥈"
                                        : "🥉"}
                            </div>
                        </div>

                        <p className="mb-3 text-sm font-bold uppercase tracking-[0.3em] text-purple-300">
                            Music Dice Party
                        </p>

                        <h1 className="mb-4 text-4xl font-black text-white sm:text-6xl">
                            {currentAnnouncement.placement === 1
                                ? "1st Place!"
                                : currentAnnouncement.placement === 2
                                    ? "2nd Place!"
                                    : "3rd Place!"}
                        </h1>

                        <div className="mx-auto mb-5 h-1 w-24 rounded-full bg-purple-500" />

                        <h2 className="break-words text-2xl font-bold text-yellow-300 sm:text-3xl">
                            {currentAnnouncement.username}
                        </h2>

                        <p className="mt-4 text-lg text-white/70">
                            {currentAnnouncement.score} Points
                        </p>

                        <p className="mt-8 text-sm text-white/40">
                            Congratulations! 🎉
                        </p>
                    </div>
                </div>
            )}

            <audio
                ref={partyAudioRef}
                preload="auto"
                onTimeUpdate={(event) =>
                    setPartyProgress(event.currentTarget.currentTime)
                }
                onLoadedMetadata={(event) =>
                    setPartyDuration(event.currentTarget.duration || 0)
                }
                onEnded={() => {
                    setIsPartyPlaying(false);

                    if (isHost) {
                        handlePartyNext();
                    }
                }}
            />

            <div className="mx-auto max-w-6xl">

                {/* HEADER */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 sm:mb-8">
                    <div>
                        <p className="text-xs font-semibold tracking-[0.3em] text-purple-300 sm:text-sm">
                            MUSIC HUB
                        </p>

                        <h1 className="mt-2 text-2xl font-black sm:text-5xl">
                            🎲 Music Dice Party
                        </h1>

                        <p className="mt-2 text-xs text-gray-400 sm:text-base">
                            Play music. Roll dice. Become the champion.
                        </p>
                    </div>

                    <div
                        className={`rounded-full px-3 py-2 text-xs font-semibold sm:px-4 sm:text-sm ${connected
                                ? "bg-green-500/15 text-green-400"
                                : "bg-red-500/15 text-red-400"
                            }`}
                    >
                        {connected ? "● Connected" : "● Connecting..."}
                    </div>
                </div>

                {(roomError || actionMessage) && (
                    <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 sm:p-4">
                        {roomError || actionMessage}
                    </div>
                )}

                {/* CREATE / JOIN */}
                {!room && (
                    <div className="mx-auto max-w-xl rounded-3xl border border-purple-500/20 bg-white/5 p-5 shadow-2xl backdrop-blur-xl sm:p-8">

                        <div className="mb-7 text-center">
                            <div className="mb-4 text-5xl sm:text-6xl">
                                🎲
                            </div>

                            <h2 className="text-xl font-bold sm:text-2xl">
                                Enter the Party
                            </h2>

                            <p className="mt-2 text-sm text-gray-400">
                                Create a new room or join your friends.
                            </p>
                        </div>

                        <button
                            onClick={handleCreateRoom}
                            disabled={!connected || loading}
                            className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 py-4 text-base font-bold transition active:scale-[0.98] hover:opacity-90 disabled:opacity-40 sm:text-lg"
                        >
                            {loading ? "Please wait..." : "🎉 Create New Room"}
                        </button>

                        <div className="my-6 flex items-center gap-4">
                            <div className="h-px flex-1 bg-white/10" />
                            <span className="text-xs text-gray-500">OR</span>
                            <div className="h-px flex-1 bg-white/10" />
                        </div>

                        <input
                            value={roomId}
                            onChange={(event) =>
                                setRoomId(event.target.value.toUpperCase())
                            }
                            placeholder="Enter 6-character Room ID"
                            maxLength={6}
                            className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-4 text-center text-base font-bold tracking-[0.3em] outline-none focus:border-purple-500"
                        />

                        <button
                            onClick={handleJoinRoom}
                            disabled={!connected || loading}
                            className="mt-4 w-full rounded-xl border border-purple-400/40 bg-purple-500/15 py-4 font-bold transition active:scale-[0.98] hover:bg-purple-500/25 disabled:opacity-40"
                        >
                            Join Room
                        </button>
                    </div>
                )}

                {/* ROOM */}
                {room && (
                    <>
                        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">

                            {/* GAME AREA */}
                            <div className="min-w-0 space-y-5 lg:col-span-2">

                                {/* ROOM HEADER */}
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-500/20 bg-white/5 p-4 sm:p-5">

                                    <div>
                                        <p className="text-[10px] tracking-widest text-gray-400 sm:text-xs">
                                            ROOM ID
                                        </p>

                                        <h2 className="text-2xl font-black tracking-[0.2em] text-purple-300 sm:text-3xl">
                                            {room.roomId}
                                        </h2>

                                        <p className="mt-1 text-xs text-gray-400">
                                            {room.players.length}/{MAX_PLAYERS} Players
                                        </p>
                                    </div>

                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => {
                                                navigator.clipboard?.writeText(room.roomId);
                                                setActionMessage("Room ID copied!");
                                            }}
                                            className="rounded-lg bg-white/10 px-3 py-2 text-xs hover:bg-white/20 sm:text-sm"
                                        >
                                            Copy ID
                                        </button>

                                        <button
                                            onClick={handleLeaveRoom}
                                            disabled={loading}
                                            className="rounded-lg border border-red-500/30 bg-red-500/15 px-3 py-2 text-xs text-red-300 hover:bg-red-500/25 sm:text-sm"
                                        >
                                            Leave
                                        </button>
                                    </div>
                                </div>

                                {/* HOST TIMER SETTINGS */}
                                {isHost && (
                                    <div className="rounded-2xl border border-yellow-400/20 bg-yellow-500/5 p-4 sm:p-5">

                                        <div className="mb-3 flex items-center justify-between">
                                            <div>
                                                <h3 className="font-bold text-yellow-200">
                                                    ⏱️ Turn Timer Settings
                                                </h3>

                                                <p className="mt-1 text-xs text-gray-400">
                                                    Choose how long each player gets to roll.
                                                </p>
                                            </div>

                                            <span className="rounded-full bg-yellow-400/10 px-3 py-1 text-xs font-bold text-yellow-300">
                                                HOST
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                                            {[10, 20, 30, 40, 50, 60].map((seconds) => (
                                                <button
                                                    key={seconds}
                                                    type="button"
                                                    disabled={timerLoading}
                                                    onClick={() => handleSetTimer(seconds)}
                                                    className={`rounded-xl border px-2 py-3 text-sm font-bold transition ${Number(room.turnDurationSeconds) === seconds
                                                            ? "border-yellow-400 bg-yellow-400 text-black"
                                                            : "border-white/10 bg-white/5 text-white hover:bg-white/10"
                                                        } disabled:opacity-40`}
                                                >
                                                    {seconds}s
                                                </button>
                                            ))}
                                        </div>

                                        <div className="mt-4 flex gap-2">
                                            <input
                                                type="number"
                                                min="1"
                                                max="3600"
                                                value={customTimer}
                                                onChange={(event) =>
                                                    setCustomTimer(event.target.value)
                                                }
                                                placeholder="Custom seconds (1–3600)"
                                                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-white outline-none focus:border-yellow-400"
                                            />

                                            <button
                                                type="button"
                                                onClick={handleCustomTimer}
                                                disabled={timerLoading || !customTimer.trim()}
                                                className="rounded-xl bg-yellow-400 px-4 py-3 text-sm font-black text-black disabled:opacity-40"
                                            >
                                                {timerLoading ? "Saving..." : "Apply"}
                                            </button>
                                        </div>

                                        <p className="mt-3 text-xs text-gray-400">
                                            Current timer:{" "}
                                            <span className="font-bold text-yellow-300">
                                                {room.turnDurationSeconds || 10} seconds
                                            </span>
                                        </p>
                                    </div>
                                )}

                                {/* GAME BOARD */}
                                <div className="relative overflow-hidden rounded-3xl border border-purple-500/20 bg-gradient-to-br from-purple-950/80 to-[#080611] p-5 text-center sm:p-10">

                                    <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-purple-600/20 blur-3xl" />

                                    <p className="relative text-xs font-semibold tracking-widest text-purple-300 sm:text-sm">
                                        {gameFinished
                                            ? "TOP 4 DECIDED"
                                            : room.gameStarted
                                                ? "TOP 4 CHALLENGE"
                                                : "WAITING FOR PLAYERS"}
                                    </p>

                                    {gameFinished ? (
                                        <div className="relative py-8 sm:py-10">

                                            <div className="mb-5 animate-bounce text-7xl">
                                                🏆
                                            </div>

                                            <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-yellow-300">
                                                Final Results
                                            </p>

                                            <h2 className="text-3xl font-black text-yellow-300 sm:text-5xl">
                                                {winner?.username || "Champion"} Takes 1st Place!
                                            </h2>

                                            <p className="mt-3 text-sm text-gray-300">
                                                Top {placements.length} positions are decided. Congratulations! 🎉
                                            </p>

                                            <p className="mt-2 text-xs text-gray-500">
                                                1st place score: {winner?.score ?? WINNING_SCORE} points
                                            </p>

                                            {isHost ? (
                                                <button
                                                    onClick={handleStartGame}
                                                    disabled={loading || room.players.length < 2}
                                                    className="mt-8 rounded-2xl bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 px-8 py-4 text-base font-black text-white shadow-xl shadow-purple-500/20 transition hover:scale-105 active:scale-95 disabled:opacity-40"
                                                >
                                                    🎲 PLAY AGAIN
                                                </button>
                                            ) : (
                                                <p className="mt-7 rounded-xl bg-white/5 px-4 py-3 text-xs text-gray-400">
                                                    Waiting for host to start another round...
                                                </p>
                                            )}
                                        </div>
                                    ) : (
                                        <>
                                            <div className="relative my-6 sm:my-8">
                                                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-purple-300/50 bg-gradient-to-br from-purple-500 to-pink-600 text-5xl shadow-[0_0_50px_rgba(168,85,247,0.3)] sm:h-32 sm:w-32 sm:text-6xl">
                                                    🎲
                                                </div>
                                            </div>

                                            {room.gameStarted ? (
                                                <>
                                                    <h2 className="relative text-xl font-bold sm:text-2xl">
                                                        {isMyTurn
                                                            ? "Your Turn!"
                                                            : `${currentPlayer?.username || "Player"}'s Turn`}
                                                    </h2>

                                                    <div
                                                        className={`relative mx-auto mt-3 w-fit rounded-xl border px-4 py-2 ${turnSecondsLeft <= 3
                                                                ? "border-red-400/40 bg-red-500/10 text-red-300"
                                                                : "border-yellow-400/30 bg-yellow-400/10 text-yellow-200"
                                                            }`}
                                                    >
                                                        <p className="text-xs font-bold">
                                                            ⏳ {turnSecondsLeft}s Remaining
                                                        </p>
                                                    </div>

                                                    <p className="relative mt-2 text-xs text-gray-400 sm:text-sm">
                                                        Reach {WINNING_SCORE} points to lock your place. First 4 players are ranked!
                                                    </p>

                                                    {room.winner && !gameFinished && (
                                                        <div className="relative mx-auto mt-4 max-w-md rounded-xl border border-yellow-400/20 bg-yellow-400/10 px-4 py-3 text-xs text-yellow-100">
                                                            🥇 {winner?.username || "A player"} has secured 1st place! The game continues for 2nd, 3rd and 4th.
                                                        </div>
                                                    )}

                                                    <button
                                                        onClick={handleRoll}
                                                        disabled={!isMyTurn || !connected}
                                                        className="relative mt-6 w-full max-w-xs rounded-2xl bg-gradient-to-r from-yellow-400 to-orange-500 px-8 py-4 text-lg font-black text-black shadow-lg transition active:scale-95 hover:scale-105 disabled:scale-100 disabled:opacity-30 sm:mt-7 sm:w-auto sm:px-10 sm:text-xl"
                                                    >
                                                        🎲 ROLL DICE
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <h2 className="relative text-xl font-bold sm:text-2xl">
                                                        Waiting for the Host
                                                    </h2>

                                                    <p className="relative mt-2 text-xs text-gray-400 sm:text-sm">
                                                        The game starts when the host is ready.
                                                    </p>

                                                    {isHost && (
                                                        <button
                                                            onClick={handleStartGame}
                                                            disabled={room.players.length < 2 || loading}
                                                            className="relative mt-6 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 px-8 py-4 font-black text-black transition active:scale-95 hover:scale-105 disabled:opacity-30"
                                                        >
                                                            🚀 START GAME
                                                        </button>
                                                    )}

                                                    {isHost && room.players.length < 2 && (
                                                        <p className="relative mt-3 text-xs text-gray-400">
                                                            At least 2 players are required.
                                                        </p>
                                                    )}
                                                </>
                                            )}
                                        </>
                                    )}
                                </div>

                                {/* TOP 4 LEADERBOARD */}
                                {placements.length > 0 && (
                                    <div className="rounded-2xl border border-yellow-400/20 bg-gradient-to-br from-yellow-500/10 to-purple-500/10 p-4 sm:p-5">

                                        <div className="mb-4 flex items-center justify-between">
                                            <h3 className="text-lg font-black text-yellow-200 sm:text-xl">
                                                🏆 Top 4 Leaderboard
                                            </h3>

                                            <span className="text-xs text-gray-400">
                                                {placements.length}/4 secured
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                            {placements.map((player) => (
                                                <div
                                                    key={String(player.userId)}
                                                    className="flex items-center gap-3 rounded-xl border border-yellow-300/15 bg-black/25 p-3"
                                                >
                                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yellow-400/15 text-lg font-black text-yellow-200">
                                                        {player.placement === 1
                                                            ? "🥇"
                                                            : player.placement === 2
                                                                ? "🥈"
                                                                : player.placement === 3
                                                                    ? "🥉"
                                                                    : "🏅"}
                                                    </span>

                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-bold">
                                                            {player.username}
                                                            {String(player.userId) === String(myId) && " (You)"}
                                                        </p>

                                                        <p className="text-[10px] text-gray-400">
                                                            {player.score} points
                                                        </p>
                                                    </div>

                                                    <span className="text-xs font-black text-yellow-200">
                                                        {player.placement === 1
                                                            ? "1st"
                                                            : player.placement === 2
                                                                ? "2nd"
                                                                : player.placement === 3
                                                                    ? "3rd"
                                                                    : "4th"}
                                                    </span>
                                                </div>
                                            ))}

                                            {Array.from({
                                                length: Math.max(0, 4 - placements.length),
                                            }).map((_, index) => {
                                                const place = placements.length + index + 1;

                                                return (
                                                    <div
                                                        key={`pending-place-${index}`}
                                                        className="flex items-center gap-3 rounded-xl border border-dashed border-white/10 bg-black/10 p-3"
                                                    >
                                                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-lg">
                                                            ❔
                                                        </span>

                                                        <div>
                                                            <p className="text-sm font-bold text-gray-400">
                                                                {place}{place === 2 ? "nd" : place === 3 ? "rd" : "th"} Place
                                                            </p>

                                                            <p className="text-[10px] text-gray-500">
                                                                Still playing
                                                            </p>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* SCOREBOARD */}
                                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5">

                                    <h3 className="mb-4 text-lg font-bold sm:mb-5 sm:text-xl">
                                        🏆 Player Scoreboard
                                    </h3>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                                        {room.players.map((player, index) => {
                                            const isCurrent =
                                                room.gameStarted &&
                                                index === room.currentTurn &&
                                                !gameFinished &&
                                                !player.placement;

                                            const isMe =
                                                String(player.userId) === String(myId);

                                            return (
                                                <div
                                                    key={player.userId}
                                                    className={`rounded-2xl border p-3 sm:p-4 ${isCurrent
                                                            ? "border-yellow-400/60 bg-yellow-400/10"
                                                            : "border-white/10 bg-black/20"
                                                        }`}
                                                >

                                                    <div className="flex items-center gap-3">

                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-purple-600 text-xl sm:h-12 sm:w-12">
                                                            {player.profilePicture ? (
                                                                <img
                                                                    src={player.profilePicture}
                                                                    alt=""
                                                                    className="h-full w-full object-cover"
                                                                />
                                                            ) : (
                                                                "👤"
                                                            )}
                                                        </div>

                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate text-sm font-bold sm:text-base">
                                                                {player.username}
                                                                {isMe && " (You)"}
                                                            </p>

                                                            <p className="text-[10px] text-gray-400 sm:text-xs">
                                                                {player.placement
                                                                    ? `🏅 ${player.placement}${player.placement === 1 ? "st" : player.placement === 2 ? "nd" : player.placement === 3 ? "rd" : "th"} Place`
                                                                    : player.isHost
                                                                        ? "👑 Host"
                                                                        : "Player"}

                                                                {isCurrent && " • Playing"}
                                                            </p>
                                                        </div>

                                                        <div className="text-2xl font-black tabular-nums text-yellow-300 sm:text-3xl">
                                                            {player.score}

                                                            <span className="ml-1 text-xs text-gray-500">
                                                                /{WINNING_SCORE}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                                                        <div
                                                            className="h-full rounded-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500"
                                                            style={{
                                                                width: `${Math.min(
                                                                    (player.score / WINNING_SCORE) * 100,
                                                                    100
                                                                )}%`,
                                                            }}
                                                        />
                                                    </div>

                                                    {/* HOST KICK BUTTON */}
                                                    {isHost && !isMe && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleKickPlayer(player)}
                                                            disabled={Boolean(kickingPlayerId)}
                                                            className="mt-3 w-full rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-300 transition hover:bg-red-500/20 disabled:opacity-40"
                                                        >
                                                            {kickingPlayerId === String(player.userId)
                                                                ? "Removing..."
                                                                : "✕ Remove Player"}
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })}

                                        {Array.from({
                                            length: MAX_PLAYERS - room.players.length,
                                        }).map((_, index) => (
                                            <div
                                                key={`empty-${index}`}
                                                className="flex items-center justify-center rounded-2xl border border-dashed border-white/10 p-4 text-xs text-gray-600"
                                            >
                                                Waiting for player...
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* MUSIC PARTY */}
                                <div className="rounded-2xl border border-purple-500/20 bg-purple-500/10 p-4 sm:p-5">

                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="font-bold sm:text-lg">
                                            🎵 Music Party
                                        </h3>

                                        <span className="rounded-full bg-purple-400/15 px-3 py-1 text-[9px] font-bold text-purple-300 sm:text-[10px]">
                                            {isHost ? "HOST CONTROL" : "LISTENING"}
                                        </span>
                                    </div>

                                    <p className="mt-2 text-xs text-gray-400">
                                        {isHost
                                            ? "Choose a song from MusicHub and play it for everyone."
                                            : "The host controls the music. Listen together."}
                                    </p>

                                    {selectedSong && (
                                        <div className="mt-4 rounded-xl border border-white/10 bg-black/30 p-3">

                                            <p className="text-[10px] font-bold uppercase tracking-widest text-purple-300">
                                                Now Playing
                                            </p>

                                            <p className="mt-2 truncate text-sm font-bold">
                                                {getSongName(selectedSong)}
                                            </p>

                                            <p className="truncate text-xs text-gray-400">
                                                {getArtist(selectedSong)}
                                            </p>

                                            <div className="mt-3">
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max={partyDuration || 0}
                                                    step="0.1"
                                                    value={Math.min(
                                                        partyProgress,
                                                        partyDuration || 0
                                                    )}
                                                    onChange={(event) =>
                                                        handlePartySeek(event.target.value)
                                                    }
                                                    disabled={!isHost || !partyDuration}
                                                    className="w-full accent-purple-500"
                                                />

                                                <div className="flex justify-between text-[10px] text-gray-400">
                                                    <span>{formatTime(partyProgress)}</span>
                                                    <span>{formatTime(partyDuration)}</span>
                                                </div>
                                            </div>

                                            {audioBlocked && (
                                                <button
                                                    onClick={() => {
                                                        if (isHost) {
                                                            handlePartyPlay();
                                                        } else {
                                                            playPartySong(
                                                                selectedSong,
                                                                partyProgress
                                                            );
                                                        }
                                                    }}
                                                    className="mt-3 w-full rounded-lg bg-yellow-500/20 px-3 py-2 text-xs font-bold text-yellow-300"
                                                >
                                                    ▶ Tap to Enable Party Audio
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    {isHost && (
                                        <div className="mt-4">

                                            <input
                                                value={searchTerm}
                                                onChange={(event) =>
                                                    setSearchTerm(event.target.value)
                                                }
                                                placeholder="Search songs..."
                                                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-3 text-base outline-none focus:border-purple-500"
                                            />

                                            <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                                                {songsLoading ? (
                                                    <p className="py-5 text-center text-xs text-gray-400">
                                                        Loading songs...
                                                    </p>
                                                ) : songsError ? (
                                                    <p className="py-5 text-center text-xs text-red-300">
                                                        {songsError}
                                                    </p>
                                                ) : filteredSongs.length === 0 ? (
                                                    <p className="py-5 text-center text-xs text-gray-400">
                                                        No songs found.
                                                    </p>
                                                ) : (
                                                    filteredSongs.map((song) => {
                                                        const isSelected =
                                                            getSongId(song) === getSongId(selectedSong);

                                                        return (
                                                            <button
                                                                key={getSongId(song)}
                                                                onClick={() => {
                                                                    setSelectedSong(song);
                                                                    setActionMessage("");
                                                                }}
                                                                className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition ${isSelected
                                                                        ? "border-purple-400/60 bg-purple-500/20"
                                                                        : "border-white/5 bg-black/20 hover:bg-white/5"
                                                                    }`}
                                                            >
                                                                {song.coverUrl ? (
                                                                    <img
                                                                        src={song.coverUrl}
                                                                        alt=""
                                                                        className="h-10 w-10 shrink-0 rounded-lg object-cover"
                                                                    />
                                                                ) : (
                                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-500/20">
                                                                        🎵
                                                                    </div>
                                                                )}

                                                                <div className="min-w-0 flex-1">
                                                                    <p className="truncate text-xs font-bold">
                                                                        {getSongName(song)}
                                                                    </p>

                                                                    <p className="truncate text-[10px] text-gray-400">
                                                                        {getArtist(song)}
                                                                    </p>
                                                                </div>

                                                                {isSelected && (
                                                                    <span className="text-xs text-purple-300">
                                                                        ✓
                                                                    </span>
                                                                )}
                                                            </button>
                                                        );
                                                    })
                                                )}
                                            </div>

                                            <div className="mt-4 grid grid-cols-4 gap-2">
                                                <button
                                                    onClick={handlePartyPlay}
                                                    disabled={!selectedSong || !connected}
                                                    className="rounded-xl bg-green-500 py-3 text-sm font-bold text-black disabled:opacity-30"
                                                    title="Play"
                                                >
                                                    ▶
                                                </button>

                                                <button
                                                    onClick={handlePartyPause}
                                                    disabled={!selectedSong || !connected}
                                                    className="rounded-xl bg-yellow-500 py-3 text-sm font-bold text-black disabled:opacity-30"
                                                    title="Pause"
                                                >
                                                    ⏸
                                                </button>

                                                <button
                                                    onClick={handlePartyNext}
                                                    disabled={!songs.length || !connected}
                                                    className="rounded-xl bg-purple-500 py-3 text-sm font-bold disabled:opacity-30"
                                                    title="Next"
                                                >
                                                    ⏭
                                                </button>

                                                <button
                                                    onClick={handlePartyStop}
                                                    disabled={!selectedSong || !connected}
                                                    className="rounded-xl bg-red-500 py-3 text-sm font-bold text-white disabled:opacity-30"
                                                    title="Stop"
                                                >
                                                    ■
                                                </button>
                                            </div>

                                            <p className="mt-3 text-center text-[10px] text-gray-400">
                                                {isPartyPlaying
                                                    ? "Music is playing for the party."
                                                    : "Select a song and press Play."}
                                            </p>
                                        </div>
                                    )}

                                    {!isHost && (
                                        <div className="mt-4 rounded-xl bg-black/20 p-3 text-center">
                                            <p className="text-sm font-semibold">
                                                {selectedSong
                                                    ? isPartyPlaying
                                                        ? "🎶 Listening together"
                                                        : "Music is paused"
                                                    : "Waiting for host to play music"}
                                            </p>

                                            <p className="mt-1 text-[10px] text-gray-400">
                                                {selectedSong
                                                    ? getSongName(selectedSong)
                                                    : "The selected song will appear here."}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* DESKTOP CHAT */}
                            <div className="hidden min-w-0 space-y-5 lg:block">
                                {renderChat(false)}
                                {renderReactions()}
                            </div>
                        </div>

                        {/* MOBILE CHAT */}
                        <div
                            className="fixed left-0 right-0 z-50 border-t border-purple-400/30 bg-[#10091d]/95 p-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl lg:hidden"
                            style={{
                                bottom: `${keyboardOffset}px`,
                                transition: "bottom 0.15s ease-out",
                            }}
                        >
                            <div className="mx-auto max-w-3xl">
                                {renderChat(true)}
                            </div>
                        </div>

                        <div className="h-64 lg:hidden" />
                    </>
                )}
            </div>
        </div>
    );
}

export default MusicDiceParty;
