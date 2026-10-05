import { useEffect, useState } from "react";

import {
    Music,
    Trash2,
    Play,
    ArrowLeft,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useMusic } from "../context/MusicContext";

import API_URL from "../api/api";

function MySongs() {
    const navigate = useNavigate();

    const { token } = useAuth();
    const { playSong } = useMusic();

    const [songs, setSongs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState(null);

    // ===============================
    // FETCH MY SONGS
    // ===============================

    const fetchMySongs = async () => {
        try {
            setLoading(true);

            const response = await fetch(
                `${API_URL}/api/user/my-songs`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to load songs"
                );
            }

            setSongs(
                Array.isArray(data)
                    ? data
                    : Array.isArray(data.songs)
                        ? data.songs
                        : []
            );
        } catch (error) {
            console.error(
                "My songs error:",
                error
            );
        } finally {
            setLoading(false);
        }
    };

    // ===============================
    // LOAD
    // ===============================

    useEffect(() => {
        if (!token) {
            setLoading(false);
            return;
        }

        fetchMySongs();
    }, [token]);

    // ===============================
    // DELETE SONG
    // ===============================

    const handleDelete = async (songId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this song?"
        );

        if (!confirmed) {
            return;
        }

        setDeletingId(songId);

        try {
            const response = await fetch(
                `${API_URL}/api/songs/${songId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Delete failed"
                );
            }

            // Remove deleted song immediately
            setSongs((currentSongs) =>
                currentSongs.filter(
                    (song) =>
                        song._id !== songId
                )
            );
        } catch (error) {
            console.error(
                "Delete song error:",
                error
            );

            window.alert(
                error.message ||
                "Failed to delete song."
            );
        } finally {
            setDeletingId(null);
        }
    };

    // ===============================
    // IMAGE URL
    // ===============================

    const getCoverUrl = (coverUrl) => {
        if (!coverUrl) {
            return "";
        }

        if (
            coverUrl.startsWith("http://") ||
            coverUrl.startsWith("https://")
        ) {
            return coverUrl;
        }

        return `${API_URL}${coverUrl}`;
    };

    // ===============================
    // LOADING
    // ===============================

    if (loading) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center">
                <p className="text-gray-400">
                    Loading your songs... 🎵
                </p>
            </div>
        );
    }

    // ===============================
    // MAIN
    // ===============================

    return (
        <div className="mx-auto max-w-4xl px-4 py-6 pb-28 md:px-8 md:py-10">
            {/* ===============================
                HEADER
            =============================== */}

            <div className="mb-8">
                <button
                    type="button"
                    onClick={() =>
                        navigate("/profile")
                    }
                    className="mb-5 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />

                    Back to Profile
                </button>

                <h1 className="text-3xl font-bold md:text-4xl">
                    My Uploaded Songs
                </h1>

                <p className="mt-2 text-sm text-gray-400">
                    Songs uploaded by you.
                </p>
            </div>

            {/* ===============================
                NO SONGS
            =============================== */}

            {songs.length === 0 && (
                <div className="rounded-2xl border border-white/10 bg-zinc-950 p-8 text-center">
                    <Music
                        size={42}
                        className="mx-auto text-gray-600"
                    />

                    <h2 className="mt-4 text-lg font-semibold">
                        No uploaded songs
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                        Upload your first song
                        to see it here.
                    </p>

                    <button
                        type="button"
                        onClick={() =>
                            navigate("/upload")
                        }
                        className="mt-5 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-gray-200"
                    >
                        Upload Song
                    </button>
                </div>
            )}

            {/* ===============================
                SONG LIST
            =============================== */}

            {songs.length > 0 && (
                <div className="space-y-4">
                    {songs.map((song) => (
                        <div
                            key={song._id}
                            className="rounded-2xl border border-white/10 bg-zinc-950 p-4"
                        >
                            <div className="flex items-center gap-4">
                                {/* ===============================
                                    COVER
                                =============================== */}

                                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-zinc-800">
                                    {song.coverUrl ? (
                                        <img
                                            src={getCoverUrl(
                                                song.coverUrl
                                            )}
                                            alt={
                                                song.title ||
                                                "Song cover"
                                            }
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-2xl">
                                            🎵
                                        </div>
                                    )}
                                </div>

                                {/* ===============================
                                    SONG INFO
                                =============================== */}

                                <div className="min-w-0 flex-1">
                                    <h2 className="truncate font-semibold">
                                        {song.title ||
                                            "Untitled Song"}
                                    </h2>

                                    <p className="truncate text-sm text-gray-400">
                                        {song.artist ||
                                            "Unknown Artist"}
                                    </p>

                                    <p className="truncate text-xs text-gray-500">
                                        {song.album ||
                                            "Unknown Album"}
                                    </p>

                                    <p className="mt-1 text-xs text-gray-600">
                                        Uploaded by{" "}
                                        <span className="text-gray-400">
                                            {song
                                                .uploadedBy
                                                ?.username ||
                                                "You"}
                                        </span>
                                    </p>
                                </div>

                                {/* ===============================
                                    PLAY BUTTON
                                =============================== */}

                                <button
                                    type="button"
                                    onClick={() =>
                                        playSong(song)
                                    }
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-black transition hover:scale-105"
                                    title="Play"
                                    aria-label={`Play ${song.title ||
                                        "song"
                                        }`}
                                >
                                    <Play
                                        size={17}
                                        fill="currentColor"
                                    />
                                </button>

                                {/* ===============================
                                    DELETE BUTTON
                                =============================== */}

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleDelete(
                                            song._id
                                        )
                                    }
                                    disabled={
                                        deletingId ===
                                        song._id
                                    }
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10 text-red-400 transition hover:bg-red-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                                    title="Delete song"
                                    aria-label={`Delete ${song.title ||
                                        "song"
                                        }`}
                                >
                                    {deletingId ===
                                        song._id ? (
                                        <span className="text-xs">
                                            ...
                                        </span>
                                    ) : (
                                        <Trash2
                                            size={18}
                                        />
                                    )}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default MySongs;