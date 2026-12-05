
import { useEffect, useRef, useState } from "react";

import { useAuth } from "../context/AuthContext";
import { useMusicDice } from "../context/MusicDiceContext";
import API_URL from "../api/api";

const EMOJIS = ["😂", "❤️", "🔥", "😍", "👏", "😎", "🎉", "😮"];
const WINNING_SCORE = 100;
const MAX_PLAYERS = 5;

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
        sendMusicControl,
        createRoom,
        joinRoom,
        leaveRoom,
        startGame,
        rollDice,
        sendReaction,
        sendMessage,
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
        !room?.winner;

    const winner = room?.players?.find(
        (player) =>
            String(player.userId) === String(room?.winner)
    );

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
                    setSongsError(
                        error.message || "Failed to load songs"
                    );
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

    // AUTO SCROLL CHAT
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "end",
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

    // HOST: PLAY SONG
    const playPartySong = async (song, startTime = 0) => {
        const audio = partyAudioRef.current;
        const audioUrl = getAudioUrl(song);

        if (!audio || !audioUrl) {
            setActionMessage(
                "This song has no playable audio URL."
            );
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
            (song) =>
                getSongId(song) === getSongId(selectedSong)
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

    // GUEST: RECEIVE HOST MUSIC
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
                    targetTime = Math.min(
                        targetTime,
                        audio.duration
                    );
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
                } else if (
                    action === "pause" ||
                    action === "stop"
                ) {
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
            setActionMessage(
                result?.message || "Room creation failed"
            );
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
            setActionMessage(
                result?.message || "Unable to join room"
            );
        }

        setLoading(false);
    };

    const handleLeaveRoom = async () => {
        setLoading(true);

        const result = await leaveRoom();

        if (!result?.success) {
            setActionMessage(
                result?.message || "Unable to leave room"
            );
        }

        setLoading(false);
    };

    const handleStartGame = async () => {
        setActionMessage("");

        const result = await startGame();

        if (!result?.success) {
            setActionMessage(
                result?.message || "Unable to start game"
            );
        }
    };

    const handleRoll = async () => {
        setActionMessage("");

        const result = await rollDice();

        if (!result?.success) {
            setActionMessage(
                result?.message || "Dice roll failed"
            );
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

            {/* HEADER */}
            <div className="relative overflow-hidden border-b border-white/10 bg-gradient-to-r from-purple-600/20 via-pink-500/10 to-transparent p-4 sm:p-5">

                <div className="absolute -right-8 -top-12 h-32 w-32 rounded-full bg-purple-500/20 blur-3xl" />

                <div className="relative flex items-center justify-between">

                    <div className="flex items-center gap-3">

                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 text-xl shadow-lg shadow-purple-500/20">
                            💬
                        </div>

                        <div>
                            <h3 className="font-black text-white sm:text-lg">
                                Party Chat
                            </h3>

                            <p className="mt-0.5 text-[10px] text-purple-300">
                                Chat • Laugh • Enjoy together
                            </p>
                        </div>

                    </div>

                    <div className="flex items-center gap-2 rounded-full border border-green-400/20 bg-green-400/10 px-3 py-1.5">

                        <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />

                        <span className="text-[10px] font-bold text-green-300">
                            LIVE
                        </span>

                    </div>

                </div>

                <div className="relative mt-3 flex items-center justify-between text-[10px] text-gray-400">

                    <span>
                        {messages.length} active messages
                    </span>

                    <span className="flex items-center gap-1 text-purple-300">
                        ⏳ Auto-delete in 1 min
                    </span>

                </div>

            </div>

            {/* MESSAGE LIST */}
            <div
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

                <div ref={chatEndRef} />

            </div>

            {/* EMOJIS */}
            <div className="border-t border-white/5 px-3 pb-2 pt-3">

                <p className="mb-2 text-[9px] font-bold uppercase tracking-widest text-gray-500">
                    Send a reaction
                </p>

                <div className="flex items-center justify-between gap-1">

                    {EMOJIS.map((emoji) => (
                        <button
                            key={emoji}
                            type="button"
                            onClick={() => sendReaction(emoji)}
                            disabled={!connected}
                            className="flex h-9 min-w-0 flex-1 items-center justify-center rounded-xl border border-white/5 bg-white/5 text-lg transition duration-200 hover:-translate-y-1 hover:border-purple-400/30 hover:bg-purple-500/20 active:scale-90 disabled:opacity-30 sm:h-10 sm:text-xl"
                        >
                            {emoji}
                        </button>
                    ))}

                </div>

            </div>

            {/* INPUT */}
            <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-2 border-t border-white/10 bg-black/20 p-3"
            >

                <input
                    value={chatText}
                    onChange={(event) =>
                        setChatText(event.target.value)
                    }
                    maxLength={200}
                    placeholder="Type something fun..."
                    className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-[#211830] px-4 py-3 text-base text-white outline-none transition placeholder:text-gray-500 focus:border-purple-400/60 focus:ring-2 focus:ring-purple-500/10"
                />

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

            <audio
                ref={partyAudioRef}
                preload="auto"
                onTimeUpdate={(event) =>
                    setPartyProgress(event.currentTarget.currentTime)
                }
                onLoadedMetadata={(event) =>
                    setPartyDuration(
                        event.currentTarget.duration || 0
                    )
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
                        {connected
                            ? "● Connected"
                            : "● Connecting..."}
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
                            {loading
                                ? "Please wait..."
                                : "🎉 Create New Room"}
                        </button>

                        <div className="my-6 flex items-center gap-4">

                            <div className="h-px flex-1 bg-white/10" />

                            <span className="text-xs text-gray-500">
                                OR
                            </span>

                            <div className="h-px flex-1 bg-white/10" />

                        </div>

                        <input
                            value={roomId}
                            onChange={(event) =>
                                setRoomId(
                                    event.target.value.toUpperCase()
                                )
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
                                                navigator.clipboard?.writeText(
                                                    room.roomId
                                                );

                                                setActionMessage(
                                                    "Room ID copied!"
                                                );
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

                                {/* GAME BOARD */}
                                <div className="relative overflow-hidden rounded-3xl border border-purple-500/20 bg-gradient-to-br from-purple-950/80 to-[#080611] p-5 text-center sm:p-10">

                                    <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-purple-600/20 blur-3xl" />

                                    <p className="relative text-xs font-semibold tracking-widest text-purple-300 sm:text-sm">
                                        {room.winner
                                            ? "GAME FINISHED"
                                            : room.gameStarted
                                                ? "YOUR DESTINY AWAITS"
                                                : "WAITING FOR PLAYERS"}
                                    </p>

                                    {room.winner ? (
                                        <div className="relative py-8 sm:py-10">

                                            <div className="mb-5 animate-bounce text-7xl">
                                                🏆
                                            </div>

                                            <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-yellow-300">
                                                Game Champion
                                            </p>

                                            <h2 className="text-3xl font-black text-yellow-300 sm:text-5xl">
                                                {winner?.username || "Winner"} Wins!
                                            </h2>

                                            <p className="mt-3 text-sm text-gray-300">
                                                Congratulations, champion! 🎉
                                            </p>

                                            <p className="mt-2 text-xs text-gray-500">
                                                Final score: {winner?.score ?? WINNING_SCORE} points
                                            </p>

                                            {isHost ? (
                                                <button
                                                    onClick={handleStartGame}
                                                    disabled={
                                                        loading ||
                                                        room.players.length < 2
                                                    }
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

                                                    <p className="relative mt-2 text-xs text-gray-400 sm:text-sm">
                                                        First player to reach {WINNING_SCORE} points wins.
                                                    </p>

                                                    {lastRoll && (
                                                        <div className="relative mt-4 text-sm font-bold text-yellow-300 sm:text-lg">
                                                            {lastRoll.username} rolled{" "}
                                                            {lastRoll.diceValue > 0
                                                                ? `+${lastRoll.diceValue}`
                                                                : lastRoll.diceValue}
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
                                                            disabled={
                                                                room.players.length < 2 ||
                                                                loading
                                                            }
                                                            className="relative mt-6 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 px-8 py-4 font-black text-black transition active:scale-95 hover:scale-105 disabled:opacity-30"
                                                        >
                                                            🚀 START GAME
                                                        </button>
                                                    )}

                                                    {isHost &&
                                                        room.players.length < 2 && (
                                                            <p className="relative mt-3 text-xs text-gray-400">
                                                                At least 2 players are required.
                                                            </p>
                                                        )}

                                                </>
                                            )}
                                        </>
                                    )}

                                </div>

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
                                                !room.winner;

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
                                                                {String(player.userId) === String(myId) &&
                                                                    " (You)"}
                                                            </p>

                                                            <p className="text-[10px] text-gray-400 sm:text-xs">
                                                                {player.isHost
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
                                            {isHost
                                                ? "HOST CONTROL"
                                                : "LISTENING"}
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
                                                        handlePartySeek(
                                                            event.target.value
                                                        )
                                                    }
                                                    disabled={
                                                        !isHost ||
                                                        !partyDuration
                                                    }
                                                    className="w-full accent-purple-500"
                                                />

                                                <div className="flex justify-between text-[10px] text-gray-400">
                                                    <span>
                                                        {formatTime(partyProgress)}
                                                    </span>

                                                    <span>
                                                        {formatTime(partyDuration)}
                                                    </span>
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
                                                    setSearchTerm(
                                                        event.target.value
                                                    )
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
                                                            getSongId(song) ===
                                                            getSongId(selectedSong);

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
                        <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-purple-400/30 bg-[#10091d]/95 p-2 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl lg:hidden">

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
