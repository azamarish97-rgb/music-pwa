import { useEffect, useState } from "react";

import {
    Heart,
    Play,
    ArrowLeft,
    Clock3,
    ListMusic,
} from "lucide-react";

import {
    useNavigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import { useMusic } from "../context/MusicContext";

function Library() {
    const navigate = useNavigate();

    const { token } = useAuth();

    const { playSong } = useMusic();

    const [songs, setSongs] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const fetchLikedSongs = async () => {
        try {
            const response =
                await fetch(
                    "https://music-pwa-production.up.railway.app/api/songs/liked",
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
                    "Failed to load liked songs"
                );
            }

            setSongs(
                Array.isArray(data)
                    ? data
                    : data.songs || []
            );

        } catch (error) {
            console.error(
                "Liked songs error:",
                error
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token) {
            fetchLikedSongs();
        }
    }, [token]);

    if (loading) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center px-4">
                <p className="text-gray-400">
                    Loading your library... 🎵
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
                        navigate("/")
                    }
                    className="mb-5 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />

                    Back
                </button>

                <div className="flex items-center gap-3">

                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900">
                        <Heart
                            size={23}
                            fill="currentColor"
                        />
                    </div>

                    <div>

                        <h1 className="text-3xl font-bold md:text-4xl">
                            Liked Songs
                        </h1>

                        <button
                            onClick={() =>
                                navigate("/recently-played")
                            }
                            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-zinc-900 font-medium transition hover:bg-zinc-800"
                        >
                            <Clock3 size={19} />

                            Recently Played
                        </button>

                        <button
                            onClick={() =>
                                navigate("/playlists")
                            }
                            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-zinc-900 font-medium transition hover:bg-zinc-800"
                        >
                            <ListMusic size={19} />
                            My Playlists
                        </button>

                        <p className="mt-1 text-sm text-gray-400">
                            Songs you liked.
                        </p>

                    </div>

                </div>

            </div>

            {/* Empty */}

            {songs.length === 0 && (
                <div className="rounded-2xl border border-white/10 bg-zinc-950 p-8 text-center">

                    <Heart
                        size={42}
                        className="mx-auto text-gray-600"
                    />

                    <h2 className="mt-4 text-lg font-semibold">
                        No liked songs yet
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                        Tap the ❤️ button on a song to add it here.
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

export default Library;