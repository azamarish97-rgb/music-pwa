import { useEffect, useState } from "react";

import {
    Play,
    Pause,
    Heart,
    ListPlus,
    ListMusic,
    X,
    Music2,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { useMusic } from "../context/MusicContext";

import { useAuth } from "../context/AuthContext";

import API_URL from "../api/api";

function SongCard({
    song,
    playlist = [],
    className = "",
}) {
    const navigate = useNavigate();

    const {
        currentSong,
        isPlaying,
        playSong,
        playPlaylist,
        addToQueue,
    } = useMusic();

    const { token, isLoggedIn } = useAuth();

    const [liked, setLiked] = useState(false);
    const [likeLoading, setLikeLoading] =
        useState(false);

    const [playlists, setPlaylists] =
        useState([]);

    const [showPlaylistModal, setShowPlaylistModal] =
        useState(false);

    const [playlistLoading, setPlaylistLoading] =
        useState(false);

    const getImageUrl = (url) => {
        if (!url) {
            return "";
        }

        if (
            url.startsWith("http://") ||
            url.startsWith("https://")
        ) {
            return url;
        }

        return `${API_URL}${url}`;
    };

    const isCurrentSong =
        currentSong?._id === song?._id;

    /* =========================================================
       PLAY SONG
    ========================================================= */

    const handlePlay = async () => {
        if (playlist.length > 0) {
            const songIndex = playlist.findIndex(
                (item) => item._id === song._id
            );

            if (songIndex !== -1) {
                await playPlaylist(
                    playlist,
                    songIndex
                );

                return;
            }
        }

        await playSong(song);
    };

    /* =========================================================
       LOAD LIKE STATUS
    ========================================================= */

    useEffect(() => {
        if (
            !isLoggedIn ||
            !token ||
            !song?._id
        ) {
            return;
        }

        const loadLikeStatus = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/api/songs/${song._id}/like-status`,
                    {
                        headers: {
                            Authorization:
                                `Bearer ${token}`,
                        },
                    }
                );

                if (!response.ok) {
                    return;
                }

                const data =
                    await response.json();

                setLiked(
                    Boolean(data.liked)
                );
            } catch (error) {
                console.error(
                    "Like status error:",
                    error
                );
            }
        };

        loadLikeStatus();
    }, [
        song?._id,
        token,
        isLoggedIn,
    ]);

    /* =========================================================
       LIKE
    ========================================================= */

    const handleLike = async () => {
        if (!isLoggedIn || !token) {
            navigate("/login");
            return;
        }

        if (likeLoading) {
            return;
        }

        try {
            setLikeLoading(true);

            const response = await fetch(
                `${API_URL}/api/songs/${song._id}/like`,
                {
                    method: "POST",
                    headers: {
                        Authorization:
                            `Bearer ${token}`,
                    },
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to like song"
                );
            }

            setLiked(
                Boolean(data.liked)
            );
        } catch (error) {
            console.error(
                "Like error:",
                error
            );
        } finally {
            setLikeLoading(false);
        }
    };

    /* =========================================================
       PLAYLIST MODAL
    ========================================================= */

    const openPlaylistModal = async () => {
        if (!isLoggedIn || !token) {
            navigate("/login");
            return;
        }

        try {
            setPlaylistLoading(true);

            const response = await fetch(
                `${API_URL}/api/playlists`,
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`,
                    },
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to load playlists"
                );
            }

            setPlaylists(
                Array.isArray(data)
                    ? data
                    : data.playlists || []
            );

            setShowPlaylistModal(true);
        } catch (error) {
            console.error(
                "Playlist load error:",
                error
            );
        } finally {
            setPlaylistLoading(false);
        }
    };

    /* =========================================================
       ADD TO PLAYLIST
    ========================================================= */

    const addToPlaylist = async (
        playlistId
    ) => {
        try {
            const response = await fetch(
                `${API_URL}/api/playlists/${playlistId}/songs/${song._id}`,
                {
                    method: "POST",
                    headers: {
                        Authorization:
                            `Bearer ${token}`,
                    },
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to add song"
                );
            }

            setShowPlaylistModal(false);

            alert(
                "Song added to playlist ✅"
            );
        } catch (error) {
            console.error(
                "Add playlist error:",
                error
            );

            alert(
                error.message ||
                "Failed to add song"
            );
        }
    };

    /* =========================================================
       QUEUE
    ========================================================= */

    const handleAddToQueue = () => {
        addToQueue(song);
    };

    /* =========================================================
       ARTIST
    ========================================================= */

    const openArtist = () => {
        if (!song.artist) {
            return;
        }

        navigate(
            `/artist/${encodeURIComponent(
                song.artist
            )}`
        );
    };

    /* =========================================================
       ALBUM
    ========================================================= */

    const openAlbum = () => {
        if (!song.album) {
            return;
        }

        navigate(
            `/album/${encodeURIComponent(
                song.album
            )}`
        );
    };

    /* =========================================================
       GENRE
    ========================================================= */

    const openGenre = () => {
        if (!song.genre) {
            return;
        }

        navigate(
            `/genre/${encodeURIComponent(
                song.genre
            )}`
        );
    };

    const imageUrl = getImageUrl(
        song.coverUrl
    );

    return (
        <>
            {/* =================================================
                SONG CARD
            ================================================= */}

            <div
                className={`
                    group
                    relative
                    overflow-hidden
                    rounded-2xl
                    border
                    ${isCurrentSong
                        ? "bg-zinc-800/90"
                        : "border-white/10 bg-zinc-900/90"
                    }
                    shadow-xl
                    transition-all
                    duration-300
                    hover:-translate-y-1
                    hover:border-white/20
                    hover:bg-zinc-800
                    hover:shadow-2xl
                    ${className}
                `}
                style={
                    isCurrentSong
                        ? {
                            borderColor:
                                "var(--theme)",
                            boxShadow:
                                "0 0 25px var(--theme-glow)",
                        }
                        : {}
                }
            >
                {/* CURRENT SONG BADGE */}

                {isCurrentSong && (
                    <div
                        className="
                            absolute
                            left-3
                            top-3
                            z-20
                            flex
                            items-center
                            gap-1.5
                            rounded-full
                            border
                            px-2.5
                            py-1
                            text-[10px]
                            font-medium
                            text-white
                            backdrop-blur-md
                        "
                        style={{
                            backgroundColor:
                                "rgba(0,0,0,0.72)",
                            borderColor:
                                "var(--theme-border)",
                        }}
                    >
                        <span
                            className={`
                                h-1.5
                                w-1.5
                                rounded-full
                                ${isPlaying
                                    ? "animate-pulse"
                                    : "bg-zinc-500"
                                }
                            `}
                            style={
                                isPlaying
                                    ? {
                                        backgroundColor:
                                            "var(--theme)",
                                    }
                                    : {}
                            }
                        />

                        {isPlaying
                            ? "Playing"
                            : "Paused"}
                    </div>
                )}

                {/* =================================================
                    COVER IMAGE
                ================================================= */}

                <div className="relative aspect-square overflow-hidden bg-zinc-800">
                    {imageUrl ? (
                        <img
                            src={imageUrl}
                            alt={
                                song.title ||
                                "Song"
                            }
                            className="
                                h-full
                                w-full
                                object-cover
                                transition
                                duration-500
                                group-hover:scale-105
                            "
                            onError={(
                                event
                            ) => {
                                event.currentTarget.style.display =
                                    "none";

                                event.currentTarget.parentElement
                                    ?.querySelector(
                                        ".image-fallback"
                                    )
                                    ?.classList.remove(
                                        "hidden"
                                    );
                            }}
                        />
                    ) : null}

                    <div
                        className={`
                            image-fallback
                            absolute
                            inset-0
                            flex
                            items-center
                            justify-center
                            ${imageUrl
                                ? "hidden"
                                : ""
                            }
                        `}
                    >
                        <Music2
                            size={52}
                            className="text-zinc-600"
                        />
                    </div>

                    <div
                        className="
                            pointer-events-none
                            absolute
                            inset-0
                            bg-gradient-to-t
                            from-black/70
                            via-transparent
                            to-black/10
                            opacity-60
                            transition
                            duration-300
                            group-hover:opacity-90
                        "
                    />

                    <div
                        className="
                            absolute
                            bottom-3
                            left-3
                            flex
                            h-8
                            w-8
                            items-center
                            justify-center
                            rounded-full
                            border
                            bg-black/50
                            text-white/80
                            backdrop-blur-md
                        "
                        style={{
                            borderColor:
                                "var(--theme-border)",
                        }}
                    >
                        <Music2 size={15} />
                    </div>
                </div>

                {/* =================================================
                    DETAILS
                ================================================= */}

                <div className="p-3">
                    <h3
                        className="
                            truncate
                            text-sm
                            font-bold
                            tracking-tight
                            text-white
                        "
                        title={song.title}
                    >
                        {song.title}
                    </h3>

                    {/* ARTIST */}

                    {song.artist && (
                        <button
                            onClick={
                                openArtist
                            }
                            className="
                                mt-0.5
                                block
                                max-w-full
                                truncate
                                text-left
                                text-[10px]
                                text-zinc-400
                                transition
                                hover:text-white
                            "
                            title={
                                song.artist
                            }
                        >
                            {song.artist}
                        </button>
                    )}

                    {/* ALBUM + GENRE */}

                    <div className="mt-1.5 flex items-center gap-1 overflow-hidden">
                        {song.album && (
                            <button
                                onClick={
                                    openAlbum
                                }
                                className="
                                    max-w-[55%]
                                    truncate
                                    rounded-md
                                    border
                                    bg-white/5
                                    px-1.5
                                    py-0.5
                                    text-[9px]
                                    text-zinc-400
                                    transition
                                    hover:bg-white/10
                                    hover:text-white
                                "
                                style={{
                                    borderColor:
                                        "var(--theme-border)",
                                }}
                                title={
                                    song.album
                                }
                            >
                                {
                                    song.album
                                }
                            </button>
                        )}

                        {song.genre && (
                            <button
                                onClick={
                                    openGenre
                                }
                                className="
                                    max-w-[45%]
                                    truncate
                                    rounded-md
                                    border
                                    bg-white/5
                                    px-1.5
                                    py-0.5
                                    text-[9px]
                                    text-zinc-500
                                    transition
                                    hover:bg-white/10
                                    hover:text-white
                                "
                                style={{
                                    borderColor:
                                        "var(--theme-border)",
                                }}
                                title={
                                    song.genre
                                }
                            >
                                {
                                    song.genre
                                }
                            </button>
                        )}
                    </div>

                    {/* =================================================
                        ACTION BUTTONS
                    ================================================= */}

                    <div className="mt-3 w-full overflow-x-auto scrollbar-hide">
                        <div className="flex min-w-max items-center gap-1.5">
                            {/* PLAY */}

                            <button
                                onClick={
                                    handlePlay
                                }
                                className="
                                    flex
                                    w-[112px]
                                    shrink-0
                                    items-center
                                    justify-center
                                    gap-2
                                    rounded-lg
                                    px-2
                                    py-2
                                    text-[15px]
                                    font-bold
                                    text-white
                                    shadow-lg
                                    transition-all
                                    duration-200
                                    hover:brightness-110
                                    active:scale-[0.97]
                                "
                                style={{
                                    backgroundColor:
                                        "var(--theme)",
                                    boxShadow:
                                        "0 8px 25px var(--theme-glow)",
                                }}
                            >
                                {isCurrentSong &&
                                    isPlaying ? (
                                    <>
                                        <Pause
                                            size={
                                                15
                                            }
                                            fill="currentColor"
                                        />

                                        Pause
                                    </>
                                ) : (
                                    <>
                                        <Play
                                            size={
                                                15
                                            }
                                            fill="currentColor"
                                        />

                                        Play
                                    </>
                                )}
                            </button>

                            {/* LIKE */}

                            <button
                                onClick={
                                    handleLike
                                }
                                disabled={
                                    likeLoading
                                }
                                className={`
                                    flex
                                    h-10
                                    w-10
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-xl
                                    border
                                    transition-all
                                    active:scale-95
                                    ${liked
                                        ? "border-red-500/30 bg-red-500/10 text-red-500"
                                        : "border-white/10 bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
                                    }
                                `}
                                title={
                                    liked
                                        ? "Unlike"
                                        : "Like"
                                }
                            >
                                <Heart
                                    size={17}
                                    fill={
                                        liked
                                            ? "currentColor"
                                            : "none"
                                    }
                                />
                            </button>

                            {/* QUEUE */}

                            <button
                                onClick={
                                    handleAddToQueue
                                }
                                className="
                                    flex
                                    h-10
                                    w-10
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-xl
                                    border
                                    bg-white/5
                                    text-zinc-400
                                    transition-all
                                    hover:bg-white/10
                                    hover:text-white
                                    active:scale-95
                                "
                                style={{
                                    borderColor:
                                        "var(--theme-border)",
                                }}
                                title="Add to queue"
                            >
                                <ListPlus
                                    size={17}
                                />
                            </button>

                            {/* PLAYLIST */}

                            <button
                                onClick={
                                    openPlaylistModal
                                }
                                className="
                                    flex
                                    h-10
                                    w-10
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-xl
                                    border
                                    bg-white/5
                                    text-zinc-400
                                    transition-all
                                    hover:bg-white/10
                                    hover:text-white
                                    active:scale-95
                                "
                                style={{
                                    borderColor:
                                        "var(--theme-border)",
                                }}
                                title="Add to playlist"
                            >
                                <ListMusic
                                    size={17}
                                />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* =====================================================
                PLAYLIST MODAL
            ====================================================== */}

            {showPlaylistModal && (
                <div className="
                    fixed
                    inset-0
                    z-50
                    flex
                    items-center
                    justify-center
                    bg-black/70
                    p-4
                    backdrop-blur-sm
                ">
                    <div className="
                        w-full
                        max-w-md
                        overflow-hidden
                        rounded-2xl
                        border
                        bg-zinc-900
                        shadow-2xl
                    "
                        style={{
                            borderColor:
                                "var(--theme-border)",
                        }}
                    >
                        {/* MODAL HEADER */}

                        <div className="
                            flex
                            items-center
                            justify-between
                            border-b
                            border-white/10
                            px-4
                            py-4
                        ">
                            <div className="min-w-0">
                                <h2 className="font-semibold text-white">
                                    Add to playlist
                                </h2>

                                <p className="mt-1 truncate text-xs text-zinc-500">
                                    {
                                        song.title
                                    }
                                </p>
                            </div>

                            <button
                                onClick={() =>
                                    setShowPlaylistModal(
                                        false
                                    )
                                }
                                className="
                                    rounded-lg
                                    p-2
                                    text-zinc-400
                                    transition
                                    hover:bg-white/10
                                    hover:text-white
                                "
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* PLAYLISTS */}

                        <div className="
                            max-h-80
                            overflow-y-auto
                            p-3
                        ">
                            {playlistLoading ? (
                                <div className="
                                    py-10
                                    text-center
                                    text-sm
                                    text-zinc-500
                                ">
                                    Loading
                                    playlists...
                                </div>
                            ) : playlists.length ===
                                0 ? (
                                <div className="
                                    py-10
                                    text-center
                                ">
                                    <ListMusic
                                        size={36}
                                        className="
                                            mx-auto
                                            mb-3
                                            text-zinc-600
                                        "
                                    />

                                    <p className="
                                        text-sm
                                        text-zinc-400
                                    ">
                                        No playlists
                                        found
                                    </p>

                                    <p className="
                                        mt-1
                                        text-xs
                                        text-zinc-600
                                    ">
                                        Create a
                                        playlist
                                        first
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {playlists.map(
                                        (
                                            playlistItem
                                        ) => (
                                            <button
                                                key={
                                                    playlistItem._id
                                                }
                                                onClick={() =>
                                                    addToPlaylist(
                                                        playlistItem._id
                                                    )
                                                }
                                                className="
                                                    flex
                                                    w-full
                                                    items-center
                                                    gap-3
                                                    rounded-xl
                                                    border
                                                    bg-white/5
                                                    p-3
                                                    text-left
                                                    transition
                                                    hover:bg-white/10
                                                "
                                                style={{
                                                    borderColor:
                                                        "var(--theme-border)",
                                                }}
                                            >
                                                <div className="
                                                    flex
                                                    h-11
                                                    w-11
                                                    shrink-0
                                                    items-center
                                                    justify-center
                                                    overflow-hidden
                                                    rounded-lg
                                                    bg-zinc-800
                                                ">
                                                    {playlistItem.coverUrl ? (
                                                        <img
                                                            src={getImageUrl(
                                                                playlistItem.coverUrl
                                                            )}
                                                            alt={
                                                                playlistItem.name
                                                            }
                                                            className="
                                                                h-full
                                                                w-full
                                                                object-cover
                                                            "
                                                        />
                                                    ) : (
                                                        <ListMusic
                                                            size={
                                                                20
                                                            }
                                                            className="
                                                                text-zinc-500
                                                            "
                                                        />
                                                    )}
                                                </div>

                                                <div className="
                                                    min-w-0
                                                    flex-1
                                                ">
                                                    <p className="
                                                        truncate
                                                        text-sm
                                                        font-medium
                                                        text-white
                                                    ">
                                                        {
                                                            playlistItem.name
                                                        }
                                                    </p>

                                                    <p className="
                                                        mt-1
                                                        text-xs
                                                        text-zinc-500
                                                    ">
                                                        {
                                                            playlistItem
                                                                .songs
                                                                ?.length ||
                                                            0
                                                        }{" "}
                                                        songs
                                                    </p>
                                                </div>
                                            </button>
                                        )
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default SongCard;