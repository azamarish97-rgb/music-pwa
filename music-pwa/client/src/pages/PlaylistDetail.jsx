import {
    ListMusic,
    Play,
    Trash2,
    ArrowLeft,
} from "lucide-react";

import {
    useEffect,
    useState,
} from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import { useMusic } from "../context/MusicContext";

function PlaylistDetail() {

    const navigate = useNavigate();

    const { playlistId } =
        useParams();

    const { token } =
        useAuth();

    const {
        playSong,
    } = useMusic();


    const [playlist, setPlaylist] =
        useState(null);

    const [loading, setLoading] =
        useState(true);


    // ===============================
    // FETCH PLAYLIST
    // ===============================

    const fetchPlaylist = async () => {

        try {

            const response =
                await fetch(
                    `https://music-pwa-production.up.railway.app/api/playlists/${playlistId}`,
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
                    "Failed to load playlist"
                );

            }

            setPlaylist(
                data.playlist || data
            );

        } catch (error) {

            console.error(
                "Playlist detail error:",
                error
            );

        } finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        if (token && playlistId) {
            fetchPlaylist();
        }

    }, [
        token,
        playlistId,
    ]);


    // ===============================
    // REMOVE SONG
    // ===============================

    const handleRemove = async (
        songId
    ) => {

        try {

            const response =
                await fetch(
                    `https://music-pwa-production.up.railway.app/api/playlists/${playlistId}/songs/${songId}`,
                    {
                        method: "DELETE",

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
                    "Failed to remove song"
                );

            }

            setPlaylist(
                (current) => {

                    if (!current) {
                        return current;
                    }

                    return {
                        ...current,

                        songs:
                            current.songs.filter(
                                (song) =>
                                    song._id !==
                                    songId
                            ),
                    };

                }
            );

        } catch (error) {

            console.error(
                "Remove song error:",
                error
            );

            alert(
                error.message ||
                "Failed to remove song."
            );

        }

    };


    if (loading) {

        return (
            <div className="flex min-h-[70vh] items-center justify-center px-4">
                <p className="text-gray-400">
                    Loading playlist... 🎵
                </p>
            </div>
        );

    }


    if (!playlist) {

        return (
            <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">

                <ListMusic
                    size={42}
                    className="text-gray-600"
                />

                <h2 className="mt-4 text-lg font-semibold">
                    Playlist not found
                </h2>

                <button
                    onClick={() =>
                        navigate(
                            "/playlists"
                        )
                    }
                    className="mt-5 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black"
                >
                    Back to Playlists
                </button>

            </div>
        );

    }


    const songs =
        playlist.songs || [];


    return (
        <div className="mx-auto max-w-4xl px-4 py-6 pb-28 md:px-8 md:py-10">

            {/* HEADER */}

            <div className="mb-8">

                <button
                    onClick={() =>
                        navigate(
                            "/playlists"
                        )
                    }
                    className="mb-5 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />
                    Back to Playlists
                </button>


                <div className="flex items-center gap-4">

                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-zinc-900">
                        <ListMusic
                            size={34}
                            className="text-gray-500"
                        />
                    </div>


                    <div className="min-w-0">

                        <h1 className="truncate text-2xl font-bold md:text-4xl">
                            {playlist.name}
                        </h1>

                        <p className="mt-1 text-sm text-gray-400">
                            {songs.length}{" "}
                            {songs.length === 1
                                ? "song"
                                : "songs"}
                        </p>

                        {playlist.description && (

                            <p className="mt-2 line-clamp-2 text-sm text-gray-500">
                                {
                                    playlist.description
                                }
                            </p>

                        )}

                    </div>

                </div>

            </div>


            {/* EMPTY */}

            {songs.length === 0 && (

                <div className="rounded-2xl border border-white/10 bg-zinc-950 p-8 text-center">

                    <ListMusic
                        size={42}
                        className="mx-auto text-gray-600"
                    />

                    <h2 className="mt-4 text-lg font-semibold">
                        Playlist is empty
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                        Add songs from the Home or Search page.
                    </p>

                    <button
                        onClick={() =>
                            navigate("/")
                        }
                        className="mt-5 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black"
                    >
                        Discover Music
                    </button>

                </div>

            )}


            {/* SONGS */}

            {songs.length > 0 && (

                <div className="space-y-3">

                    {songs.map(
                        (song) => (

                            <div
                                key={
                                    song._id
                                }
                                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-950 p-3"
                            >

                                {/* COVER */}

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


                                {/* INFO */}

                                <div className="min-w-0 flex-1">

                                    <h2 className="truncate font-semibold">
                                        {
                                            song.title
                                        }
                                    </h2>

                                    <p className="truncate text-sm text-gray-400">
                                        {
                                            song.artist
                                        }
                                    </p>

                                    <p className="truncate text-xs text-gray-600">
                                        {
                                            song.album ||
                                            "Unknown Album"
                                        }
                                    </p>

                                </div>


                                {/* PLAY */}

                                <button
                                    onClick={() =>
                                        playSong(
                                            song
                                        )
                                    }
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-black transition hover:scale-105"
                                    title="Play"
                                >
                                    <Play
                                        size={17}
                                        fill="currentColor"
                                    />
                                </button>


                                {/* REMOVE */}

                                <button
                                    onClick={() =>
                                        handleRemove(
                                            song._id
                                        )
                                    }
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-gray-400 transition hover:bg-red-500/10 hover:text-red-400"
                                    title="Remove from playlist"
                                >
                                    <Trash2
                                        size={18}
                                    />
                                </button>

                            </div>

                        )
                    )}

                </div>

            )}

        </div>
    );
}

export default PlaylistDetail;
