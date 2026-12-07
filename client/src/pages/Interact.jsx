
import { useEffect, useRef, useState } from "react";

import {
    ArrowLeft,
    Music2,
    Play,
    Pause,
    RefreshCw,
    Clock,
    Heart,
    X,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API_URL from "../api/api";

function Interact() {
    const navigate = useNavigate();

    const { user, token, isLoggedIn } = useAuth();

    const [statuses, setStatuses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [playingId, setPlayingId] = useState(null);
    const [likingId, setLikingId] = useState(null);
    const [showLikers, setShowLikers] = useState(null);

    const audioRefs = useRef({});

    // ==========================================
    // LOAD STATUSES
    // ==========================================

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
            setError(
                err.message || "Failed to fetch statuses"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadStatuses();

        return () => {
            Object.values(audioRefs.current).forEach(
                (audio) => {
                    if (audio) {
                        audio.pause();
                    }
                }
            );
        };
    }, []);

    // ==========================================
    // LIKE / UNLIKE STATUS
    // ==========================================

    const handleStatusLike = async (statusId) => {
        if (!isLoggedIn || !token) {
            navigate("/login");
            return;
        }

        if (likingId) return;

        try {
            setLikingId(statusId);

            const response = await fetch(
                `${API_URL}/api/song-status/${statusId}/like`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to like status"
                );
            }

            setStatuses((previous) =>
                previous.map((status) =>
                    status._id === statusId
                        ? {
                            ...status,
                            likes: data.likes || [],
                        }
                        : status
                )
            );
        } catch (err) {
            console.error("Like error:", err);
            alert(err.message || "Like failed");
        } finally {
            setLikingId(null);
        }
    };

    // ==========================================
    // CHECK LIKE
    // ==========================================

    const hasLiked = (status) => {
        const myId = user?._id || user?.id;

        if (!myId) return false;

        return (status.likes || []).some((like) => {
            const likeId =
                typeof like === "string"
                    ? like
                    : like?._id;

            return String(likeId) === String(myId);
        });
    };

    // ==========================================
    // PLAY / PAUSE
    // ==========================================

    const togglePlay = async (status) => {
        const id = status._id;
        const audio = audioRefs.current[id];

        if (!audio) return;

        if (playingId === id) {
            audio.pause();
            setPlayingId(null);
            return;
        }

        Object.entries(audioRefs.current).forEach(
            ([key, item]) => {
                if (item && key !== id) {
                    item.pause();
                }
            }
        );

        try {
            await audio.play();
            setPlayingId(id);
        } catch (err) {
            console.error("Audio play error:", err);
        }
    };

    // ==========================================
    // FORMAT TIME
    // ==========================================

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

    // ==========================================
    // EXPIRY
    // ==========================================

    const getRemaining = (expiresAt) => {
        if (!expiresAt) return "24h";

        const hours = Math.max(
            0,
            Math.ceil(
                (new Date(expiresAt).getTime() -
                    Date.now()) /
                3600000
            )
        );

        return `${hours}h left`;
    };

    // ==========================================
    // PROFILE IMAGE
    // ==========================================

    const getProfileImage = (image) => {
        if (!image) return "";

        if (
            image.startsWith("http://") ||
            image.startsWith("https://") ||
            image.startsWith("data:")
        ) {
            return image;
        }

        return `${API_URL}${image.startsWith("/") ? "" : "/"}${image}`;
    };

    // ==========================================
    // SELECTED LIKERS
    // ==========================================

    const selectedStatus = statuses.find(
        (status) => status._id === showLikers
    );

    const selectedLikers =
        selectedStatus?.likes || [];

    // ==========================================
    // MAIN UI
    // ==========================================

    return (
        <div className="min-h-screen bg-black px-3 py-5 text-white sm:px-6 lg:px-8">

            <div className="mx-auto max-w-6xl">

                {/* HEADER */}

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
                            className={
                                loading ? "animate-spin" : ""
                            }
                        />
                    </button>

                </div>

                {/* INTRO */}

                <div className="mb-6 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-zinc-900 to-purple-950/40 p-5">

                    <div className="flex items-center gap-3">

                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                            <Heart
                                size={25}
                                className="text-pink-400"
                            />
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

                {!loading &&
                    !error &&
                    statuses.length === 0 && (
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

                {!loading &&
                    !error &&
                    statuses.length > 0 && (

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

                                const liked = hasLiked(status);

                                const likes =
                                    status.likes || [];

                                return (

                                    <div
                                        key={status._id}
                                        className="
                                            relative flex min-w-0
                                            flex-col overflow-hidden
                                            rounded-3xl border
                                            border-white/10
                                            bg-gradient-to-br
                                            from-zinc-800 via-zinc-900
                                            to-black p-3 shadow-xl
                                            sm:p-5
                                        "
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
                                                        src={getProfileImage(avatar)}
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

                                        {/* LIKE SECTION */}

                                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleStatusLike(status._id)
                                                }
                                                disabled={likingId === status._id}
                                                className="
                                                    flex items-center gap-2
                                                    rounded-full border
                                                    border-white/10
                                                    bg-white/5 px-3 py-2
                                                    transition
                                                    hover:bg-pink-500/10
                                                    disabled:opacity-50
                                                "
                                            >

                                                <Heart
                                                    size={17}
                                                    fill={
                                                        liked
                                                            ? "currentColor"
                                                            : "none"
                                                    }
                                                    className={
                                                        liked
                                                            ? "text-pink-500"
                                                            : "text-zinc-400"
                                                    }
                                                />

                                                <span className="text-xs font-bold text-white">
                                                    {likes.length}
                                                </span>

                                            </button>

                                            {/* LIKER PREVIEW */}

                                            <div className="flex min-w-0 items-center">

                                                {likes
                                                    .filter(
                                                        (like) =>
                                                            typeof like === "object" &&
                                                            like !== null
                                                    )
                                                    .slice(0, 3)
                                                    .map((like) => (

                                                        <div
                                                            key={like._id}
                                                            title={like.username || "Music Lover"}
                                                            className="
                                                                -ml-2 h-7 w-7
                                                                overflow-hidden
                                                                rounded-full
                                                                border-2
                                                                border-zinc-900
                                                                bg-zinc-700
                                                                first:ml-0
                                                            "
                                                        >

                                                            {like.profilePicture ? (
                                                                <img
                                                                    src={getProfileImage(like.profilePicture)}
                                                                    alt={like.username || "User"}
                                                                    className="h-full w-full object-cover"
                                                                />
                                                            ) : (
                                                                <div className="flex h-full items-center justify-center text-[10px] font-bold text-white">
                                                                    {like.username?.[0]?.toUpperCase() || "U"}
                                                                </div>
                                                            )}

                                                        </div>

                                                    ))}

                                                {likes.length > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setShowLikers(status._id)
                                                        }
                                                        className="ml-2 whitespace-nowrap text-[10px] font-bold text-pink-400 hover:text-pink-300"
                                                    >
                                                        View all
                                                    </button>
                                                )}

                                            </div>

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

            {/* ======================================
                LIKERS POPUP
            ====================================== */}

            {showLikers && selectedStatus && (

                <div
                    className="
                        fixed inset-0 z-[100]
                        flex items-center justify-center
                        bg-black/80 px-4 py-6
                        backdrop-blur-sm
                    "
                    onClick={() => setShowLikers(null)}
                >

                    <div
                        className="
                            w-full max-w-sm
                            overflow-hidden rounded-3xl
                            border border-white/10
                            bg-zinc-950 shadow-2xl
                        "
                        onClick={(event) => event.stopPropagation()}
                    >

                        {/* POPUP HEADER */}

                        <div className="flex items-center justify-between border-b border-white/10 p-4">

                            <div className="flex items-center gap-2">

                                <Heart
                                    size={19}
                                    className="text-pink-500"
                                    fill="currentColor"
                                />

                                <div>
                                    <h3 className="text-sm font-bold text-white">
                                        Liked by
                                    </h3>

                                    <p className="text-[10px] text-zinc-500">
                                        {selectedLikers.length} people
                                    </p>
                                </div>

                            </div>

                            <button
                                onClick={() => setShowLikers(null)}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
                            >
                                <X size={17} />
                            </button>

                        </div>

                        {/* LIKERS LIST */}

                        <div className="max-h-[55vh] overflow-y-auto p-3">

                            {selectedLikers.length === 0 ? (

                                <p className="py-8 text-center text-xs text-zinc-500">
                                    No likes yet.
                                </p>

                            ) : (

                                <div className="space-y-1">

                                    {selectedLikers.map((like, index) => {

                                        const liker =
                                            typeof like === "object"
                                                ? like
                                                : null;

                                        if (!liker) return null;

                                        const likerName =
                                            liker.username || "Music Lover";

                                        return (

                                            <div
                                                key={liker._id || index}
                                                className="
                                                    flex items-center gap-3
                                                    rounded-xl p-2
                                                    transition
                                                    hover:bg-white/5
                                                "
                                            >

                                                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/10 bg-zinc-800">

                                                    {liker.profilePicture ? (
                                                        <img
                                                            src={getProfileImage(liker.profilePicture)}
                                                            alt={likerName}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full items-center justify-center text-sm font-bold text-white">
                                                            {likerName[0]?.toUpperCase() || "U"}
                                                        </div>
                                                    )}

                                                </div>

                                                <div className="min-w-0 flex-1">

                                                    <p className="truncate text-sm font-semibold text-white">
                                                        {likerName}
                                                    </p>

                                                    <p className="text-[10px] text-zinc-500">
                                                        Liked this status
                                                    </p>

                                                </div>

                                                <Heart
                                                    size={15}
                                                    fill="currentColor"
                                                    className="shrink-0 text-pink-500"
                                                />

                                            </div>

                                        );
                                    })}

                                </div>

                            )}

                        </div>

                        {/* POPUP FOOTER */}

                        <div className="border-t border-white/10 p-3">

                            <button
                                onClick={() => setShowLikers(null)}
                                className="
                                    w-full rounded-xl
                                    bg-white/10 py-2.5
                                    text-xs font-bold
                                    text-white transition
                                    hover:bg-white/15
                                "
                            >
                                Close
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}

export default Interact;
