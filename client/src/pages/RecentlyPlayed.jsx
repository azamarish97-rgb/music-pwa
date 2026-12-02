import { useEffect, useState } from "react";

import {
    Clock3,
    Play,
    ArrowLeft,
} from "lucide-react";

import {
    useNavigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import { useMusic } from "../context/MusicContext";

function RecentlyPlayed() {
    const navigate = useNavigate();

    const { token } = useAuth();

    const { playSong } = useMusic();

    const [songs, setSongs] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const fetchRecentlyPlayed =
        async () => {
            try {
                const response =
                    await fetch(
                        "https://music-pwa-production.up.railway.app/api/songs/recently-played",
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
                        "Failed to load recently played"
                    );
                }

                setSongs(
                    Array.isArray(data)
                        ? data
                        : data.songs || []
                );

            } catch (error) {
                console.error(
                    "Recently played error:",
                    error
                );
            } finally {
                setLoading(false);
            }
        };

    useEffect(() => {
        if (token) {
            fetchRecentlyPlayed();
        }
    }, [token]);

    if (loading) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center px-4">
                <p className="text-gray-400">
                    Loading recently played... 🎵
                </p>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-4xl px-4 py-6 pb-28 md:px-8 md:py-10">

            {/* Header */}

            <div className="mb-8">

                <button
                    onClick={() =>
                        navigate("/library")
                    }
                    className="mb-5 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />

                    Back to Library
                </button>

                <div className="flex items-center gap-3">

                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900">
                        <Clock3 size={23} />
                    </div>

                    <div>

                        <h1 className="text-3xl font-bold md:text-4xl">
                            Recently Played
                        </h1>

                        <p className="mt-1 text-sm text-gray-400">
                            Your recently played music.
                        </p>

                    </div>

                </div>

            </div>

            {/* Empty */}

            {songs.length === 0 && (
                <div className="rounded-2xl border border-white/10 bg-zinc-950 p-8 text-center">

                    <Clock3
                        size={42}
                        className="mx-auto text-gray-600"
                    />

                    <h2 className="mt-4 text-lg font-semibold">
                        Nothing here yet
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                        Start listening to songs and they will appear here.
                    </p>

                    <button
                        onClick={() =>
                            navigate("/")
                        }
                        className="mt-5 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-gray-200"
                    >
                        Discover Music
                    </button>

                </div>
            )}

            {/* Songs */}

            {songs.length > 0 && (
                <div className="space-y-3">

                    {songs.map((song) => (

                        <div
                            key={song._id}
                            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-950 p-3"
                        >

                            {/* Cover */}

                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-zinc-800">

                                {song.coverUrl ? (
                                    <img
                                        src={
                                            song.coverUrl.startsWith(
                                                "http"
                                            )
                                                ? song.coverUrl
                                                : `https://music-pwa-production.up.railway.app${song.coverUrl}`
                                        }
                                        alt={
                                            song.title
                                        }
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center">
                                        🎵
                                    </div>
                                )}

                            </div>

                            {/* Info */}

                            <div className="min-w-0 flex-1">

                                <h2 className="truncate font-semibold">
                                    {song.title}
                                </h2>

                                <p className="truncate text-sm text-gray-400">
                                    {song.artist}
                                </p>

                                <p className="truncate text-xs text-gray-600">
                                    {song.album ||
                                        "Unknown Album"}
                                </p>

                            </div>

                            {/* Play */}

                            <button
                                onClick={() =>
                                    playSong(song)
                                }
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-black transition hover:scale-105"
                                title="Play"
                            >
                                <Play
                                    size={17}
                                    fill="currentColor"
                                />
                            </button>

                        </div>

                    ))}

                </div>
            )}

        </div>
    );
}

export default RecentlyPlayed;