import {
    useEffect,
    useRef,
    useState,
} from "react";

console.log("🔥 NEW HOME.JSX LOADED");
console.log("🔥 HOME COMPONENT FILE EXECUTED");

import API_URL from "../api/api";

import {
    Flame,
    Sparkles,
    Music2,
    ChevronRight,
    Play,
    Pause,
    Video,
    Volume2,
    VolumeX,
    Maximize,
    CirclePlus,
    Trash2,
    Clock3,
    Heart,
} from "lucide-react";

import SongCard from "../components/SongCard";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";



// ======================================================
// LAZY SONG CARD
// ======================================================

function LazySongCard({

    song,
    playlist,
    className = "",
}) {
    const cardRef = useRef(null);

    const [shouldRender, setShouldRender] = useState(false);
  

    useEffect(() => {
        const element = cardRef.current;

        if (!element) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setShouldRender(true);
                } else {
                    setShouldRender(false);
                }
            },
            {
                root: null,
                rootMargin: "600px 0px",
                threshold: 0,
            }
        );

        observer.observe(element);

        return () => {
            observer.disconnect();
        };
    }, []);

    return (
        <div
            ref={cardRef}
            className={className}
        >
            {shouldRender ? (
                <div className="transition-transform duration-200 active:scale-[0.98]">
                    <SongCard
                        song={song}
                        playlist={playlist}
                    />
                </div>
            ) : (
                <div
                    className="
                        overflow-hidden
                        rounded-2xl
                        border
                        bg-zinc-900
                    "
                    style={{
                        borderColor: "var(--theme-border)",
                    }}
                >
                    <div className="aspect-square animate-pulse bg-zinc-900" />

                    <div className="space-y-2 p-3">
                        <div className="h-4 rounded bg-zinc-800" />

                        <div className="h-3 w-2/3 rounded bg-zinc-800" />

                        <div
                            className="h-9 rounded-lg"
                            style={{
                                backgroundColor: "var(--theme-soft)",
                            }}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

function Home() {




    const navigate = useNavigate();
    const { token, isLoggedIn, user } = useAuth();

    // ==================================================
    // PUBLIC SONG STATUSES
    // ==================================================
    const [songStatuses, setSongStatuses] = useState([]);
    const [playingStatusId, setPlayingStatusId] = useState(null);
    const [likingStatusId, setLikingStatusId] = useState(null);
    const [showLikers, setShowLikers] = useState(null);

   
    const [statusLoading, setStatusLoading] = useState(true);
    const statusAudioRefs = useRef({});


    const loadSongStatuses = async () => {
        try {
            console.log("🚀 STATUS API CALL STARTED");

            const response = await fetch(
                `${API_URL}/api/song-status`
            );

            console.log("📡 STATUS RESPONSE:", response.status);

            const data = await response.json();

            console.log("🎵 STATUS DATA:", data);

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to load song statuses"
                );
            }

            const list = Array.isArray(data)
                ? data
                : Array.isArray(data.statuses)
                    ? data.statuses
                    : [];

            const activeStatuses = list.filter((item) => {
                return (
                    !item.expiresAt ||
                    new Date(item.expiresAt).getTime() > Date.now()
                );
            });

            console.log("✅ STATUS COUNT:", activeStatuses.length);
            console.log("✅ ACTIVE STATUSES:", activeStatuses);

            setSongStatuses(activeStatuses);

        } catch (error) {
            console.error("❌ SONG STATUS ERROR:", error);
        } finally {
            setStatusLoading(false);
        }
    };

    useEffect(() => {
        console.log("🔥 STATUS USEEFFECT RUNNING");

        loadSongStatuses();

        const refresh = setInterval(() => {
            loadSongStatuses();
        }, 60000);

        return () => {
            clearInterval(refresh);

            Object.values(statusAudioRefs.current).forEach(
                (audio) => audio?.pause()
            );
        };
    }, []);


    const toggleStatusPlayback = async (status) => {
        const audio = statusAudioRefs.current[status._id];
        if (!audio) return;
        if (playingStatusId === status._id && !audio.paused) {
            audio.pause();
            setPlayingStatusId(null);
            return;
        }
        Object.entries(statusAudioRefs.current).forEach(([id, element]) => {
            if (id !== status._id) element?.pause();
        });
        try {
            await audio.play();
            setPlayingStatusId(status._id);
        } catch (error) {
            console.error("Status play error:", error);
        }
    };



    const handleStatusLike = async (statusId) => {
        if (!isLoggedIn) {
            navigate("/login");
            return;
        }

        if (likingStatusId) return;

        try {
            setLikingStatusId(statusId);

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
                throw new Error(data.message || "Like failed");
            }

            setSongStatuses((previous) =>
                previous.map((status) =>
                    status._id === statusId
                        ? {
                            ...status,
                            likes: data.likes || [],
                        }
                        : status
                )
            );
        } catch (error) {
            console.error("Status like error:", error);
        } finally {
            setLikingStatusId(null);
        }
    };

    const deleteSongStatus = async (statusId) => {
        if (!token) return;

        if (!window.confirm("Delete your song status?")) return;

        try {
            const response = await fetch(
                `${API_URL}/api/song-status/${statusId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not delete status");
            }

            setSongStatuses((prev) =>
                prev.filter((item) => item._id !== statusId)
            );

            if (playingStatusId === statusId) {
                setPlayingStatusId(null);
            }
        } catch (error) {
            console.error("Delete status error:", error);
            alert(error.message || "Could not delete status");
        }
    };

    // ==================================================
    // STATUS OWNER
    // ==================================================

    const getStatusOwnerId = (status) =>
        status.user?._id ||
        status.user?.id ||
        status.userId ||
        status.user ||
        status.owner?._id ||
        status.owner ||
        "";

    const isMyStatus = (status) => {
        const myId = user?._id || user?.id;

        return Boolean(
            myId &&
            String(getStatusOwnerId(status)) === String(myId)
        );
    };

    // ==================================================
    // MAXIMUM 3 ACTIVE STATUSES
    // ==================================================

    const myActiveStatuses = songStatuses.filter(
        (status) =>
            isMyStatus(status) &&
            (!status.expiresAt ||
                new Date(status.expiresAt).getTime() > Date.now())
    );

    const canAddStatus = myActiveStatuses.length < 3;

    const handleAddStatus = () => {
        if (!isLoggedIn) {
            navigate("/login");
            return;
        }

        if (!canAddStatus) {
            alert(
                "You already have 3 active statuses. Delete an old status first."
            );
            return;
        }

        navigate("/song-status-upload");
    };

    const [homeData, setHomeData] = useState({
        featured: [],
        trending: [],
        newReleases: [],
        posters: [],
        videoPosters: [],
    });

    // ==================================================
    // ALL SONGS
    // ==================================================

    const [allSongs, setAllSongs] = useState([]);
    const [allSongsLoading, setAllSongsLoading] = useState(true);
    const [allSongsError, setAllSongsError] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [playingVideo, setPlayingVideo] = useState(null);

    // ==================================================
    // IMAGE URL
    // ==================================================

    const getImageUrl = (url) => {
        if (!url) return "";

        if (
            url.startsWith("http://") ||
            url.startsWith("https://")
        ) {
            return url;
        }

        return `${API_URL}${url}`;
    };

    // ==================================================
    // VIDEO URL
    // ==================================================

    const getVideoUrl = (url) => {
        if (!url) return "";

        if (
            url.startsWith("http://") ||
            url.startsWith("https://")
        ) {
            return url;
        }

        return `${API_URL}${url}`;
    };

    // ==================================================
    // LOAD HOME DATA
    // ==================================================

    useEffect(() => {
        const loadHome = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(
                    `${API_URL}/api/home`
                );

                const data = await response.json();

                console.log("🔥 HOME DATA:", data);
                console.log("🔥 VIDEO POSTERS:", data.videoPosters);
                console.log(
                    "🔥 VIDEO COUNT:",
                    data.videoPosters?.length
                );
                console.log("🔥 API URL:", API_URL);

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        "Failed to load home"
                    );
                }

                setHomeData({
                    featured: Array.isArray(data.featured)
                        ? data.featured
                        : [],

                    trending: Array.isArray(data.trending)
                        ? data.trending
                        : [],

                    newReleases: Array.isArray(
                        data.newReleases
                    )
                        ? data.newReleases
                        : [],

                    posters: Array.isArray(data.posters)
                        ? data.posters
                        : [],

                    videoPosters: Array.isArray(
                        data.videoPosters
                    )
                        ? data.videoPosters
                        : [],
                });
            } catch (error) {
                console.error(
                    "Home load error:",
                    error
                );

                setError(
                    error.message ||
                    "Failed to load music"
                );
            } finally {
                setLoading(false);
            }
        };

        loadHome();
    }, []);

    // ==================================================
    // LOAD ALL SONGS
    // ==================================================

    useEffect(() => {
        const loadAllSongs = async () => {
            try {
                setAllSongsLoading(true);
                setAllSongsError("");

                const response = await fetch(
                    `${API_URL}/api/songs`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        "Failed to load songs"
                    );
                }

                const songs = Array.isArray(data)
                    ? data
                    : Array.isArray(data.songs)
                        ? data.songs
                        : [];

                console.log(
                    "🎵 ALL SONGS:",
                    songs.length
                );

                setAllSongs(songs);
            } catch (error) {
                console.error(
                    "All songs load error:",
                    error
                );

                setAllSongsError(
                    error.message ||
                    "Failed to load all songs"
                );
            } finally {
                setAllSongsLoading(false);
            }
        };

        loadAllSongs();
    }, []);

    // ==================================================
    // POSTER CLICK
    // ==================================================

    const handlePosterClick = (poster) => {
        if (!poster?.link) return;

        const link = poster.link.trim();

        if (!link) return;

        if (
            link.startsWith("http://") ||
            link.startsWith("https://")
        ) {
            window.open(
                link,
                "_blank",
                "noopener,noreferrer"
            );

            return;
        }

        window.location.href = link;
    };

    // ==================================================
    // VIDEO STATES
    // ==================================================

    const [videoControlsVisible, setVideoControlsVisible] =
        useState({});

    const [videoPlaying, setVideoPlaying] =
        useState({});

    const [videoMuted, setVideoMuted] =
        useState({});

    const [videoProgress, setVideoProgress] =
        useState({});

    const [videoDuration, setVideoDuration] =
        useState({});

    const videoRefs = useRef({});
    const videoControlTimers = useRef({});

    // ==================================================
    // VIDEO CONTROLS
    // ==================================================

    const showVideoControls = (id) => {
        if (!id) return;

        setVideoControlsVisible((prev) => ({
            ...prev,
            [id]: true,
        }));

        if (videoControlTimers.current[id]) {
            clearTimeout(
                videoControlTimers.current[id]
            );
        }

        videoControlTimers.current[id] =
            setTimeout(() => {
                const video =
                    videoRefs.current[id];

                if (video && !video.paused) {
                    setVideoControlsVisible(
                        (prev) => ({
                            ...prev,
                            [id]: false,
                        })
                    );
                }
            }, 1000);
    };

    // ==================================================
    // VIDEO SLIDER
    // ==================================================

    const renderVideoPosters = () => {
        if (
            !Array.isArray(
                homeData.videoPosters
            ) ||
            homeData.videoPosters.length === 0
        ) {
            return null;
        }

        const formatTime = (seconds) => {
            if (!Number.isFinite(seconds)) {
                return "0:00";
            }

            const mins = Math.floor(
                seconds / 60
            );

            const secs = Math.floor(
                seconds % 60
            );

            return `${mins}:${secs
                .toString()
                .padStart(2, "0")}`;
        };

        const handlePlayVideo = async (video) => {
            if (
                !video?._id ||
                !video?.videoUrl
            ) {
                return;
            }

            // Stop all other videos
            Object.entries(
                videoRefs.current
            ).forEach(
                ([id, videoEl]) => {
                    if (
                        id !== video._id &&
                        videoEl
                    ) {
                        videoEl.pause();
                    }
                }
            );

            setPlayingVideo(video._id);

            setVideoPlaying((prev) => ({
                ...prev,
                [video._id]: true,
            }));

            setVideoControlsVisible(
                (prev) => ({
                    ...prev,
                    [video._id]: true,
                })
            );

            const videoEl =
                videoRefs.current[
                video._id
                ];

            if (videoEl) {
                try {
                    await videoEl.play();
                } catch (error) {
                    console.error(
                        "Video play error:",
                        error
                    );
                }
            }

            showVideoControls(video._id);
        };

        const togglePlayPause = async (
            video
        ) => {
            const videoEl =
                videoRefs.current[
                video._id
                ];

            if (!videoEl) return;

            showVideoControls(video._id);

            if (videoEl.paused) {
                try {
                    await videoEl.play();

                    setPlayingVideo(
                        video._id
                    );

                    setVideoPlaying(
                        (prev) => ({
                            ...prev,
                            [video._id]:
                                true,
                        })
                    );
                } catch (error) {
                    console.error(
                        "Play error:",
                        error
                    );
                }
            } else {
                videoEl.pause();

                setVideoPlaying(
                    (prev) => ({
                        ...prev,
                        [video._id]:
                            false,
                    })
                );

                setVideoControlsVisible(
                    (prev) => ({
                        ...prev,
                        [video._id]:
                            true,
                    })
                );
            }
        };

        const toggleMute = (video) => {
            const videoEl =
                videoRefs.current[
                video._id
                ];

            const newMuted =
                !videoMuted[
                video._id
                ];

            if (videoEl) {
                videoEl.muted = newMuted;
            }

            setVideoMuted((prev) => ({
                ...prev,
                [video._id]:
                    newMuted,
            }));

            showVideoControls(video._id);
        };

        const handleSeek = (
            video,
            value
        ) => {
            const videoEl =
                videoRefs.current[
                video._id
                ];

            if (!videoEl) return;

            const newTime =
                Number(value);

            videoEl.currentTime =
                newTime;

            setVideoProgress(
                (prev) => ({
                    ...prev,
                    [video._id]:
                        newTime,
                })
            );

            showVideoControls(
                video._id
            );
        };

        const toggleFullscreen =
            async (video) => {
                const videoEl =
                    videoRefs.current[
                    video._id
                    ];

                if (!videoEl) return;

                try {
                    if (
                        document.fullscreenElement
                    ) {
                        await document.exitFullscreen();
                    } else {
                        await videoEl.requestFullscreen();
                    }
                } catch (error) {
                    console.error(
                        "Fullscreen error:",
                        error
                    );
                }

                showVideoControls(
                    video._id
                );
            };

        return (
            <section className="mt-10">
                {/* SECTION HEADER */}

                <div className="mb-4 flex items-center justify-between px-1">
                    <div className="flex items-center gap-3">
                        <div
                            className="
                                flex h-10 w-10
                                items-center justify-center
                                rounded-2xl
                                border
                                shadow-lg
                            "
                            style={{
                                background:
                                    "var(--theme-soft)",
                                borderColor:
                                    "var(--theme-border)",
                                boxShadow:
                                    "0 8px 25px var(--theme-glow)",
                            }}
                        >
                            <Video
                                size={21}
                                style={{
                                    color:
                                        "var(--theme)",
                                }}
                            />
                        </div>

                        <div>
                            <h2 className="text-xl font-bold text-white sm:text-2xl">
                                Video Highlights
                            </h2>

                            <p className="mt-0.5 text-xs text-gray-400">
                                Watch music videos &
                                highlights
                            </p>
                        </div>

                        <span
                            className="
                                hidden
                                rounded-full
                                border
                                px-2.5 py-1
                                text-[10px]
                                font-semibold
                                sm:flex
                            "
                            style={{
                                background:
                                    "var(--theme-soft)",
                                borderColor:
                                    "var(--theme-border)",
                                color:
                                    "var(--theme-light)",
                            }}
                        >
                            HD
                        </span>
                    </div>

                    <span
                        className="text-xs"
                        style={{
                            color:
                                "var(--theme-light)",
                        }}
                    >
                        {homeData.videoPosters.length} videos
                    </span>
                </div>

                {/* VIDEO SLIDER */}

                <div
                    className="
                        flex gap-4
                        overflow-x-auto
                        snap-x snap-mandatory
                        pb-4
                        scrollbar-hide
                        overscroll-x-contain
                    "
                >
                    {homeData.videoPosters.map(
                        (video, index) => {
                            const id =
                                video?._id;

                            if (!id) return null;

                            const isPlaying =
                                videoPlaying[
                                id
                                ] === true;

                            const isMuted =
                                videoMuted[
                                id
                                ] === true;

                            const progress =
                                videoProgress[
                                id
                                ] || 0;

                            const duration =
                                videoDuration[
                                id
                                ] || 0;

                            const controlsVisible =
                                videoControlsVisible[
                                id
                                ] !== false;

                            return (
                                <div
                                    key={
                                        id ||
                                        index
                                    }
                                    className="
                                        snap-start
                                        shrink-0
                                        w-[88vw]
                                        sm:w-[500px]
                                        lg:w-[600px]
                                    "
                                >
                                    {/* VIDEO CARD */}

                                    <div
                                        className="
                                            group
                                            relative
                                            aspect-video
                                            overflow-hidden
                                            rounded-3xl
                                            border
                                            bg-black
                                            shadow-2xl
                                        "
                                        style={{
                                            borderColor:
                                                "var(--theme-border)",
                                            boxShadow:
                                                "0 15px 50px var(--theme-glow)",
                                        }}
                                        onClick={() => {
                                            if (
                                                isPlaying
                                            ) {
                                                showVideoControls(
                                                    id
                                                );
                                            } else {
                                                handlePlayVideo(
                                                    video
                                                );
                                            }
                                        }}
                                    >
                                        {isPlaying ? (
                                            <>
                                                <video
                                                    ref={(
                                                        el
                                                    ) => {
                                                        videoRefs.current[
                                                            id
                                                        ] =
                                                            el;
                                                    }}
                                                    src={getVideoUrl(
                                                        video.videoUrl
                                                    )}
                                                    poster={getImageUrl(
                                                        video.thumbnailUrl
                                                    )}
                                                    autoPlay
                                                    playsInline
                                                    muted={
                                                        isMuted
                                                    }
                                                    className="
                                                        h-full
                                                        w-full
                                                        object-cover
                                                    "
                                                    onLoadedMetadata={(
                                                        e
                                                    ) => {
                                                        const duration =
                                                            e
                                                                .currentTarget
                                                                ?.duration;

                                                        if (
                                                            !Number.isFinite(
                                                                duration
                                                            )
                                                        ) {
                                                            return;
                                                        }

                                                        setVideoDuration(
                                                            (
                                                                prev
                                                            ) => ({
                                                                ...prev,
                                                                [id]:
                                                                    duration,
                                                            })
                                                        );
                                                    }}
                                                    onTimeUpdate={(
                                                        e
                                                    ) => {
                                                        const currentTime =
                                                            e
                                                                .currentTarget
                                                                ?.currentTime;

                                                        if (
                                                            !Number.isFinite(
                                                                currentTime
                                                            )
                                                        ) {
                                                            return;
                                                        }

                                                        setVideoProgress(
                                                            (
                                                                prev
                                                            ) => ({
                                                                ...prev,
                                                                [id]:
                                                                    currentTime,
                                                            })
                                                        );
                                                    }}
                                                    onPlay={() => {
                                                        setVideoPlaying(
                                                            (
                                                                prev
                                                            ) => ({
                                                                ...prev,
                                                                [id]:
                                                                    true,
                                                            })
                                                        );

                                                        setPlayingVideo(
                                                            id
                                                        );

                                                        showVideoControls(
                                                            id
                                                        );
                                                    }}
                                                    onPause={() => {
                                                        setVideoPlaying(
                                                            (
                                                                prev
                                                            ) => ({
                                                                ...prev,
                                                                [id]:
                                                                    false,
                                                            })
                                                        );

                                                        setVideoControlsVisible(
                                                            (
                                                                prev
                                                            ) => ({
                                                                ...prev,
                                                                [id]:
                                                                    true,
                                                            })
                                                        );
                                                    }}
                                                    onEnded={() => {
                                                        setVideoPlaying(
                                                            (
                                                                prev
                                                            ) => ({
                                                                ...prev,
                                                                [id]:
                                                                    false,
                                                            })
                                                        );

                                                        setPlayingVideo(
                                                            null
                                                        );

                                                        setVideoProgress(
                                                            (
                                                                prev
                                                            ) => ({
                                                                ...prev,
                                                                [id]:
                                                                    0,
                                                            })
                                                        );

                                                        setVideoControlsVisible(
                                                            (
                                                                prev
                                                            ) => ({
                                                                ...prev,
                                                                [id]:
                                                                    true,
                                                            })
                                                        );
                                                    }}
                                                    onError={(
                                                        e
                                                    ) => {
                                                        console.error(
                                                            "Video load error:",
                                                            e
                                                        );
                                                    }}
                                                />

                                                {/* DARK OVERLAY */}

                                                <div
                                                    className="
                                                        pointer-events-none
                                                        absolute inset-0
                                                        bg-gradient-to-t
                                                        from-black/70
                                                        via-transparent
                                                        to-black/20
                                                    "
                                                />

                                                {/* PLAYING BADGE */}

                                                <div className="absolute left-3 top-3 z-20">
                                                    <div
                                                        className="
                                                            flex
                                                            items-center
                                                            gap-2
                                                            rounded-full
                                                            border
                                                            bg-black/50
                                                            px-3 py-1.5
                                                            text-[11px]
                                                            font-semibold
                                                            text-white
                                                            backdrop-blur-md
                                                        "
                                                        style={{
                                                            borderColor:
                                                                "var(--theme-border)",
                                                        }}
                                                    >
                                                        <span
                                                            className="
                                                                h-2 w-2
                                                                animate-pulse
                                                                rounded-full
                                                            "
                                                            style={{
                                                                backgroundColor:
                                                                    "var(--theme)",
                                                            }}
                                                        />

                                                        Playing
                                                    </div>
                                                </div>

                                                {/* CENTER BUTTON */}

                                                {!controlsVisible && (
                                                    <button
                                                        onClick={(
                                                            e
                                                        ) => {
                                                            e.stopPropagation();

                                                            showVideoControls(
                                                                id
                                                            );
                                                        }}
                                                        className="
                                                            absolute
                                                            inset-0
                                                            m-auto
                                                            flex
                                                            h-14 w-14
                                                            items-center
                                                            justify-center
                                                            rounded-full
                                                            border
                                                            bg-black/40
                                                            text-white
                                                            opacity-0
                                                            backdrop-blur-md
                                                            transition
                                                            group-hover:opacity-100
                                                        "
                                                        style={{
                                                            borderColor:
                                                                "var(--theme-border)",
                                                        }}
                                                    >
                                                        <Play
                                                            size={
                                                                25
                                                            }
                                                            fill="white"
                                                        />
                                                    </button>
                                                )}

                                                {/* CONTROLS */}

                                                {controlsVisible && (
                                                    <div
                                                        className="
                                                            absolute
                                                            bottom-0
                                                            left-0
                                                            right-0
                                                            z-30
                                                            bg-gradient-to-t
                                                            from-black/90
                                                            via-black/50
                                                            to-transparent
                                                            p-3
                                                        "
                                                        onClick={(
                                                            e
                                                        ) => {
                                                            e.stopPropagation();
                                                        }}
                                                    >
                                                        {/* PROGRESS */}

                                                        <input
                                                            type="range"
                                                            min="0"
                                                            max={
                                                                duration ||
                                                                0
                                                            }
                                                            step="0.1"
                                                            value={
                                                                progress
                                                            }
                                                            onChange={(
                                                                e
                                                            ) => {
                                                                handleSeek(
                                                                    video,
                                                                    e
                                                                        .target
                                                                        .value
                                                                );
                                                            }}
                                                            className="
                                                                mb-2
                                                                h-1
                                                                w-full
                                                                cursor-pointer
                                                            "
                                                            style={{
                                                                accentColor:
                                                                    "var(--theme)",
                                                            }}
                                                        />

                                                        {/* CONTROL ROW */}

                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                onClick={(
                                                                    e
                                                                ) => {
                                                                    e.stopPropagation();

                                                                    togglePlayPause(
                                                                        video
                                                                    );
                                                                }}
                                                                className="
                                                                    flex
                                                                    h-9 w-9
                                                                    items-center
                                                                    justify-center
                                                                    rounded-full
                                                                    bg-white/15
                                                                    text-white
                                                                    backdrop-blur-md
                                                                    transition
                                                                    hover:bg-white/25
                                                                "
                                                            >
                                                                {isPlaying ? (
                                                                    <Pause
                                                                        size={
                                                                            17
                                                                        }
                                                                        fill="white"
                                                                    />
                                                                ) : (
                                                                    <Play
                                                                        size={
                                                                            17
                                                                        }
                                                                        fill="white"
                                                                    />
                                                                )}
                                                            </button>

                                                            <button
                                                                onClick={(
                                                                    e
                                                                ) => {
                                                                    e.stopPropagation();

                                                                    toggleMute(
                                                                        video
                                                                    );
                                                                }}
                                                                className="
                                                                    flex
                                                                    h-9 w-9
                                                                    items-center
                                                                    justify-center
                                                                    rounded-full
                                                                    bg-white/15
                                                                    text-white
                                                                    backdrop-blur-md
                                                                    transition
                                                                    hover:bg-white/25
                                                                "
                                                            >
                                                                {isMuted ? (
                                                                    <VolumeX
                                                                        size={
                                                                            17
                                                                        }
                                                                    />
                                                                ) : (
                                                                    <Volume2
                                                                        size={
                                                                            17
                                                                        }
                                                                    />
                                                                )}
                                                            </button>

                                                            <span className="ml-1 text-[11px] text-white/80">
                                                                {formatTime(
                                                                    progress
                                                                )}
                                                                {" / "}
                                                                {formatTime(
                                                                    duration
                                                                )}
                                                            </span>

                                                            <button
                                                                onClick={(
                                                                    e
                                                                ) => {
                                                                    e.stopPropagation();

                                                                    toggleFullscreen(
                                                                        video
                                                                    );
                                                                }}
                                                                className="
                                                                    ml-auto
                                                                    flex
                                                                    h-9 w-9
                                                                    items-center
                                                                    justify-center
                                                                    rounded-full
                                                                    bg-white/15
                                                                    text-white
                                                                    backdrop-blur-md
                                                                    transition
                                                                    hover:bg-white/25
                                                                "
                                                            >
                                                                <Maximize
                                                                    size={
                                                                        17
                                                                    }
                                                                />
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                {/* THUMBNAIL */}

                                                <img
                                                    src={getImageUrl(
                                                        video.thumbnailUrl
                                                    )}
                                                    alt={
                                                        video.title ||
                                                        "Music video"
                                                    }
                                                    className="
                                                        h-full
                                                        w-full
                                                        object-cover
                                                        transition
                                                        duration-700
                                                        group-hover:scale-105
                                                    "
                                                    loading="lazy"
                                                />

                                                {/* OVERLAY */}

                                                <div
                                                    className="
                                                        absolute inset-0
                                                        bg-gradient-to-t
                                                        from-black/90
                                                        via-black/20
                                                        to-black/10
                                                    "
                                                />

                                                {/* BADGE */}

                                                <div className="absolute left-3 top-3">
                                                    <span
                                                        className="
                                                            rounded-full
                                                            border
                                                            bg-black/50
                                                            px-3 py-1.5
                                                            text-[10px]
                                                            font-semibold
                                                            text-white
                                                            backdrop-blur-md
                                                        "
                                                        style={{
                                                            borderColor:
                                                                "var(--theme-border)",
                                                        }}
                                                    >
                                                        MUSIC VIDEO
                                                    </span>
                                                </div>

                                                {/* PLAY */}

                                                <button
                                                    onClick={(
                                                        e
                                                    ) => {
                                                        e.stopPropagation();

                                                        handlePlayVideo(
                                                            video
                                                        );
                                                    }}
                                                    className="
                                                        absolute
                                                        inset-0
                                                        m-auto
                                                        flex
                                                        h-16 w-16
                                                        items-center
                                                        justify-center
                                                        rounded-full
                                                        shadow-2xl
                                                        transition
                                                        duration-300
                                                        hover:scale-110
                                                    "
                                                    style={{
                                                        backgroundColor:
                                                            "var(--theme)",
                                                        color:
                                                            "white",
                                                        boxShadow:
                                                            "0 0 35px var(--theme-glow)",
                                                    }}
                                                >
                                                    <Play
                                                        size={
                                                            27
                                                        }
                                                        fill="currentColor"
                                                        className="ml-1"
                                                    />
                                                </button>

                                                {/* WATCH NOW */}

                                                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                                                    <div>
                                                        <p className="text-sm font-semibold text-white">
                                                            Watch
                                                            now
                                                        </p>

                                                        <p className="text-[11px] text-white/60">
                                                            Tap to
                                                            play
                                                            video
                                                        </p>
                                                    </div>

                                                    <div
                                                        className="
                                                            rounded-full
                                                            border
                                                            px-3 py-1.5
                                                            text-[10px]
                                                            text-white
                                                            backdrop-blur-md
                                                        "
                                                        style={{
                                                            background:
                                                                "var(--theme-soft)",
                                                            borderColor:
                                                                "var(--theme-border)",
                                                        }}
                                                    >
                                                        HD
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    {/* VIDEO INFO */}

                                    <div className="mt-3 px-1">
                                        <h3
                                            className="
                                                truncate
                                                text-sm
                                                font-semibold
                                                sm:text-base
                                            "
                                            style={{
                                                color:
                                                    "var(--theme-light)",
                                            }}
                                        >
                                            {video.title ||
                                                "Untitled Video"}
                                        </h3>

                                        <p className="mt-1 truncate text-xs text-gray-500">
                                            {video.artist ||
                                                video.description ||
                                                "Music video"}
                                        </p>
                                    </div>
                                </div>
                            );
                        }
                    )}
                </div>
            </section>
        );
    };

    // ==================================================
    // SONG SECTION
    // ==================================================

    const renderSection = ({
        title,
        subtitle,
        songs,
        icon,
    }) => {
        if (!songs?.length) return null;

        const songGroups = Array.from(
            {
                length: Math.ceil(
                    songs.length / 5
                ),
            },
            (_, index) =>
                songs.slice(
                    index * 5,
                    index * 5 + 5
                )
        );

        return (
            <section className="mb-14">
                {/* HEADER */}

                <div className="mb-5 flex items-end justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                        {/* ICON */}

                        <div
                            className="
                                relative
                                flex h-11 w-11
                                shrink-0
                                items-center
                                justify-center
                                overflow-hidden
                                rounded-2xl
                                border
                                shadow-lg
                            "
                            style={{
                                borderColor:
                                    "var(--theme-border)",
                                background:
                                    "var(--theme-soft)",
                                boxShadow:
                                    "0 8px 25px var(--theme-glow)",
                            }}
                        >
                            <div className="absolute inset-0 bg-white/[0.03]" />

                            <div
                                className="relative"
                                style={{
                                    color:
                                        "var(--theme)",
                                }}
                            >
                                {icon}
                            </div>
                        </div>

                        {/* TITLE */}

                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h2 className="truncate text-lg font-black tracking-tight text-white sm:text-xl">
                                    {title}
                                </h2>

                                <span
                                    className="
                                        hidden
                                        rounded-full
                                        border
                                        px-2 py-0.5
                                        text-[10px]
                                        font-medium
                                        sm:inline-block
                                    "
                                    style={{
                                        borderColor:
                                            "var(--theme-border)",
                                        background:
                                            "var(--theme-soft)",
                                        color:
                                            "var(--theme-light)",
                                    }}
                                >
                                    {songs.length}
                                </span>
                            </div>

                            {subtitle && (
                                <p className="mt-1 truncate text-xs text-zinc-500 sm:text-sm">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* COUNT */}

                    <div
                        className="
                            hidden
                            shrink-0
                            items-center
                            gap-1.5
                            rounded-full
                            border
                            px-3 py-1.5
                            text-xs
                            sm:flex
                        "
                        style={{
                            borderColor:
                                "var(--theme-border)",
                            background:
                                "var(--theme-soft)",
                            color:
                                "var(--theme-light)",
                        }}
                    >
                        <span>
                            {songs.length} songs
                        </span>

                        <ChevronRight size={14} />
                    </div>
                </div>

                {/* SONG GROUPS */}

                <div className="space-y-6">
                    {songGroups.map(
                        (
                            group,
                            groupIndex
                        ) => (
                            <div
                                key={groupIndex}
                                className="space-y-5"
                            >
                                {/* SONG SCROLLER */}

                                <div
                                    className="
                                        flex
                                        gap-3
                                        overflow-x-auto
                                        pb-1
                                        pr-4
                                        scrollbar-hide
                                        overscroll-x-contain
                                        snap-x
                                        snap-mandatory
                                    "
                                >
                                    {group.map(
                                        (song) => (
                                            <LazySongCard
                                                key={
                                                    song._id
                                                }
                                                song={
                                                    song
                                                }
                                                playlist={
                                                    songs
                                                }
                                                className="
                                                    w-[42%]
                                                    shrink-0
                                                    snap-start
                                                "
                                            />
                                        )
                                    )}
                                </div>

                                {/* POSTER */}

                                {homeData.posters.length >
                                    0 &&
                                    groupIndex <
                                    songGroups.length -
                                    1 && (
                                        <div
                                            className="
                                                group
                                                relative
                                                overflow-hidden
                                                rounded-3xl
                                                border
                                                bg-zinc-900
                                                shadow-2xl
                                            "
                                            style={{
                                                borderColor:
                                                    "var(--theme-border)",
                                                boxShadow:
                                                    "0 15px 50px var(--theme-glow)",
                                            }}
                                        >
                                            <button
                                                onClick={() =>
                                                    handlePosterClick(
                                                        homeData
                                                            .posters[
                                                        groupIndex %
                                                        homeData
                                                            .posters
                                                            .length
                                                        ]
                                                    )
                                                }
                                                className="relative block w-full overflow-hidden text-left"
                                            >
                                                <div className="aspect-[16/6.5] overflow-hidden">
                                                    <img
                                                        src={getImageUrl(
                                                            homeData
                                                                .posters[
                                                                groupIndex %
                                                                homeData
                                                                    .posters
                                                                    .length
                                                            ]
                                                                .imageUrl
                                                        )}
                                                        alt={
                                                            homeData
                                                                .posters[
                                                                groupIndex %
                                                                homeData
                                                                    .posters
                                                                    .length
                                                            ]
                                                                .title ||
                                                            "Featured"
                                                        }
                                                        className="
                                                            h-full
                                                            w-full
                                                            object-cover
                                                            transition
                                                            duration-700
                                                            ease-out
                                                            group-hover:scale-105
                                                        "
                                                    />
                                                </div>

                                                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />

                                                <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-transparent" />

                                                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
                                                    {homeData
                                                        .posters[
                                                        groupIndex %
                                                        homeData
                                                            .posters
                                                            .length
                                                    ]
                                                        .title && (
                                                            <h3 className="line-clamp-1 text-base font-black tracking-tight text-white drop-shadow-lg sm:text-xl">
                                                                {
                                                                    homeData
                                                                        .posters[
                                                                        groupIndex %
                                                                        homeData
                                                                            .posters
                                                                            .length
                                                                    ]
                                                                        .title
                                                                }
                                                            </h3>
                                                        )}

                                                    {homeData
                                                        .posters[
                                                        groupIndex %
                                                        homeData
                                                            .posters
                                                            .length
                                                    ]
                                                        .subtitle && (
                                                            <p className="mt-1 line-clamp-2 max-w-xl text-xs text-zinc-300 drop-shadow sm:text-sm">
                                                                {
                                                                    homeData
                                                                        .posters[
                                                                        groupIndex %
                                                                        homeData
                                                                            .posters
                                                                            .length
                                                                    ]
                                                                        .subtitle
                                                                }
                                                            </p>
                                                        )}
                                                </div>
                                            </button>

                                            <div
                                                className="
                                                    pointer-events-none
                                                    absolute inset-0
                                                    rounded-3xl
                                                    ring-1
                                                    ring-inset
                                                    ring-white/5
                                                "
                                            />
                                        </div>
                                    )}
                            </div>
                        )
                    )}
                </div>
            </section>
        );
    };

    // ==================================================
    // ALL SONGS
    // ==================================================

    const renderAllSongs = () => {
        if (allSongsLoading) {
            return (
                <section className="mb-14">
                    <div className="mb-5 flex items-center gap-3">
                        <div
                            className="
                                flex h-11 w-11
                                items-center justify-center
                                rounded-2xl
                                border
                            "
                            style={{
                                borderColor:
                                    "var(--theme-border)",
                                background:
                                    "var(--theme-soft)",
                            }}
                        >
                            <Music2
                                size={19}
                                style={{
                                    color:
                                        "var(--theme)",
                                }}
                            />
                        </div>

                        <div>
                            <h2 className="text-lg font-black text-white sm:text-xl">
                                All Songs
                            </h2>

                            <p className="mt-1 text-xs text-zinc-500 sm:text-sm">
                                Loading all music...
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                        {Array.from({
                            length: 6,
                        }).map((_, index) => (
                            <div
                                key={index}
                                className="
                                    overflow-hidden
                                    rounded-2xl
                                    border
                                    bg-zinc-900
                                "
                                style={{
                                    borderColor:
                                        "var(--theme-border)",
                                }}
                            >
                                <div className="aspect-square animate-pulse bg-zinc-800" />

                                <div className="space-y-2 p-3">
                                    <div className="h-4 animate-pulse rounded bg-zinc-800" />

                                    <div className="h-3 w-2/3 animate-pulse rounded bg-zinc-800" />

                                    <div
                                        className="h-9 animate-pulse rounded-lg"
                                        style={{
                                            backgroundColor:
                                                "var(--theme-soft)",
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            );
        }

        if (allSongsError) {
            return (
                <section className="mb-14">
                    <div
                        className="
                            rounded-2xl
                            border
                            p-6
                            text-center
                        "
                        style={{
                            borderColor:
                                "rgba(239,68,68,.2)",
                            background:
                                "rgba(239,68,68,.05)",
                        }}
                    >
                        <Music2
                            size={28}
                            className="mx-auto text-red-400"
                        />

                        <p className="mt-3 text-sm text-red-300">
                            {allSongsError}
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                window.location.reload()
                            }
                            className="
                                mt-4
                                rounded-lg
                                bg-white
                                px-4 py-2
                                text-sm
                                font-semibold
                                text-black
                            "
                        >
                            Try again
                        </button>
                    </div>
                </section>
            );
        }

        if (!allSongs.length) {
            return null;
        }

        return (
            <section className="mb-14">
                {/* HEADER */}

                <div className="mb-5 flex items-end justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <div
                            className="
                                relative
                                flex h-11 w-11
                                shrink-0
                                items-center
                                justify-center
                                overflow-hidden
                                rounded-2xl
                                border
                                shadow-lg
                            "
                            style={{
                                borderColor:
                                    "var(--theme-border)",
                                background:
                                    "var(--theme-soft)",
                                boxShadow:
                                    "0 8px 25px var(--theme-glow)",
                            }}
                        >
                            <Music2
                                size={19}
                                style={{
                                    color:
                                        "var(--theme)",
                                }}
                            />
                        </div>

                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h2 className="truncate text-lg font-black tracking-tight text-white sm:text-xl">
                                    All Songs
                                </h2>

                                <span
                                    className="
                                        hidden
                                        rounded-full
                                        border
                                        px-2 py-0.5
                                        text-[10px]
                                        font-medium
                                        sm:inline-block
                                    "
                                    style={{
                                        borderColor:
                                            "var(--theme-border)",
                                        background:
                                            "var(--theme-soft)",
                                        color:
                                            "var(--theme-light)",
                                    }}
                                >
                                    {allSongs.length}
                                </span>
                            </div>

                            <p className="mt-1 truncate text-xs text-zinc-500 sm:text-sm">
                                All music on the platform
                            </p>
                        </div>
                    </div>

                    <div
                        className="
                            hidden
                            shrink-0
                            items-center
                            gap-1.5
                            rounded-full
                            border
                            px-3 py-1.5
                            text-xs
                            sm:flex
                        "
                        style={{
                            borderColor:
                                "var(--theme-border)",
                            background:
                                "var(--theme-soft)",
                            color:
                                "var(--theme-light)",
                        }}
                    >
                        <span>
                            {allSongs.length} songs
                        </span>

                        <ChevronRight size={14} />
                    </div>
                </div>

                {/* ALL SONG GRID */}

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {allSongs.map(
                        (song) => (
                            <LazySongCard
                                key={song._id}
                                song={song}
                                playlist={allSongs}
                            />
                        )
                    )}
                </div>
            </section>
        );
    };

    // ==================================================
    // LOADING
    // ==================================================

    if (loading) {
        return (
            <main className="min-h-screen bg-black px-4 py-6 text-white sm:px-6">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-8">
                        <div
                            className="
                                h-8 w-48
                                animate-pulse
                                rounded-lg
                            "
                            style={{
                                backgroundColor:
                                    "var(--theme-soft)",
                            }}
                        />

                        <div className="mt-3 h-4 w-72 animate-pulse rounded bg-zinc-900" />
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                        {Array.from({
                            length: 6,
                        }).map((_, index) => (
                            <div
                                key={index}
                                className="
                                    overflow-hidden
                                    rounded-2xl
                                    border
                                    bg-zinc-900
                                "
                                style={{
                                    borderColor:
                                        "var(--theme-border)",
                                }}
                            >
                                <div className="aspect-square animate-pulse bg-zinc-800" />

                                <div className="space-y-2 p-3">
                                    <div className="h-4 animate-pulse rounded bg-zinc-800" />

                                    <div className="h-3 w-2/3 animate-pulse rounded bg-zinc-800" />

                                    <div
                                        className="h-9 animate-pulse rounded-lg"
                                        style={{
                                            backgroundColor:
                                                "var(--theme-soft)",
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        );
    }

    // ==================================================
    // ERROR
    // ==================================================

    if (error) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-black px-4 text-white">
                <div className="w-full max-w-md rounded-2xl border border-red-500/20 bg-zinc-900 p-6 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-red-400">
                        <Music2 size={26} />
                    </div>

                    <h2 className="mt-4 text-lg font-semibold">
                        Something went wrong
                    </h2>

                    <p className="mt-2 text-sm text-zinc-500">
                        {error}
                    </p>

                    <button
                        onClick={() =>
                            window.location.reload()
                        }
                        className="
                            mt-5
                            rounded-lg
                            px-5 py-2.5
                            text-sm
                            font-semibold
                            text-white
                        "
                        style={{
                            backgroundColor:
                                "var(--theme)",
                            boxShadow:
                                "0 0 25px var(--theme-glow)",
                        }}
                    >
                        Try again
                    </button>
                </div>
            </main>
        );
    }

    // ==================================================
    // MAIN
    // ==================================================

    return (
        <main className="min-h-screen bg-black text-white">
            <div className="mx-auto max-w-7xl px-4 py-6 pb-32 sm:px-6 lg:px-8">
                {/* ==================================================
                    PAGE HEADER
                   ================================================== */}

                <header
                    className="
                        group
                        relative
                        mb-8
                        h-[190px]
                        overflow-hidden
                        rounded-3xl
                        border
                        bg-zinc-950
                        bg-cover
                        bg-center
                        shadow-2xl
                        sm:h-[210px]
                    "
                    style={{
                        backgroundImage:
                            "url('https://static.vecteezy.com/system/resources/previews/037/044/052/non_2x/ai-generated-studio-shot-of-black-headphones-over-music-note-explosion-background-with-empty-space-for-text-photo.jpg')",
                        borderColor:
                            "var(--theme-border)",
                        boxShadow:
                            "0 20px 60px var(--theme-glow)",
                    }}
                >
                    {/* IMAGE OVERLAY */}

                    <div className="absolute inset-0 bg-black/25" />

                    {/* LEFT DARKNESS */}

                    <div
                        className="
                            absolute inset-0
                            bg-gradient-to-r
                            from-black/90
                            via-black/55
                            to-transparent
                        "
                    />

                    {/* BOTTOM SHADOW */}

                    <div
                        className="
                            absolute inset-x-0
                            bottom-0 h-20
                            bg-gradient-to-t
                            from-black/50
                            to-transparent
                        "
                    />

                    {/* THEME GLOW */}

                    <div
                        className="
                            absolute
                            -right-20
                            -top-20
                            h-52 w-52
                            rounded-full
                            blur-3xl
                        "
                        style={{
                            background:
                                "var(--theme-glow)",
                        }}
                    />

                    {/* CONTENT */}

                    <div
                        className="
                            relative z-10
                            flex h-full
                            items-center
                            px-5 py-5
                            sm:px-8
                        "
                    >
                        <div className="max-w-xl">
                            {/* LABEL */}

                            <div className="mb-2 flex items-center gap-2">
                                <span
                                    className="
                                        flex h-6 w-6
                                        items-center justify-center
                                        rounded-full
                                        border
                                        text-xs
                                        backdrop-blur-md
                                    "
                                    style={{
                                        background:
                                            "var(--theme-soft)",
                                        borderColor:
                                            "var(--theme-border)",
                                    }}
                                >
                                    🎧
                                </span>

                                <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-zinc-300">
                                    Your Music Space
                                </p>
                            </div>

                            {/* TITLE */}

                            <h1 className="text-2xl font-black leading-tight tracking-tight text-white sm:text-4xl">
                                Discover

                                <span
                                    className="
                                        ml-2
                                        bg-gradient-to-r
                                        from-white
                                        via-zinc-200
                                        to-zinc-500
                                        bg-clip-text
                                        text-transparent
                                    "
                                >
                                    Your Sound 🎧
                                </span>
                            </h1>

                            {/* DESCRIPTION */}

                            <p className="mt-1.5 max-w-md text-xs leading-5 text-zinc-300 sm:text-sm">
                                Discover trending tracks,
                                fresh releases and music
                                made for your mood.
                            </p>

                            {/* SLIDER INDICATOR */}

                            <div className="mt-3 flex items-center gap-1.5">
                                <span
                                    className="
                                        h-1.5 w-7
                                        rounded-full
                                    "
                                    style={{
                                        backgroundColor:
                                            "var(--theme)",
                                    }}
                                />

                                <span className="h-1.5 w-1.5 rounded-full bg-white/40" />

                                <span className="h-1.5 w-1.5 rounded-full bg-white/40" />

                                <span className="h-1.5 w-1.5 rounded-full bg-white/40" />

                                <span
                                    className="ml-2 text-[9px]"
                                    style={{
                                        color:
                                            "var(--theme-light)",
                                    }}
                                >
                                    01
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT EDGE SHINE */}

                    <div
                        className="
                            pointer-events-none
                            absolute inset-y-0 right-0
                            w-1/3
                            bg-gradient-to-l
                            from-white/[0.06]
                            to-transparent
                        "
                    />
                </header>

                {/* ==================================================
                    PUBLIC SONG STATUSES
                   ================================================== */}

                <section className="mb-10">

                    {/* HEADER */}

                    <div className="mb-5 flex items-center justify-between gap-3">

                        <div className="flex items-center gap-3">

                            <div
                                className="flex h-11 w-11 items-center justify-center rounded-2xl border shadow-lg"
                                style={{
                                    background: "var(--theme-soft)",
                                    borderColor: "var(--theme-border)",
                                    boxShadow: "0 0 25px var(--theme-glow)",
                                }}
                            >
                                <Music2
                                    size={21}
                                    style={{ color: "var(--theme)" }}
                                />
                            </div>

                            <div>
                                <h2 className="text-lg font-black text-white sm:text-xl">
                                    Song Status
                                </h2>

                                <p className="mt-1 text-xs text-zinc-500">
                                    Share your favourite music · 24 hours
                                </p>
                            </div>

                        </div>

                        {/* ADD STATUS */}

                        <button
                            onClick={handleAddStatus}
                            disabled={isLoggedIn && !canAddStatus}
                            className="
    flex shrink-0 items-center justify-center gap-2
    rounded-xl border px-4 py-2.5
    text-xs font-bold text-white
    transition-all duration-300 ease-out
    hover:scale-105 hover:brightness-110
    active:scale-95
    disabled:cursor-not-allowed
    disabled:opacity-40
    disabled:scale-100
    disabled:brightness-75
    disabled:hover:scale-100
    disabled:hover:brightness-75
"
                            style={{
                                borderColor: "var(--theme-border)",
                                background: "var(--theme-soft)",
                            }}
                        >
                            <CirclePlus size={16} />

                            {!isLoggedIn
                                ? "Add Status"
                                : canAddStatus
                                    ? `Add (${myActiveStatuses.length}/3)`
                                    : "Limit Reached"}
                        </button>

                    </div>

                    {/* STATUS LIMIT */}

                    {isLoggedIn && (
                        <div className="mb-4 flex items-center gap-2">

                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-800">
                                <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                        width: `${(myActiveStatuses.length / 3) * 100}%`,
                                        backgroundColor: "var(--theme)",
                                    }}
                                />
                            </div>

                            <span className="text-[10px] font-semibold text-zinc-500">
                                {myActiveStatuses.length}/3 active
                            </span>

                        </div>
                    )}

                    {/* LOADING */}

                    {statusLoading ? (

                        <div className="flex gap-3 overflow-hidden">

                            {[1, 2, 3, 4].map((n) => (
                                <div
                                    key={n}
                                    className="h-40 min-w-[130px] animate-pulse rounded-2xl border border-white/5 bg-zinc-900"
                                />
                            ))}

                        </div>

                    ) : songStatuses.length === 0 ? (

                        /* EMPTY STATE */

                        <div
                            className="rounded-3xl border border-dashed px-5 py-9 text-center"
                            style={{
                                borderColor: "var(--theme-border)",
                                background: "var(--theme-soft)",
                            }}
                        >

                            <div
                                className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border"
                                style={{
                                    borderColor: "var(--theme-border)",
                                    background: "rgba(255,255,255,0.04)",
                                }}
                            >
                                <Music2
                                    size={25}
                                    style={{ color: "var(--theme)" }}
                                />
                            </div>

                            <h3 className="mt-4 text-sm font-bold text-white">
                                No active song statuses
                            </h3>

                            <p className="mt-1 text-xs text-zinc-500">
                                Be the first to share a 50-second music moment.
                            </p>

                        </div>

                    ) : (

                        /* STATUS CARDS */


                                <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide">

                                    {songStatuses.map((status) => {
                                        const ownerName =
                                            status.username ||
                                            status.user?.username ||
                                            "Music Lover";

                                        const note = status.note || "";

                                        const avatar =
                                            status.profilePicture ||
                                            status.user?.profilePicture;

                                        const owner = isMyStatus(status);

                                        const remaining = status.expiresAt
                                            ? Math.max(
                                                0,
                                                Math.ceil(
                                                    (new Date(status.expiresAt).getTime() -
                                                        Date.now()) / 3600000
                                                )
                                            )
                                            : 24;

                                        const isPlaying = playingStatusId === status._id;

                                        const isLiked = (status.likes || []).some(
                                            (like) =>
                                                like._id === user?._id ||
                                                like._id === user?.id
                                        );

                                        return (
                                            <div
                                                key={status._id}
                                                className="
                    group relative flex h-[215px] w-[158px]
                    min-w-[158px] shrink-0 flex-col
                    overflow-hidden rounded-[26px]
                    border border-white/10
                    bg-gradient-to-b from-zinc-800 via-zinc-900 to-black
                    p-3 shadow-xl shadow-black/30
                    transition-all duration-300
                    hover:-translate-y-1 hover:border-white/25
                    hover:shadow-lg
                "
                                            >
                                                {/* BACKGROUND GLOW */}

                                                <div
                                                    className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-20 blur-3xl"
                                                    style={{ background: "var(--theme)" }}
                                                />

                                                <div
                                                    className="pointer-events-none absolute -bottom-10 -left-8 h-24 w-24 rounded-full opacity-10 blur-3xl"
                                                    style={{ background: "var(--theme)" }}
                                                />

                                                {/* TOP ROW */}

                                                <div className="relative z-10 flex items-center justify-between">

                                                    {status.mood ? (
                                                        <div className="
                            flex max-w-[105px] items-center gap-1
                            rounded-full border border-white/10
                            bg-white/10 px-2 py-1
                        ">
                                                            <span className="text-xs">
                                                                {status.moodEmoji || "😊"}
                                                            </span>

                                                            <span className="truncate text-[9px] font-semibold text-zinc-200">
                                                                {status.mood}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">
                                                            <Music2 size={11} className="inline mr-1" />
                                                            Song Status
                                                        </span>
                                                    )}

                                                    {owner && (
                                                        <button
                                                            type="button"
                                                            onClick={() => deleteSongStatus(status._id)}
                                                            title="Delete status"
                                                            className="
                                flex h-7 w-7 items-center justify-center
                                rounded-full bg-black/50 text-zinc-400
                                transition hover:bg-red-500/20 hover:text-red-400
                            "
                                                        >
                                                            <Trash2 size={13} />
                                                        </button>
                                                    )}
                                                </div>

                                                {/* NOTE */}

                                                <div className="relative z-10 mt-2 flex min-h-[34px] items-center justify-center">
                                                    {note.trim() ? (
                                                        <p className="
                            line-clamp-2 w-full break-words
                            text-center text-[10px] font-medium
                            leading-relaxed text-zinc-200
                        ">
                                                            "{note}"
                                                        </p>
                                                    ) : (
                                                        <p className="text-[9px] text-zinc-600">
                                                            Sharing music vibes 🎵
                                                        </p>
                                                    )}
                                                </div>

                                                {/* AVATAR */}

                                                <div className="relative z-10 mt-2 flex flex-1 flex-col items-center justify-center">

                                                    <div
                                                        className="
                            relative h-[68px] w-[68px] rounded-full
                            p-[3px] transition-transform duration-300
                            group-hover:scale-105
                        "
                                                        style={{
                                                            background: "var(--theme)",
                                                            boxShadow: "0 0 22px var(--theme-glow)",
                                                        }}
                                                    >
                                                        <div className="h-full w-full overflow-hidden rounded-full border-[3px] border-zinc-950 bg-zinc-800">

                                                            {avatar ? (
                                                                <img
                                                                    src={getImageUrl(avatar)}
                                                                    alt={ownerName}
                                                                    className="h-full w-full object-cover"
                                                                />
                                                            ) : (
                                                                <div className="flex h-full w-full items-center justify-center">
                                                                    <Music2 size={25} className="text-zinc-400" />
                                                                </div>
                                                            )}

                                                        </div>
                                                    </div>

                                                    <p className="mt-2 w-full truncate text-center text-xs font-extrabold text-white">
                                                        {ownerName}
                                                    </p>

                                                    {owner && (
                                                        <span
                                                            className="mt-1 rounded-full px-2 py-0.5 text-[8px] font-extrabold tracking-wider"
                                                            style={{
                                                                color: "var(--theme-light)",
                                                                background: "var(--theme-soft)",
                                                            }}
                                                        >
                                                            YOUR STATUS
                                                        </span>
                                                    )}
                                                </div>

                                                {/* BOTTOM ACTIONS */}

                                                <div className="relative z-10 mt-2 flex items-center justify-between">

                                                    {/* LIKE */}

                                                    <div className="flex items-center gap-1.5">

                                                        <button
                                                            type="button"
                                                            disabled={likingStatusId === status._id}
                                                            onClick={() => handleStatusLike(status._id)}
                                                            className="
                                flex h-8 items-center gap-1.5
                                rounded-full border border-white/10
                                bg-white/5 px-2.5 text-[10px]
                                font-bold text-white transition
                                hover:border-pink-400/30
                                hover:bg-pink-500/10
                                disabled:opacity-50
                            "
                                                        >
                                                            <Heart
                                                                size={14}
                                                                fill={isLiked ? "#ec4899" : "none"}
                                                                className={isLiked ? "text-pink-500" : "text-zinc-400"}
                                                            />

                                                            {(status.likes || []).length}
                                                        </button>

                                                        {(status.likes || []).length > 0 && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setShowLikers(
                                                                        showLikers === status._id
                                                                            ? null
                                                                            : status._id
                                                                    )
                                                                }
                                                                className="flex items-center"
                                                                title="See who liked"
                                                            >
                                                                {(status.likes || [])
                                                                    .slice(0, 2)
                                                                    .map((like) => (
                                                                        <div
                                                                            key={like._id}
                                                                            className="
                                                -ml-1.5 h-6 w-6
                                                overflow-hidden rounded-full
                                                border-2 border-zinc-900
                                                bg-zinc-700 first:ml-0
                                            "
                                                                        >
                                                                            {like.profilePicture ? (
                                                                                <img
                                                                                    src={getImageUrl(like.profilePicture)}
                                                                                    alt={like.username}
                                                                                    className="h-full w-full object-cover"
                                                                                />
                                                                            ) : (
                                                                                <div className="flex h-full w-full items-center justify-center text-[9px] text-white">
                                                                                    {like.username?.[0]?.toUpperCase() || "U"}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    ))}
                                                            </button>
                                                        )}

                                                    </div>

                                                    {/* PLAY */}

                                                    <button
                                                        type="button"
                                                        onClick={() => toggleStatusPlayback(status)}
                                                        className="
                            flex h-10 w-10 items-center justify-center
                            rounded-full text-black shadow-lg
                            transition duration-300
                            hover:scale-110 active:scale-90
                        "
                                                        style={{
                                                            backgroundColor: "var(--theme)",
                                                            boxShadow: "0 0 18px var(--theme-glow)",
                                                        }}
                                                        title={isPlaying ? "Pause" : "Play status"}
                                                    >
                                                        {isPlaying ? (
                                                            <Pause size={17} fill="currentColor" />
                                                        ) : (
                                                            <Play size={17} fill="currentColor" className="ml-0.5" />
                                                        )}
                                                    </button>

                                                </div>

                                                {/* LIKERS POPUP */}

                                                {showLikers === status._id && (
                                                    <div className="
                        absolute inset-x-2 bottom-12 z-30
                        rounded-xl border border-white/10
                        bg-zinc-950/95 p-2 shadow-2xl backdrop-blur-xl
                    ">
                                                        <div className="mb-2 flex items-center justify-between">
                                                            <span className="text-[10px] font-bold text-white">
                                                                Liked by
                                                            </span>

                                                            <button
                                                                type="button"
                                                                onClick={() => setShowLikers(null)}
                                                                className="text-xs text-zinc-400 hover:text-white"
                                                            >
                                                                ✕
                                                            </button>
                                                        </div>

                                                        <div className="max-h-24 space-y-2 overflow-y-auto">
                                                            {(status.likes || []).map((like) => (
                                                                <div
                                                                    key={like._id}
                                                                    className="flex items-center gap-2"
                                                                >
                                                                    <div className="h-6 w-6 shrink-0 overflow-hidden rounded-full bg-zinc-800">
                                                                        {like.profilePicture ? (
                                                                            <img
                                                                                src={getImageUrl(like.profilePicture)}
                                                                                alt={like.username}
                                                                                className="h-full w-full object-cover"
                                                                            />
                                                                        ) : (
                                                                            <div className="flex h-full items-center justify-center text-[9px] text-white">
                                                                                {like.username?.[0]?.toUpperCase() || "U"}
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    <span className="truncate text-[10px] text-zinc-300">
                                                                        {like.username || "Music Lover"}
                                                                    </span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* EXPIRY */}

                                                <div className="relative z-10 mt-2 flex items-center justify-center gap-1 text-[9px] text-zinc-500">
                                                    <Clock3 size={10} />
                                                    Expires in {remaining}h
                                                </div>

                                                {/* AUDIO */}

                                                <audio
                                                    ref={(element) => {
                                                        if (element) {
                                                            statusAudioRefs.current[status._id] = element;
                                                        }
                                                    }}
                                                    src={status.audioUrl}
                                                    preload="none"
                                                    onEnded={() => setPlayingStatusId(null)}
                                                    onPause={() =>
                                                        setPlayingStatusId((current) =>
                                                            current === status._id ? null : current
                                                        )
                                                    }
                                                />

                                            </div>
                                        );
                                    })}

                                </div>


                    )}

                </section>




                <button
                    onClick={() => navigate("/reel-upload")}
                    className="   mb-5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 px-5 py-3 font-bold text-white"
                >
                    + Upload Reel
                </button>




                <button
                    onClick={() => navigate("/reel")}
                    className="  mb-4 group relative w-full overflow-hidden rounded-2xl border border-pink-400/20 bg-gradient-to-br from-[#251044] via-[#54145f] to-[#a21caf] p-5 text-left shadow-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-pink-500/30 active:scale-[0.98]"
                >
                    {/* Background effects */}
                    <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-pink-400/20 blur-3xl" />

                    <div className="relative flex items-center gap-4">

                        {/* Reel Icon */}
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-3xl shadow-lg backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
                            🎬
                        </div>

                        {/* Text */}
                        <div className="min-w-0 flex-1">
                            <div className="mb-1 flex items-center gap-2">
                                <h3 className="text-xl font-extrabold text-white">
                                    Shorts Reel
                                </h3>
                                <span className="rounded-full bg-pink-400/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-pink-200">
                                    New
                                </span>
                            </div>

                            <p className="text-sm text-purple-100">
                                Discover short songs. Swipe & enjoy!
                            </p>

                            <div className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-white">
                                Explore Reels
                                <span className="transition-transform group-hover:translate-x-1">
                                    →
                                </span>
                            </div>
                        </div>

                        {/* Play Icon */}
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-purple-700 shadow-lg">
                            ▶
                        </div>
                    </div>
                </button>


              
<button
    onClick={() => navigate("/interact")}
    className="group relative w-full overflow-hidden rounded-2xl border border-pink-400/30 bg-gradient-to-br from-pink-500/20 via-purple-600/20 to-indigo-600/20 p-5 text-left shadow-lg shadow-pink-500/10 transition-all duration-300 hover:-translate-y-1 hover:border-pink-400/60 hover:shadow-xl hover:shadow-pink-500/20 active:scale-[0.98]"
>
    {/* Background Glow */}
    <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-pink-500/20 blur-3xl transition-all duration-500 group-hover:bg-pink-500/40" />

    <div className="relative flex items-center gap-4">

        {/* Icon */}
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-pink-300/20 bg-gradient-to-br from-pink-500 to-purple-600 shadow-lg shadow-pink-500/30 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
            <Heart
                size={30}
                fill="white"
                className="text-white"
            />

            <span className="absolute -right-1 -top-1 flex h-5 w-5 animate-pulse items-center justify-center rounded-full bg-white text-[10px] font-black text-pink-600">
                !
            </span>
        </div>


                     

        {/* Content */}
        <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2">
                <h3 className="text-lg font-extrabold text-white">
                    Interact
                </h3>

                <span className="rounded-full border border-pink-300/20 bg-pink-400/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-pink-200">
                    Explore
                </span>
            </div>

            <p className="text-xs leading-relaxed text-zinc-300">
                Discover everyone's song status and connect through music ❤️
            </p>

            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-purple-700 shadow-md transition-all duration-300 group-hover:gap-3">
                Explore Now
                <span className="text-sm">→</span>
            </div>
        </div>

        {/* Arrow */}
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white transition-all duration-300 group-hover:translate-x-1 group-hover:bg-pink-500">
            →
        </div>
    </div>
</button>



                {/* ==================================================
    MUSIC DICE PARTY
   ================================================== */}

                <button
                    onClick={() => navigate("/music-dice-party")}
                    className="
        group relative mb-8 mt-5
        w-full overflow-hidden rounded-3xl
        border border-purple-500/30
        bg-gradient-to-r from-purple-950 via-zinc-950 to-pink-950
        p-5 text-left shadow-xl
        transition duration-300
        hover:scale-[1.01] hover:border-purple-400/60
        active:scale-[0.98]
    "
                >
                    <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-purple-500/20 blur-3xl" />

                    <div className="relative z-10 flex items-center gap-4">

                        <div className="
            flex h-16 w-16 shrink-0
            items-center justify-center
            rounded-2xl border border-purple-400/30
            bg-purple-500/20 text-4xl
            shadow-lg
        ">
                            🎲
                        </div>

                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                                <h2 className="text-lg font-black text-white sm:text-xl">
                                    Music Dice Party
                                </h2>

                                <span className="
                    rounded-full bg-green-500/15
                    px-2 py-1 text-[9px]
                    font-bold text-green-400
                ">
                                    LIVE GAME
                                </span>
                            </div>

                            <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
                                Roll the dice, earn points and beat your friends!
                            </p>

                            <p className="mt-2 text-xs font-bold text-purple-300">
                                Play Now →
                            </p>
                        </div>

                        <ChevronRight
                            size={24}
                            className="shrink-0 text-purple-300 transition group-hover:translate-x-1"
                        />
                    </div>
                </button>



                {/* ==================================================
                    TOP FEATURED POSTERS
                   ================================================== */}

                {homeData.posters.length > 0 && (
                    <section className="mb-10">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2
                                    className="text-lg font-bold sm:text-xl"
                                    style={{
                                        color:
                                            "var(--theme-light)",
                                    }}
                                >
                                    Featured
                                </h2>

                                <p className="mt-1 text-xs text-zinc-500 sm:text-sm">
                                    Discover something new
                                </p>
                            </div>

                            <Sparkles
                                size={20}
                                style={{
                                    color:
                                        "var(--theme)",
                                }}
                            />
                        </div>

                        <div className="flex snap-x gap-4 overflow-x-auto pb-2 scrollbar-hide">
                            {homeData.posters.map(
                                (poster) => (
                                    <button
                                        key={poster._id}
                                        onClick={() =>
                                            handlePosterClick(
                                                poster
                                            )
                                        }
                                        className="
                                            group
                                            relative
                                            min-w-[85%]
                                            snap-start
                                            overflow-hidden
                                            rounded-2xl
                                            border
                                            bg-zinc-900
                                            text-left
                                            shadow-xl
                                            shadow-black/20
                                            sm:min-w-[55%]
                                            md:min-w-[42%]
                                            lg:min-w-[32%]
                                        "
                                        style={{
                                            borderColor:
                                                "var(--theme-border)",
                                        }}
                                    >
                                        <div className="aspect-[16/7] overflow-hidden">
                                            <img
                                                src={getImageUrl(
                                                    poster.imageUrl
                                                )}
                                                alt={
                                                    poster.title ||
                                                    "Featured"
                                                }
                                                className="
                                                    h-full
                                                    w-full
                                                    object-cover
                                                    transition
                                                    duration-700
                                                    group-hover:scale-105
                                                "
                                            />
                                        </div>

                                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                                        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                                            {poster.title && (
                                                <h3 className="text-base font-black tracking-tight sm:text-lg">
                                                    {poster.title}
                                                </h3>
                                            )}

                                            {poster.subtitle && (
                                                <p className="mt-1 line-clamp-2 text-xs text-zinc-300 sm:text-sm">
                                                    {poster.subtitle}
                                                </p>
                                            )}
                                        </div>
                                    </button>
                                )
                            )}
                        </div>
                    </section>
                )}

                {/* ==================================================
                    VIDEO HIGHLIGHTS
                   ================================================== */}

                {renderVideoPosters()}

                {/* ==================================================
                    FEATURED SONGS
                   ================================================== */}

                {renderSection({
                    title: "Featured Songs",
                    subtitle:
                        "Hand-picked music for you",
                    songs: homeData.featured,
                    icon: (
                        <Sparkles
                            size={19}
                        />
                    ),
                })}

                {/* ==================================================
                    TRENDING
                   ================================================== */}

                {renderSection({
                    title: "Trending Now",
                    subtitle:
                        "Popular songs right now",
                    songs: homeData.trending,
                    icon: (
                        <Flame
                            size={19}
                        />
                    ),
                })}

                {/* ==================================================
                    NEW RELEASES
                   ================================================== */}

                {renderSection({
                    title: "New Releases",
                    subtitle:
                        "Recently added to Music",
                    songs:
                        homeData.newReleases,
                    icon: (
                        <Music2
                            size={19}
                        />
                    ),
                })}

                {/* ==================================================
                    ALL SONGS
                   ================================================== */}

                {renderAllSongs()}

                {/* ==================================================
                    EMPTY STATE
                   ================================================== */}

                {!homeData.featured.length &&
                    !homeData.trending.length &&
                    !homeData.newReleases.length &&
                    !homeData.posters.length &&
                    !homeData.videoPosters.length &&
                    !allSongs.length &&
                    !allSongsLoading && (
                        <div className="flex min-h-[45vh] flex-col items-center justify-center text-center">
                            <div
                                className="
                                    flex h-20 w-20
                                    items-center justify-center
                                    rounded-3xl
                                    border
                                    bg-zinc-900
                                "
                                style={{
                                    borderColor:
                                        "var(--theme-border)",
                                    boxShadow:
                                        "0 0 30px var(--theme-glow)",
                                }}
                            >
                                <Music2
                                    size={34}
                                    style={{
                                        color:
                                            "var(--theme)",
                                    }}
                                />
                            </div>

                            <h2 className="mt-5 text-lg font-semibold">
                                No music yet
                            </h2>

                            <p className="mt-2 max-w-sm text-sm text-zinc-500">
                                Songs will appear here
                                when they are added to
                                the platform.
                            </p>
                        </div>
                    )}
            </div>
        </main>
    );
}

export default Home;