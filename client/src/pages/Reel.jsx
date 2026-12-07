
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Play,
    Pause,
    Volume2,
    VolumeX,
} from "lucide-react";

import API_URL from "../api/api";

// Random shuffle
const shuffleSongs = (songs) => {
    const shuffled = [...songs];

    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[j]] = [
            shuffled[j],
            shuffled[i],
        ];
    }

    return shuffled;
};

function Reel() {
    const navigate = useNavigate();

    const [songs, setSongs] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [muted, setMuted] = useState(false);
    const [loading, setLoading] = useState(true);

    const audioRef = useRef(null);
    const feedRef = useRef(null);

    // Fetch and shuffle Reel songs
    useEffect(() => {
        const fetchReelSongs = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/api/songs/artist/${encodeURIComponent("Reel")}`
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch Reel songs");
                }

                const data = await response.json();

                const reelSongs = Array.isArray(data)
                    ? data.filter(
                        (song) =>
                            song.artist?.trim().toLowerCase() === "reel" &&
                            song.audioUrl
                    )
                    : [];

                // Random order on every visit
                setSongs(shuffleSongs(reelSongs));
                setCurrentIndex(0);

            } catch (error) {
                console.error("Reel songs error:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchReelSongs();
    }, []);

    // Play active song
    useEffect(() => {
        const audio = audioRef.current;
        const song = songs[currentIndex];

        if (!audio || !song) return;

        audio.pause();
        audio.src = song.audioUrl;
        audio.load();

        audio.muted = muted;

        audio.play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));

        return () => {
            audio.pause();
        };
    }, [currentIndex, songs]);

    // Update mute
    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.muted = muted;
        }
    }, [muted]);

    // Detect vertical scrolling
    const handleScroll = () => {
        const container = feedRef.current;

        if (!container || !songs.length) return;

        const index = Math.round(
            container.scrollTop / container.clientHeight
        );

        if (
            index !== currentIndex &&
            index >= 0 &&
            index < songs.length
        ) {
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

    // Scroll to another Reel
    const goToSong = (index) => {
        if (index < 0 || index >= songs.length) return;

        feedRef.current?.scrollTo({
            top: index * feedRef.current.clientHeight,
            behavior: "smooth",
        });
    };

    const currentSong = songs[currentIndex];

    // Loading
    if (loading) {
        return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black text-white">
                Loading Shorts...
            </div>
        );
    }

    // Empty feed
    if (!songs.length) {
        return (
            <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black px-5 text-center text-white">

                <h2 className="text-2xl font-bold">
                    No Reels Found
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                    No songs found under Artist Reel.
                </p>

                <button
                    onClick={() => navigate(-1)}
                    className="mt-6 rounded-full bg-white px-6 py-2 text-black"
                >
                    Go Back
                </button>

            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-[100] overflow-hidden bg-black text-white">

            {/* Audio Player */}
            <audio
                ref={audioRef}
                onEnded={() => goToSong(currentIndex + 1)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
            />

            {/* Header */}
            <div className="absolute left-0 right-0 top-0 z-30 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent px-4 pb-8 pt-5">

                <button
                    onClick={() => navigate(-1)}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40"
                >
                    <ArrowLeft size={23} />
                </button>

                <div className="text-center">
                    <h2 className="text-lg font-bold">
                        Shorts Reel
                    </h2>

                    <p className="text-xs text-gray-300">
                        {currentIndex + 1} / {songs.length}
                    </p>
                </div>

                <div className="w-10" />

            </div>

            {/* Vertical Reel Feed */}
            <div
                ref={feedRef}
                onScroll={handleScroll}
                className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain scrollbar-hide"
            >

                {songs.map((song, index) => {

                    const uploader = song.uploadedBy;

                    const username =
                        uploader?.username || "Music Lover";

                    const profilePicture =
                        uploader?.profilePicture || "";

                    return (
                        <section
                            key={song._id}
                            className="relative flex h-full w-full snap-start snap-always items-center justify-center overflow-hidden bg-[#111]"
                        >

                            {/* Background Cover */}
                            <img
                                src={song.coverUrl}
                                alt={song.title}
                                className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
                            />

                            {/* Main Cover */}
                            <div className="absolute inset-0 flex items-center justify-center px-7 pb-24 pt-20">

                                <img
                                    src={song.coverUrl}
                                    alt={song.title}
                                    className="max-h-[65vh] w-full max-w-[430px] rounded-2xl object-contain shadow-2xl"
                                />

                            </div>

                            {/* Tap to Play / Pause */}
                            {index === currentIndex && (
                                <button
                                    onClick={togglePlay}
                                    className="absolute inset-0 z-10 flex items-center justify-center"
                                    aria-label="Play or pause"
                                >
                                    {!isPlaying && (
                                        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/60 backdrop-blur-sm">
                                            <Play
                                                size={30}
                                                fill="white"
                                            />
                                        </span>
                                    )}
                                </button>
                            )}

                            {/* Song Information + Uploader */}
                            <div className="absolute bottom-8 left-5 right-20 z-20">

                                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-purple-300">
                                    SHORTS
                                </p>

                                <h2 className="line-clamp-2 text-xl font-bold drop-shadow-lg">
                                    {song.title}
                                </h2>

                                <p className="mt-2 text-sm text-gray-200">
                                    {song.artist}
                                </p>

                                {song.album && (
                                    <p className="mt-1 text-xs text-gray-300">
                                        {song.album}
                                    </p>
                                )}

                                {/* Uploader Profile */}
                                <div className="mt-4 flex items-center gap-3">

                                    {profilePicture ? (
                                        <img
                                            src={profilePicture}
                                            alt={username}
                                            onError={(e) => {
                                                e.currentTarget.style.display = "none";
                                            }}
                                            className="h-11 w-11 shrink-0 rounded-full border-2 border-white/80 object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white/80 bg-purple-600 text-lg font-bold">
                                            {username.charAt(0).toUpperCase()}
                                        </div>
                                    )}

                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-bold text-white">
                                            @{username}
                                        </p>

                                        <p className="text-xs text-gray-300">
                                            Uploaded this Reel
                                        </p>
                                    </div>

                                </div>

                            </div>

                            {/* Right Side Controls */}
                            <div className="absolute bottom-12 right-4 z-20 flex flex-col items-center gap-5">

                                <button
                                    onClick={togglePlay}
                                    className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black shadow-lg"
                                >
                                    {index === currentIndex && isPlaying ? (
                                        <Pause
                                            size={23}
                                            fill="black"
                                        />
                                    ) : (
                                        <Play
                                            size={23}
                                            fill="black"
                                        />
                                    )}
                                </button>

                                <button
                                    onClick={() => setMuted(!muted)}
                                    className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50 backdrop-blur"
                                >
                                    {muted ? (
                                        <VolumeX size={21} />
                                    ) : (
                                        <Volume2 size={21} />
                                    )}
                                </button>

                                <span className="text-xs text-gray-300">
                                    {index + 1}/{songs.length}
                                </span>

                            </div>

                        </section>
                    );
                })}

            </div>

        </div>
    );
}

export default Reel;
