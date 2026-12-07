
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    ArrowLeft,
    Play,
    Pause,
    Volume2,
    VolumeX,
    Heart,
    X,
    Music2,
    Disc3,
    Users,
    ChevronUp,
    ChevronDown,
} from "lucide-react";

import API_URL from "../api/api";
import { useAuth } from "../context/AuthContext";

const shuffleSongs = (songs) => {
    const shuffled = [...songs];

    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled;
};

function Reel() {
    const navigate = useNavigate();
    const { token } = useAuth();

    const [songs, setSongs] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [muted, setMuted] = useState(false);
    const [loading, setLoading] = useState(true);

    const [likeInfo, setLikeInfo] = useState({});
    const [likingSong, setLikingSong] = useState(null);
    const [showLikes, setShowLikes] = useState(false);

    const audioRef = useRef(null);
    const feedRef = useRef(null);

    // Fetch Reels
    useEffect(() => {
        const fetchReelSongs = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/api/songs/artist/${encodeURIComponent("Reel")}`
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch Reels");
                }

                const data = await response.json();

                const reelSongs = Array.isArray(data)
                    ? data.filter(
                        (song) =>
                            song.artist?.trim().toLowerCase() === "reel" &&
                            song.audioUrl
                    )
                    : [];

                setSongs(shuffleSongs(reelSongs));
            } catch (error) {
                console.error("Reel songs error:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchReelSongs();
    }, []);

    // Audio playback
    useEffect(() => {
        const audio = audioRef.current;
        const song = songs[currentIndex];

        if (!audio || !song) return;

        audio.pause();
        audio.src = song.audioUrl;
        audio.muted = muted;
        audio.load();

        audio.play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));

        return () => audio.pause();
    }, [currentIndex, songs]);

    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.muted = muted;
        }
    }, [muted]);

    // Fetch likes
    useEffect(() => {
        const song = songs[currentIndex];

        if (!song?._id) return;

        let cancelled = false;

        const fetchLikes = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/api/songs/${song._id}/likes`
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch likes");
                }

                const publicData = await response.json();
                let liked = false;

                if (token) {
                    try {
                        const statusResponse = await fetch(
                            `${API_URL}/api/songs/${song._id}/like-status`,
                            {
                                headers: {
                                    Authorization: `Bearer ${token}`,
                                },
                            }
                        );

                        if (statusResponse.ok) {
                            const statusData = await statusResponse.json();
                            liked = !!statusData.liked;
                        }
                    } catch (error) {
                        console.error("Like status error:", error);
                    }
                }

                if (cancelled) return;

                setLikeInfo((prev) => ({
                    ...prev,
                    [song._id]: {
                        liked,
                        likes: publicData.likes || 0,
                        likedUsers: publicData.likedUsers || [],
                    },
                }));
            } catch (error) {
                console.error("Fetch Reel likes error:", error);
            }
        };

        fetchLikes();

        return () => {
            cancelled = true;
        };
    }, [currentIndex, songs, token]);

    // Vertical scroll
    const handleScroll = () => {
        const container = feedRef.current;

        if (!container || !songs.length) return;

        const index = Math.round(
            container.scrollTop / container.clientHeight
        );

        if (index !== currentIndex && index >= 0 && index < songs.length) {
            setCurrentIndex(index);
        }
    };

    // Play / Pause
    const togglePlay = async () => {
        const audio = audioRef.current;

        if (!audio) return;

        if (audio.paused) {
            try {
                await audio.play();
                setIsPlaying(true);
            } catch (error) {
                console.error("Playback error:", error);
            }
        } else {
            audio.pause();
            setIsPlaying(false);
        }
    };

    // Next / Previous Reel
    const goToSong = (index) => {
        if (index < 0 || index >= songs.length) return;

        feedRef.current?.scrollTo({
            top: index * feedRef.current.clientHeight,
            behavior: "smooth",
        });
    };

    // Like / Unlike
    const handleLike = async (song) => {
        if (!token) {
            navigate("/login");
            return;
        }

        if (likingSong === song._id) return;

        setLikingSong(song._id);

        try {
            const response = await fetch(
                `${API_URL}/api/songs/${song._id}/like`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Like failed");
            }

            const likesResponse = await fetch(
                `${API_URL}/api/songs/${song._id}/likes`
            );

            const likesData = await likesResponse.json();

            if (!likesResponse.ok) {
                throw new Error("Failed to refresh likes");
            }

            setLikeInfo((prev) => ({
                ...prev,
                [song._id]: {
                    liked: !!data.liked,
                    likes: likesData.likes || 0,
                    likedUsers: likesData.likedUsers || [],
                },
            }));
        } catch (error) {
            console.error("Reel like error:", error);
        } finally {
            setLikingSong(null);
        }
    };

    const currentSong = songs[currentIndex];

    const currentLikeInfo = currentSong
        ? likeInfo[currentSong._id] || {
            liked: false,
            likes: 0,
            likedUsers: [],
        }
        : {
            liked: false,
            likes: 0,
            likedUsers: [],
        };

    // Loading screen
    if (loading) {
        return (
            <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-[#08080d] text-white">
                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-600/20 text-purple-400">
                    <Disc3 size={34} className="animate-spin" />
                </div>
                <p className="text-sm font-semibold tracking-widest text-white/70">
                    LOADING SHORTS
                </p>
            </div>
        );
    }

    // Empty screen
    if (!songs.length) {
        return (
            <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#08080d] px-5 text-center text-white">
                <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-purple-500/15 text-purple-400">
                    <Music2 size={38} />
                </div>

                <h2 className="text-2xl font-bold">No Reels Found</h2>

                <p className="mt-2 max-w-xs text-sm text-gray-400">
                    Abhi koi Reel available nahi hai. Baad mein dobara check karo.
                </p>

                <button
                    onClick={() => navigate(-1)}
                    className="mt-7 rounded-full bg-purple-600 px-7 py-3 text-sm font-bold transition hover:bg-purple-500 active:scale-95"
                >
                    Go Back
                </button>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-[100] overflow-hidden bg-black text-white">

            <audio
                ref={audioRef}
                onEnded={() => {
                    if (currentIndex < songs.length - 1) {
                        goToSong(currentIndex + 1);
                    } else {
                        setIsPlaying(false);
                    }
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
            />

            {/* Top Header */}
            <header className="absolute left-0 right-0 top-0 z-30 flex items-center justify-between bg-gradient-to-b from-black/80 via-black/30 to-transparent px-4 pb-10 pt-5 sm:px-7">

                <button
                    onClick={() => navigate(-1)}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-black/35 backdrop-blur-xl transition hover:bg-white/15 active:scale-90"
                    aria-label="Go back"
                >
                    <ArrowLeft size={21} />
                </button>

                <div className="text-center">
                    <h2 className="text-lg font-extrabold tracking-wide">
                        Shorts
                    </h2>
                    <p className="text-[11px] font-medium text-white/60">
                        Discover music
                    </p>
                </div>

                <div className="rounded-full border border-white/10 bg-black/35 px-3 py-2 text-xs font-bold backdrop-blur-xl">
                    {currentIndex + 1}
                    <span className="mx-1 text-white/40">/</span>
                    {songs.length}
                </div>
            </header>

            {/* Reel Feed */}
            <div
                ref={feedRef}
                onScroll={handleScroll}
                className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain scrollbar-hide"
            >
                {songs.map((song, index) => {
                    const uploader = song.uploadedBy;
                    const username = uploader?.username || "Music Lover";
                    const profilePicture = uploader?.profilePicture || "";

                    const info = likeInfo[song._id] || {
                        liked: false,
                        likes: 0,
                        likedUsers: [],
                    };

                    const isCurrent = index === currentIndex;

                    return (
                        <section
                            key={song._id}
                            className="relative flex h-full min-h-full w-full snap-start snap-always items-center justify-center overflow-hidden bg-[#09090d]"
                        >
                            {/* Background */}
                            {song.coverUrl && (
                                <img
                                    src={song.coverUrl}
                                    alt=""
                                    className="absolute inset-0 h-full w-full scale-125 object-cover opacity-30 blur-[55px]"
                                />
                            )}

                            <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-black/90" />

                            {/* Main Artwork */}
                            <div className="absolute inset-0 flex items-center justify-center px-5 pb-32 pt-24 sm:px-10">
                                {song.coverUrl ? (
                                    <img
                                        src={song.coverUrl}
                                        alt={song.title}
                                        className="max-h-[62vh] w-full max-w-[460px] rounded-[28px] border border-white/10 object-contain shadow-[0_20px_100px_rgba(0,0,0,0.6)]"
                                    />
                                ) : (
                                    <div className="flex h-72 w-72 items-center justify-center rounded-3xl bg-white/10">
                                        <Music2 size={80} className="text-white/40" />
                                    </div>
                                )}
                            </div>

                            {/* Center Play Overlay */}
                            {isCurrent && (
                                <button
                                    onClick={togglePlay}
                                    className="absolute inset-0 z-10 flex items-center justify-center"
                                    aria-label="Play or pause"
                                >
                                    {!isPlaying && (
                                        <span className="flex h-20 w-20 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white shadow-2xl backdrop-blur-xl transition active:scale-90">
                                            <Play size={34} fill="white" />
                                        </span>
                                    )}
                                </button>
                            )}

                            {/* Bottom Song Details */}
                            <div className="absolute bottom-7 left-4 right-[86px] z-20 sm:bottom-10 sm:left-8 sm:right-28">

                                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-purple-400/25 bg-purple-500/15 px-3 py-1.5 text-[10px] font-extrabold tracking-[0.18em] text-purple-200 backdrop-blur-xl">
                                    <Music2 size={12} />
                                    MUSIC SHORT
                                </div>

                                <h2 className="line-clamp-2 text-2xl font-extrabold leading-tight drop-shadow-lg sm:text-3xl">
                                    {song.title}
                                </h2>

                                <p className="mt-2 text-sm font-medium text-white/75">
                                    {song.artist}
                                </p>

                                {song.album && (
                                    <p className="mt-1 text-xs text-white/50">
                                        {song.album}
                                    </p>
                                )}

                                {/* Uploader */}
                                <div className="mt-5 flex items-center gap-3">
                                    {profilePicture ? (
                                        <img
                                            src={profilePicture}
                                            alt={username}
                                            className="h-11 w-11 shrink-0 rounded-full border-2 border-white/70 object-cover"
                                            onError={(e) => {
                                                e.currentTarget.style.display = "none";
                                            }}
                                        />
                                    ) : (
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white/60 bg-purple-600 text-lg font-bold">
                                            {username.charAt(0).toUpperCase()}
                                        </div>
                                    )}

                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-bold">
                                            @{username}
                                        </p>
                                        <p className="text-xs text-white/50">
                                            Original uploader
                                        </p>
                                    </div>
                                </div>

                                {/* Liked By */}
                                {isCurrent && info.likedUsers.length > 0 && (
                                    <button
                                        onClick={() => setShowLikes(true)}
                                        className="mt-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/30 py-1.5 pl-2 pr-3 backdrop-blur-xl"
                                    >
                                        <div className="flex -space-x-2">
                                            {info.likedUsers.slice(0, 3).map((user) => (
                                                user.profilePicture ? (
                                                    <img
                                                        key={user._id}
                                                        src={user.profilePicture}
                                                        alt=""
                                                        className="h-6 w-6 rounded-full border-2 border-black object-cover"
                                                    />
                                                ) : (
                                                    <div
                                                        key={user._id}
                                                        className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-black bg-purple-600 text-[9px] font-bold"
                                                    >
                                                        {user.username?.charAt(0)?.toUpperCase() || "U"}
                                                    </div>
                                                )
                                            ))}
                                        </div>
                                        <span className="text-[11px] font-semibold text-white/90">
                                            Liked by {info.likedUsers.length} people
                                        </span>
                                    </button>
                                )}
                            </div>

                            {/* Right Controls */}
                            <div className="absolute bottom-12 right-3 z-20 flex flex-col items-center gap-5 sm:bottom-14 sm:right-7">

                                {/* Play */}
                                <button
                                    onClick={togglePlay}
                                    className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white text-black shadow-xl transition active:scale-90"
                                    aria-label="Play or pause"
                                >
                                    {isCurrent && isPlaying ? (
                                        <Pause size={22} fill="black" />
                                    ) : (
                                        <Play size={22} fill="black" />
                                    )}
                                </button>

                                {/* Like */}
                                <div className="flex flex-col items-center gap-1">
                                    <button
                                        onClick={() => handleLike(song)}
                                        disabled={likingSong === song._id}
                                        className={`flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-black/40 shadow-xl backdrop-blur-xl transition active:scale-75 disabled:opacity-50 ${info.liked ? "text-red-500" : "text-white"
                                            }`}
                                        aria-label={info.liked ? "Unlike Reel" : "Like Reel"}
                                    >
                                        <Heart
                                            size={27}
                                            fill={info.liked ? "currentColor" : "none"}
                                            strokeWidth={2.2}
                                            className={info.liked ? "animate-pulse" : ""}
                                        />
                                    </button>

                                    <span className="text-xs font-bold drop-shadow-lg">
                                        {info.likes}
                                    </span>
                                </div>

                                {/* Likes List */}
                                <button
                                    onClick={() => setShowLikes(true)}
                                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-xl transition active:scale-90"
                                    aria-label="View liked users"
                                >
                                    <Users size={20} />
                                </button>

                                {/* Mute */}
                                <button
                                    onClick={() => setMuted((prev) => !prev)}
                                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/40 backdrop-blur-xl transition active:scale-90"
                                    aria-label={muted ? "Unmute" : "Mute"}
                                >
                                    {muted ? (
                                        <VolumeX size={20} />
                                    ) : (
                                        <Volume2 size={20} />
                                    )}
                                </button>

                                {/* Navigation */}
                                <div className="flex flex-col gap-2">
                                    <button
                                        onClick={() => goToSong(index - 1)}
                                        disabled={index === 0}
                                        className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xl disabled:opacity-25"
                                        aria-label="Previous Reel"
                                    >
                                        <ChevronUp size={20} />
                                    </button>

                                    <button
                                        onClick={() => goToSong(index + 1)}
                                        disabled={index === songs.length - 1}
                                        className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xl disabled:opacity-25"
                                        aria-label="Next Reel"
                                    >
                                        <ChevronDown size={20} />
                                    </button>
                                </div>
                            </div>

                            {/* Progress indicator */}
                            <div className="absolute bottom-0 left-0 right-0 z-30 flex h-1 gap-0.5">
                                {songs.map((item, i) => (
                                    <div
                                        key={item._id}
                                        className={`h-full flex-1 transition-colors ${i === currentIndex
                                                ? "bg-purple-400"
                                                : "bg-white/20"
                                            }`}
                                    />
                                ))}
                            </div>
                        </section>
                    );
                })}
            </div>

            {/* Liked By Modal */}
            {showLikes && currentSong && (
                <div
                    className="fixed inset-0 z-[200] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:px-4"
                    onClick={() => setShowLikes(false)}
                >
                    <div
                        className="max-h-[75vh] w-full max-w-md overflow-hidden rounded-t-[28px] border border-white/10 bg-[#15151d] shadow-2xl sm:rounded-[28px]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
                            <div>
                                <h3 className="text-lg font-extrabold">
                                    Liked by
                                </h3>
                                <p className="mt-1 text-xs text-white/50">
                                    {currentLikeInfo.likes} people liked this Reel
                                </p>
                            </div>

                            <button
                                onClick={() => setShowLikes(false)}
                                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
                                aria-label="Close"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Users */}
                        <div className="max-h-[55vh] overflow-y-auto p-4">
                            {currentLikeInfo.likedUsers.length > 0 ? (
                                <div className="space-y-2">
                                    {currentLikeInfo.likedUsers.map((user) => (
                                        <div
                                            key={user._id}
                                            className="flex items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.04] p-3"
                                        >
                                            {user.profilePicture ? (
                                                <img
                                                    src={user.profilePicture}
                                                    alt={user.username}
                                                    className="h-11 w-11 rounded-full border border-white/20 object-cover"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = "none";
                                                    }}
                                                />
                                            ) : (
                                                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-purple-600 text-lg font-bold">
                                                    {user.username?.charAt(0)?.toUpperCase() || "U"}
                                                </div>
                                            )}

                                            <p className="font-semibold text-white">
                                                @{user.username || "Music Lover"}
                                            </p>

                                            <Heart
                                                size={17}
                                                fill="#ef4444"
                                                color="#ef4444"
                                                className="ml-auto"
                                            />
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-12 text-center">
                                    <Heart
                                        size={35}
                                        className="mx-auto mb-3 text-white/20"
                                    />
                                    <p className="text-sm font-semibold text-white/70">
                                        No likes yet
                                    </p>
                                    <p className="mt-1 text-xs text-white/40">
                                        Be the first to like this Reel!
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Reel;
