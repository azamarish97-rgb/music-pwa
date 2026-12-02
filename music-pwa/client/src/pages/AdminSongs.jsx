import { useEffect, useState } from "react";
import {
    ArrowLeft,
    Search,
    Star,
    TrendingUp,
    Trash2,
    Play,
    Music,
    User,
    UploadCloud,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useMusic } from "../context/MusicContext";

function AdminSongs() {
    const navigate = useNavigate();

    const { user, token } = useAuth();
    const { playSong } = useMusic();

    const [songs, setSongs] = useState([]);

    const [search, setSearch] =
        useState("");

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [actionLoading, setActionLoading] =
        useState(null);

    useEffect(() => {
        if (user?.role !== "admin") {
            navigate("/", {
                replace: true,
            });

            return;
        }

        fetchSongs();
    }, [user]);

    const fetchSongs = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                "https://music-pwa-production.up.railway.app/api/admin/songs",
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to load songs"
                );
            }

            setSongs(data);
        } catch (error) {
            console.error(
                "Admin songs error:",
                error
            );

            setError(
                error.message ||
                "Failed to load songs"
            );
        } finally {
            setLoading(false);
        }
    };

    const updateSongStatus = async (
        songId,
        field,
        value
    ) => {
        try {
            setActionLoading(
                `${songId}-${field}`
            );

            const response = await fetch(
                `https://music-pwa-production.up.railway.app/api/admin/songs/${songId}/status`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type":
                            "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        [field]: value,
                    }),
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to update song"
                );
            }

            setSongs((current) =>
                current.map((song) =>
                    song._id === songId
                        ? {
                            ...song,
                            [field]:
                                value,
                        }
                        : song
                )
            );
        } catch (error) {
            console.error(
                "Song status error:",
                error
            );

            alert(
                error.message ||
                "Failed to update song"
            );
        } finally {
            setActionLoading(null);
        }
    };

    const deleteSong = async (
        songId
    ) => {
        const song = songs.find(
            (item) =>
                item._id === songId
        );

        if (!song) return;

        const confirmed =
            window.confirm(
                `Delete "${song.title}"?`
            );

        if (!confirmed) return;

        try {
            setActionLoading(
                `${songId}-delete`
            );

            const response = await fetch(
                `https://music-pwa-production.up.railway.app/api/songs/admin/${songId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to delete song"
                );
            }

            setSongs((current) =>
                current.filter(
                    (item) =>
                        item._id !== songId
                )
            );
        } catch (error) {
            console.error(
                "Delete song error:",
                error
            );

            alert(
                error.message ||
                "Failed to delete song"
            );
        } finally {
            setActionLoading(null);
        }
    };

    const filteredSongs =
        songs.filter((song) => {
            const value =
                search
                    .trim()
                    .toLowerCase();

            if (!value) {
                return true;
            }

            return (
                song.title
                    ?.toLowerCase()
                    .includes(value) ||
                song.artist
                    ?.toLowerCase()
                    .includes(value) ||
                song.album
                    ?.toLowerCase()
                    .includes(value) ||
                song.genre
                    ?.toLowerCase()
                    .includes(value)
            );
        });

    const getCoverUrl = (
        coverUrl
    ) => {
        if (!coverUrl) {
            return "";
        }

        if (
            coverUrl.startsWith(
                "http://"
            ) ||
            coverUrl.startsWith(
                "https://"
            )
        ) {
            return coverUrl;
        }

        return `https://music-pwa-production.up.railway.app${coverUrl}`;
    };

    if (user?.role !== "admin") {
        return null;
    }

    return (
        <div className="min-h-screen bg-black px-4 py-5 pb-28 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">

                {/* Header */}
                <div className="mb-6 flex items-center gap-3">
                    <button
                        onClick={() =>
                            navigate(
                                "/admin"
                            )
                        }
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 transition hover:bg-zinc-800"
                    >
                        <ArrowLeft
                            size={20}
                        />
                    </button>

                    <div className="flex-1">
                        <h1 className="text-2xl font-bold sm:text-3xl">
                            Manage Songs
                        </h1>

                        <p className="mt-1 text-sm text-zinc-500">
                            {songs.length}{" "}
                            total songs
                        </p>
                    </div>

                    <button
                        onClick={() =>
                            navigate("/admin/songs/bulk")
                        }
                        className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200"
                    >
                        <UploadCloud size={16} />
                        Bulk Upload
                    </button>
                </div>


                {/* Search */}
                <div className="mb-6">
                    <div className="relative">
                        <Search
                            size={19}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(
                                event
                            ) =>
                                setSearch(
                                    event
                                        .target
                                        .value
                                )
                            }
                            placeholder="Search songs, artists, albums..."
                            className="w-full rounded-2xl border border-white/10 bg-zinc-900 py-3.5 pl-11 pr-4 text-sm outline-none placeholder:text-zinc-600 focus:border-white/20"
                        />
                    </div>
                </div>


                {/* Loading */}
                {loading && (
                    <div className="space-y-3">
                        {Array.from({
                            length: 5,
                        }).map(
                            (_, index) => (
                                <div
                                    key={
                                        index
                                    }
                                    className="h-36 animate-pulse rounded-2xl bg-zinc-900"
                                />
                            )
                        )}
                    </div>
                )}


                {/* Error */}
                {!loading &&
                    error && (
                        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-6 text-center">
                            <p className="text-sm text-red-400">
                                {error}
                            </p>

                            <button
                                onClick={
                                    fetchSongs
                                }
                                className="mt-4 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black"
                            >
                                Try Again
                            </button>
                        </div>
                    )}


                {/* Songs */}
                {!loading &&
                    !error &&
                    filteredSongs.length ===
                    0 && (
                        <div className="rounded-2xl border border-white/10 bg-zinc-950 p-12 text-center">
                            <Music
                                size={
                                    38
                                }
                                className="mx-auto text-zinc-600"
                            />

                            <h2 className="mt-4 font-semibold">
                                No songs found
                            </h2>

                            <p className="mt-1 text-sm text-zinc-500">
                                Try another
                                search.
                            </p>
                        </div>
                    )}


                {!loading &&
                    !error &&
                    filteredSongs.length >
                    0 && (
                        <div className="space-y-3">
                            {filteredSongs.map(
                                (
                                    song
                                ) => (
                                    <div
                                        key={
                                            song._id
                                        }
                                        className="rounded-2xl border border-white/10 bg-zinc-950 p-4"
                                    >

                                        {/* Song Top */}
                                        <div className="flex gap-3">

                                            {/* Cover */}
                                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-zinc-900">
                                                {song.coverUrl ? (
                                                    <img
                                                        src={getCoverUrl(
                                                            song.coverUrl
                                                        )}
                                                        alt={
                                                            song.title
                                                        }
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center">
                                                        <Music
                                                            size={
                                                                23
                                                            }
                                                            className="text-zinc-600"
                                                        />
                                                    </div>
                                                )}
                                            </div>


                                            {/* Info */}
                                            <div className="min-w-0 flex-1">
                                                <h2 className="truncate font-semibold">
                                                    {
                                                        song.title
                                                    }
                                                </h2>

                                                <p className="mt-1 truncate text-sm text-zinc-400">
                                                    {
                                                        song.artist
                                                    }
                                                </p>

                                                <p className="mt-1 truncate text-xs text-zinc-600">
                                                    {
                                                        song.album
                                                    }{" "}
                                                    •{" "}
                                                    {
                                                        song.genre
                                                    }
                                                </p>
                                            </div>


                                            {/* Play */}
                                            <button
                                                onClick={() =>
                                                    playSong(
                                                        song
                                                    )
                                                }
                                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-black transition hover:scale-105"
                                            >
                                                <Play
                                                    size={
                                                        17
                                                    }
                                                    fill="currentColor"
                                                />
                                            </button>
                                        </div>


                                        {/* Stats */}
                                        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                                            <span className="rounded-lg bg-zinc-900 px-2.5 py-1.5">
                                                ▶{" "}
                                                {song.plays ||
                                                    0}{" "}
                                                plays
                                            </span>

                                            <span className="rounded-lg bg-zinc-900 px-2.5 py-1.5">
                                                ♥{" "}
                                                {song.likes ||
                                                    0}{" "}
                                                likes
                                            </span>

                                            <span className="flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1.5">
                                                <User
                                                    size={
                                                        12
                                                    }
                                                />

                                                {song
                                                    .uploadedBy
                                                    ?.username ||
                                                    "Unknown"}
                                            </span>
                                        </div>


                                        {/* Actions */}
                                        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">

                                            {/* Featured */}
                                            <button
                                                onClick={() =>
                                                    updateSongStatus(
                                                        song._id,
                                                        "featured",
                                                        !song.featured
                                                    )
                                                }
                                                disabled={
                                                    actionLoading ===
                                                    `${song._id}-featured`
                                                }
                                                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${song.featured
                                                        ? "bg-yellow-400 text-black"
                                                        : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
                                                    }`}
                                            >
                                                <Star
                                                    size={
                                                        15
                                                    }
                                                    fill={
                                                        song.featured
                                                            ? "currentColor"
                                                            : "none"
                                                    }
                                                />

                                                {song.featured
                                                    ? "Featured"
                                                    : "Set Featured"}
                                            </button>


                                            {/* Trending */}
                                            <button
                                                onClick={() =>
                                                    updateSongStatus(
                                                        song._id,
                                                        "trending",
                                                        !song.trending
                                                    )
                                                }
                                                disabled={
                                                    actionLoading ===
                                                    `${song._id}-trending`
                                                }
                                                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${song.trending
                                                        ? "bg-orange-500 text-black"
                                                        : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
                                                    }`}
                                            >
                                                <TrendingUp
                                                    size={
                                                        15
                                                    }
                                                />

                                                {song.trending
                                                    ? "Trending"
                                                    : "Set Trending"}
                                            </button>


                                            {/* Delete */}
                                            <button
                                                onClick={() =>
                                                    deleteSong(
                                                        song._id
                                                    )
                                                }
                                                disabled={
                                                    actionLoading ===
                                                    `${song._id}-delete`
                                                }
                                                className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-red-500/10 px-3 py-2.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/20 disabled:opacity-50 sm:col-span-1"
                                            >
                                                {actionLoading ===
                                                    `${song._id}-delete` ? (
                                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-400 border-t-transparent" />
                                                ) : (
                                                    <Trash2
                                                        size={
                                                            15
                                                        }
                                                    />
                                                )}

                                                Delete
                                            </button>

                                        </div>
                                    </div>
                                )
                            )}
                        </div>
                    )}
            </div>
        </div>
    );
}

export default AdminSongs;