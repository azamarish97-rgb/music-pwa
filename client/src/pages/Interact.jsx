
import { useEffect, useRef, useState } from "react";
import {
    ArrowLeft,
    Music2,
    Play,
    Pause,
    RefreshCw,
    Clock,
    Heart,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import API_URL from "../api/api";

function Interact() {
    const navigate = useNavigate();

    const [statuses, setStatuses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [playingId, setPlayingId] = useState(null);
    const audioRefs = useRef({});

    const loadStatuses = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_URL}/api/song-status`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to load statuses"
                );
            }

            setStatuses(
                Array.isArray(data)
                    ? data
                    : data.statuses || []
            );
        } catch (err) {
            console.error("Interact error:", err);
            setError(err.message || "Failed to fetch statuses");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadStatuses();

        return () => {
            Object.values(audioRefs.current).forEach((audio) => {
                if (audio) {
                    audio.pause();
                }
            });
        };
    }, []);

    const togglePlay = async (status) => {
        const id = status._id;
        const audio = audioRefs.current[id];

        if (!audio) return;

        if (playingId === id) {
            audio.pause();
            setPlayingId(null);
            return;
        }

        Object.entries(audioRefs.current).forEach(([key, item]) => {
            if (item && key !== id) {
                item.pause();
            }
        });

        try {
            await audio.play();
            setPlayingId(id);
        } catch (err) {
            console.error("Audio play error:", err);
        }
    };

    const formatTime = (date) => {
        if (!date) return "Recently";

        const diff = Math.max(
            0,
            Date.now() - new Date(date).getTime()
        );

        const minutes = Math.floor(diff / 60000);

        if (minutes < 1) return "Just now";
        if (minutes < 60) return `${minutes} min ago`;

        const hours = Math.floor(minutes / 60);

        if (hours < 24) return `${hours} hours ago`;

        return `${Math.floor(hours / 24)} days ago`;
    };

    const getRemaining = (expiresAt) => {
        if (!expiresAt) return "24h";

        const hours = Math.max(
            0,
            Math.ceil(
                (new Date(expiresAt).getTime() - Date.now()) /
                3600000
            )
        );

        return `${hours}h left`;
    };

    return (
        <div className="min-h-screen bg-black px-3 py-5 text-white sm:px-6 lg:px-8">

            {/* HEADER */}

            <div className="mx-auto max-w-6xl">

                <div className="mb-6 flex items-center justify-between">

                    <div className="flex items-center gap-3">

                        <button
                            onClick={() => navigate("/")}
                            className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 hover:bg-zinc-800"
                        >
                            <ArrowLeft size={20} />
                        </button>

                        <div>
                            <h1 className="text-2xl font-bold">
                                Interact
                            </h1>

                            <p className="text-xs text-zinc-500">
                                Discover everyone's music mood
                            </p>
                        </div>

                    </div>

                    <button
                        onClick={loadStatuses}
                        disabled={loading}
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 hover:bg-zinc-800"
                    >
                        <RefreshCw
                            size={18}
                            className={loading ? "animate-spin" : ""}
                        />
                    </button>

                </div>

                {/* INTRO */}

                <div className="mb-6 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-zinc-900 to-purple-950/40 p-5">

                    <div className="flex items-center gap-3">

                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                            <Heart size={25} className="text-pink-400" />
                        </div>

                        <div>
                            <h2 className="text-lg font-bold">
                                Music Connects Us
                            </h2>

                            <p className="text-xs text-zinc-400">
                                Explore songs, feelings and vibes
                            </p>
                        </div>

                    </div>

                    <p className="mt-4 text-sm text-zinc-400">
                        See what everyone is listening to right now.
                    </p>

                </div>

                {/* LOADING */}

                {loading && (
                    <div className="py-20 text-center text-zinc-400">
                        Loading song statuses...
                    </div>
                )}

                {/* ERROR */}

                {!loading && error && (
                    <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-5 text-center text-red-400">
                        <p>{error}</p>

                        <button
                            onClick={loadStatuses}
                            className="mt-3 rounded-xl bg-white/10 px-4 py-2 text-sm text-white"
                        >
                            Try Again
                        </button>
                    </div>
                )}

                {/* EMPTY */}

                {!loading && !error && statuses.length === 0 && (
                    <div className="rounded-3xl border border-white/10 bg-zinc-900 p-10 text-center">

                        <Music2
                            size={42}
                            className="mx-auto mb-4 text-zinc-500"
                        />

                        <h2 className="font-semibold">
                            No Song Status Yet
                        </h2>

                        <p className="mt-2 text-sm text-zinc-500">
                            Be the first to share your music mood!
                        </p>

                    </div>
                )}

                {/* STATUS GRID */}

                {!loading && !error && statuses.length > 0 && (

                    <div className="grid grid-cols-2 gap-3 sm:gap-5">

                        {statuses.map((status) => {

                            const ownerName =
                                status.username ||
                                status.user?.username ||
                                "Music Lover";

                            const avatar =
                                status.profilePicture ||
                                status.user?.profilePicture;

                            const isPlaying =
                                playingId === status._id;

                            return (

                                <div
                                    key={status._id}
                                    className="relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-800 via-zinc-900 to-black p-3 shadow-xl sm:p-5"
                                >

                                    {/* MOOD */}

                                    {status.mood && (
                                        <div className="mb-3 flex items-center gap-1.5 self-start rounded-full border border-white/10 bg-white/10 px-3 py-1.5">

                                            <span>
                                                {status.moodEmoji || "😊"}
                                            </span>

                                            <span className="text-[10px] font-semibold sm:text-xs">
                                                {status.mood}
                                            </span>

                                        </div>
                                    )}

                                    {/* USER */}

                                    <div className="mb-3 flex min-w-0 items-center gap-2">

                                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/20 bg-zinc-800">

                                            {avatar ? (
                                                <img
                                                    src={avatar}
                                                    alt={ownerName}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center">
                                                    <Music2 size={19} />
                                                </div>
                                            )}

                                        </div>

                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-bold sm:text-sm">
                                                {ownerName}
                                            </p>

                                            <p className="text-[10px] text-zinc-500">
                                                {formatTime(status.createdAt)}
                                            </p>
                                        </div>

                                    </div>

                                    {/* NOTE */}

                                    {status.note?.trim() && (
                                        <div className="mb-3 rounded-xl border border-white/5 bg-white/5 p-2.5">

                                            <p className="break-words text-xs leading-relaxed text-zinc-300">
                                                {status.note}
                                            </p>

                                        </div>
                                    )}

                                    {/* SONG */}

                                    <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-3">

                                        <div className="mb-3 flex items-center gap-2">

                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                                                <Music2 size={18} />
                                            </div>

                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold">
                                                    Song Status
                                                </p>

                                                <p className="text-[10px] text-zinc-500">
                                                    24-hour music status
                                                </p>
                                            </div>

                                        </div>

                                        <audio
                                            ref={(el) => {
                                                audioRefs.current[status._id] = el;
                                            }}
                                            src={status.audioUrl}
                                            preload="none"
                                            onEnded={() => {
                                                setPlayingId(null);
                                            }}
                                            onPause={() => {
                                                setPlayingId((current) =>
                                                    current === status._id
                                                        ? null
                                                        : current
                                                );
                                            }}
                                        />

                                        <button
                                            onClick={() => togglePlay(status)}
                                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-2.5 text-xs font-bold text-black transition hover:bg-zinc-200"
                                        >

                                            {isPlaying ? (
                                                <>
                                                    <Pause size={15} />
                                                    Pause Song
                                                </>
                                            ) : (
                                                <>
                                                    <Play size={15} />
                                                    Play Song
                                                </>
                                            )}

                                        </button>

                                    </div>

                                    {/* EXPIRY */}

                                    <div className="mt-3 flex items-center justify-center gap-1 text-[10px] text-zinc-500">

                                        <Clock size={11} />

                                        {getRemaining(status.expiresAt)}

                                    </div>

                                </div>

                            );
                        })}

                    </div>

                )}

                <p className="py-8 text-center text-xs text-zinc-600">
                    Music brings everyone together 🎵
                </p>

            </div>

        </div>
    );
}

export default Interact;
