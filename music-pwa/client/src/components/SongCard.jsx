
import { useEffect, useState } from "react";

import {
    Play,
    Pause,
    Heart,
    ListPlus,
    ListMusic,
    X,
    Music2,
    CirclePlus,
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

    const { token, isLoggedIn, user } = useAuth();

    const [liked, setLiked] = useState(false);
    const [likeLoading, setLikeLoading] = useState(false);

    const [playlists, setPlaylists] = useState([]);
    const [showPlaylistModal, setShowPlaylistModal] = useState(false);
    const [playlistLoading, setPlaylistLoading] = useState(false);

    // STATUS STATES
    const [myActiveStatuses, setMyActiveStatuses] = useState([]);
    const [statusLoading, setStatusLoading] = useState(true);

    const userId = user?._id || user?.id || user?.userId;

    // IMAGE URL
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

    const isCurrentSong = currentSong?._id === song?._id;

    // CHECK STATUS LIMIT
    const canAddStatus = myActiveStatuses.length < 3;

    // LOAD MY ACTIVE STATUSES
    useEffect(() => {
        if (!isLoggedIn || !token || !userId) {
            setMyActiveStatuses([]);
            setStatusLoading(false);
            return;
        }

        let cancelled = false;

        const loadMyStatuses = async () => {
            try {
                setStatusLoading(true);

                const response = await fetch(
                    `${API_URL}/api/song-status`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to load statuses"
                    );
                }

                const statuses = Array.isArray(data)
                    ? data
                    : data.statuses || [];

                const activeStatuses = statuses.filter((status) => {
                    const ownerId =
                        status.user?._id ||
                        status.user?.id ||
                        status.user ||
                        status.userId;

                    const isOwner =
                        String(ownerId) === String(userId);

                    const isActive =
                        !status.expiresAt ||
                        new Date(status.expiresAt).getTime() > Date.now();

                    return isOwner && isActive;
                });

                if (!cancelled) {
                    setMyActiveStatuses(activeStatuses);
                }

            } catch (error) {
                console.error("Status loading error:", error);
            } finally {
                if (!cancelled) {
                    setStatusLoading(false);
                }
            }
        };

        loadMyStatuses();

        return () => {
            cancelled = true;
        };

    }, [token, isLoggedIn, userId]);

    // PLAY SONG
    const handlePlay = async () => {
        if (!isLoggedIn || !token) {
            navigate("/login");
            return;
        }

        if (playlist.length > 0) {
            const songIndex = playlist.findIndex(
                (item) => item._id === song._id
            );

            if (songIndex !== -1) {
                await playPlaylist(playlist, songIndex);
                return;
            }
        }

        await playSong(song);
    };

    // ADD SONG STATUS
    const handleAddStatus = () => {
        if (!isLoggedIn || !token) {
            navigate("/login");
            return;
        }

        if (!song?._id) return;

        if (statusLoading || !canAddStatus) return;

        navigate("/song-status-upload", {
            state: {
                song: song,
            },
        });
    };

    // LOAD LIKE STATUS
    useEffect(() => {
        if (!isLoggedIn || !token || !song?._id) {
            setLiked(false);
            return;
        }

        const loadLikeStatus = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/api/songs/${song._id}/like-status`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                if (!response.ok) return;

                const data = await response.json();

                setLiked(Boolean(data.liked));

            } catch (error) {
                console.error("Like status error:", error);
            }
        };

        loadLikeStatus();

    }, [song?._id, token, isLoggedIn]);

    // LIKE SONG
    const handleLike = async () => {
        if (!isLoggedIn || !token) {
            navigate("/login");
            return;
        }

        if (likeLoading) return;

        try {
            setLikeLoading(true);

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
                throw new Error(
                    data.message || "Failed to like song"
                );
            }

            setLiked(Boolean(data.liked));

        } catch (error) {
            console.error("Like error:", error);
        } finally {
            setLikeLoading(false);
        }
    };

    // OPEN PLAYLIST MODAL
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
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to load playlists"
                );
            }

            setPlaylists(
                Array.isArray(data)
                    ? data
                    : data.playlists || []
            );

            setShowPlaylistModal(true);

        } catch (error) {
            console.error("Playlist load error:", error);
        } finally {
            setPlaylistLoading(false);
        }
    };

    // ADD SONG TO PLAYLIST
    const addToPlaylist = async (playlistId) => {
        try {
            const response = await fetch(
                `${API_URL}/api/playlists/${playlistId}/songs/${song._id}`,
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
                    data.message || "Failed to add song"
                );
            }

            setShowPlaylistModal(false);

            alert("Song added to playlist ✅");

        } catch (error) {
            console.error("Add playlist error:", error);

            alert(
                error.message || "Failed to add song"
            );
        }
    };

    // ARTIST / ALBUM / GENRE
    const openArtist = () => {
        if (song.artist) {
            navigate(
                `/artist/${encodeURIComponent(song.artist)}`
            );
        }
    };

    const openAlbum = () => {
        if (song.album) {
            navigate(
                `/album/${encodeURIComponent(song.album)}`
            );
        }
    };

    const openGenre = () => {
        if (song.genre) {
            navigate(
                `/genre/${encodeURIComponent(song.genre)}`
            );
        }
    };

    const imageUrl = getImageUrl(song.coverUrl);


    return (
        <>
            <div
                className={`group relative overflow-hidden rounded-2xl border ${isCurrentSong
                        ? "border-purple-400/50 bg-zinc-800"
                        : "border-white/10 bg-zinc-900"
                    } shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-white/20 ${className}`}
                style={
                    isCurrentSong
                        ? {
                            borderColor: "var(--theme)",
                            boxShadow: "0 0 20px var(--theme-glow)",
                        }
                        : {}
                }
            >
                {/* COVER */}
                <div className="relative aspect-square overflow-hidden bg-zinc-800">
                    {imageUrl ? (
                        <img
                            src={imageUrl}
                            alt={song.title || "Song"}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            onError={(event) => {
                                event.currentTarget.style.display = "none";
                                event.currentTarget.parentElement
                                    ?.querySelector(".image-fallback")
                                    ?.classList.remove("hidden");
                            }}
                        />
                    ) : null}

                    <div
                        className={`image-fallback absolute inset-0 flex items-center justify-center ${imageUrl ? "hidden" : ""
                            }`}
                    >
                        <Music2 size={42} className="text-zinc-600" />
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />

                    {/* PLAYING BADGE */}
                    {isCurrentSong && (
                        <div className="absolute left-2 top-2 flex items-center gap-1 rounded-full border border-white/20 bg-black/70 px-2 py-1 text-[9px] font-bold text-white backdrop-blur-md">
                            <span
                                className={`h-1.5 w-1.5 rounded-full ${isPlaying ? "animate-pulse" : "bg-zinc-400"
                                    }`}
                                style={
                                    isPlaying
                                        ? { backgroundColor: "var(--theme)" }
                                        : {}
                                }
                            />
                            {isPlaying ? "PLAYING" : "PAUSED"}
                        </div>
                    )}

                    {/* MUSIC ICON */}
                    <div className="absolute bottom-2 left-2 rounded-full bg-black/50 p-1.5 text-white/80 backdrop-blur">
                        <Music2 size={13} />
                    </div>

                    {/* PLAY BUTTON */}
                    <button
                        onClick={handlePlay}
                        className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full text-white shadow-xl transition hover:scale-110 active:scale-90"
                        style={{
                            backgroundColor: "var(--theme)",
                            boxShadow: "0 0 20px var(--theme-glow)",
                        }}
                        title={isCurrentSong && isPlaying ? "Pause" : "Play"}
                    >
                        {isCurrentSong && isPlaying ? (
                            <Pause size={18} fill="currentColor" />
                        ) : (
                            <Play size={18} fill="currentColor" className="ml-0.5" />
                        )}
                    </button>
                </div>

                {/* DETAILS */}
                <div className="p-2.5 sm:p-3">
                    <h3
                        className="truncate text-xs font-bold text-white sm:text-sm"
                        title={song.title}
                    >
                        {song.title}
                    </h3>

                    {song.artist && (
                        <button
                            onClick={openArtist}
                            className="mt-1 block max-w-full truncate text-left text-[10px] text-zinc-400 transition hover:text-white sm:text-xs"
                            title={song.artist}
                        >
                            {song.artist}
                        </button>
                    )}

                    {/* ALBUM / GENRE */}
                    {(song.album || song.genre) && (
                        <div className="mt-2 flex gap-1 overflow-hidden">
                            {song.album && (
                                <button
                                    onClick={openAlbum}
                                    title={song.album}
                                    className="max-w-[60%] truncate rounded-md border bg-white/5 px-1.5 py-1 text-[8px] text-zinc-400 hover:text-white sm:text-[9px]"
                                    style={{ borderColor: "var(--theme-border)" }}
                                >
                                    {song.album}
                                </button>
                            )}

                            {song.genre && (
                                <button
                                    onClick={openGenre}
                                    title={song.genre}
                                    className="max-w-[45%] truncate rounded-md border bg-white/5 px-1.5 py-1 text-[8px] text-zinc-400 hover:text-white sm:text-[9px]"
                                    style={{ borderColor: "var(--theme-border)" }}
                                >
                                    {song.genre}
                                </button>
                            )}
                        </div>
                    )}

                    {/* ACTION ICONS */}
                    <div className="mt-2.5 flex items-center justify-between gap-1">
                        {/* LIKE */}
                        <button
                            onClick={handleLike}
                            disabled={likeLoading}
                            className={`flex h-9 flex-1 items-center justify-center rounded-lg border transition active:scale-95 ${liked
                                    ? "border-red-500/30 bg-red-500/10 text-red-500"
                                    : "border-white/10 bg-white/5 text-zinc-400 hover:text-white"
                                }`}
                            title={liked ? "Unlike" : "Like"}
                        >
                            <Heart
                                size={16}
                                fill={liked ? "currentColor" : "none"}
                            />
                        </button>

                        {/* QUEUE */}
                        <button
                            onClick={() => addToQueue(song)}
                            className="flex h-9 flex-1 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-400 transition hover:text-white active:scale-95"
                            title="Add to queue"
                        >
                            <ListPlus size={16} />
                        </button>

                        {/* PLAYLIST */}
                        <button
                            onClick={openPlaylistModal}
                            className="flex h-9 flex-1 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-400 transition hover:text-white active:scale-95"
                            title="Add to playlist"
                        >
                            <ListMusic size={16} />
                        </button>
                    </div>

                    {/* ADD STATUS */}
                    <button
                        onClick={handleAddStatus}
                        disabled={statusLoading || !canAddStatus}
                        title={
                            !canAddStatus
                                ? "Status limit reached (3/3)"
                                : "Add Status"
                        }
                        className={`absolute left-1 top-24 z-20 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-purple-300/60 shadow-lg shadow-purple-600/50 transition-all duration-300 active:scale-90 ${!canAddStatus
                                ? "cursor-not-allowed border-zinc-600 bg-zinc-700 text-zinc-400 shadow-none"
                                : "bg-gradient-to-br from-fuchsia-500 via-purple-600 to-indigo-700 text-white hover:scale-110 hover:shadow-xl hover:shadow-purple-500/70"
                            }`}
                    >
                        <CirclePlus size={19} strokeWidth={2.5} />
                    </button>
                </div>
            </div>

            {/* PLAYLIST MODAL */}
            {showPlaylistModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
                    <div
                        className="w-full max-w-md overflow-hidden rounded-2xl border bg-zinc-900 shadow-2xl"
                        style={{ borderColor: "var(--theme-border)" }}
                    >
                        <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
                            <div className="min-w-0">
                                <h2 className="font-semibold text-white">
                                    Add to playlist
                                </h2>
                                <p className="mt-1 truncate text-xs text-zinc-500">
                                    {song.title}
                                </p>
                            </div>

                            <button
                                onClick={() => setShowPlaylistModal(false)}
                                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="max-h-80 overflow-y-auto p-3">
                            {playlistLoading ? (
                                <div className="py-10 text-center text-sm text-zinc-500">
                                    Loading playlists...
                                </div>
                            ) : playlists.length === 0 ? (
                                <div className="py-10 text-center">
                                    <ListMusic
                                        size={36}
                                        className="mx-auto mb-3 text-zinc-600"
                                    />
                                    <p className="text-sm text-zinc-400">
                                        No playlists found
                                    </p>
                                    <p className="mt-1 text-xs text-zinc-600">
                                        Create a playlist first
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {playlists.map((playlistItem) => (
                                        <button
                                            key={playlistItem._id}
                                            onClick={() =>
                                                addToPlaylist(playlistItem._id)
                                            }
                                            className="flex w-full items-center gap-3 rounded-xl border bg-white/5 p-3 text-left transition hover:bg-white/10"
                                            style={{
                                                borderColor: "var(--theme-border)",
                                            }}
                                        >
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-800">
                                                {playlistItem.coverUrl ? (
                                                    <img
                                                        src={getImageUrl(
                                                            playlistItem.coverUrl
                                                        )}
                                                        alt={playlistItem.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <ListMusic
                                                        size={20}
                                                        className="text-zinc-500"
                                                    />
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium text-white">
                                                    {playlistItem.name}
                                                </p>
                                                <p className="mt-1 text-xs text-zinc-500">
                                                    {playlistItem.songs?.length || 0} songs
                                                </p>
                                            </div>
                                        </button>
                                    ))}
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
