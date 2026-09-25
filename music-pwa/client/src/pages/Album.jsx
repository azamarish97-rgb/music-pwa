import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Play,
    Pause,
    ListPlus,
} from "lucide-react";
import { useMusic } from "../context/MusicContext";

function Album() {
    const { albumName } = useParams();
    const navigate = useNavigate();

    const {
        playSong,
        togglePlay,
        currentSong,
        isPlaying,
        addToQueue,
    } = useMusic();

    const [songs, setSongs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const API_URL = "http://localhost:5000";

    useEffect(() => {
        const fetchAlbum = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(
                    `${API_URL}/api/songs/album/${encodeURIComponent(
                        albumName
                    )}`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        "Failed to load album"
                    );
                }

                setSongs(data);
            } catch (error) {
                console.error(error);

                setError(
                    error.message ||
                    "Failed to load album"
                );
            } finally {
                setLoading(false);
            }
        };

        fetchAlbum();
    }, [albumName]);

    // ===============================
    // PLAY / PAUSE SONG
    // ===============================

    const handlePlay = async (song) => {
        const isCurrentSong =
            currentSong?._id === song._id;

        if (isCurrentSong) {
            await togglePlay();
            return;
        }

        await playSong(song);
    };

    // ===============================
    // PLAY ALL
    // ===============================

    const handlePlayAll = async () => {
        if (songs.length === 0) return;

        const firstSong = songs[0];

        const isCurrentSong =
            currentSong?._id === firstSong._id;

        if (isCurrentSong) {
            await togglePlay();
            return;
        }

        await playSong(firstSong);
    };

    return (
        <div className="min-h-screen bg-black px-4 py-5 pb-32 text-white sm:px-6 lg:px-8">

            {/* ===============================
                HEADER
            =============================== */}

            <div className="mb-6 flex items-center gap-3">
                <button
                    onClick={() => navigate(-1)}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 transition hover:bg-zinc-800"
                >
                    <ArrowLeft size={20} />
                </button>

                <div>
                    <p className="text-sm text-zinc-400">
                        Album
                    </p>

                    <h1 className="text-xl font-bold sm:text-2xl">
                        {albumName}
                    </h1>
                </div>
            </div>

            {/* ===============================
                LOADING
            =============================== */}

            {loading && (
                <div className="py-20 text-center text-zinc-400">
                    Loading album...
                </div>
            )}

            {/* ===============================
                ERROR
            =============================== */}

            {!loading && error && (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-center text-red-400">
                    {error}
                </div>
            )}

            {/* ===============================
                EMPTY
            =============================== */}

            {!loading &&
                !error &&
                songs.length === 0 && (
                    <div className="py-20 text-center text-zinc-500">
                        No songs found in this album.
                    </div>
                )}

            {/* ===============================
                ALBUM
            =============================== */}

            {!loading &&
                !error &&
                songs.length > 0 && (
                    <>
                        {/* ===============================
                            ALBUM INFO
                        =============================== */}

                        <div className="mb-6 rounded-2xl border border-white/5 bg-zinc-900 p-4 sm:p-6">
                            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

                                {/* COVER */}

                                <div className="h-32 w-32 shrink-0 overflow-hidden rounded-2xl bg-zinc-800 shadow-xl sm:h-40 sm:w-40">
                                    {songs[0].coverUrl ? (
                                        <img
                                            src={`${API_URL}${songs[0].coverUrl}`}
                                            alt={albumName}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-4xl">
                                            🎵
                                        </div>
                                    )}
                                </div>

                                {/* INFO */}

                                <div className="min-w-0">
                                    <p className="text-sm text-zinc-400">
                                        Album
                                    </p>

                                    <h2 className="mt-1 truncate text-2xl font-bold sm:text-3xl">
                                        {albumName}
                                    </h2>

                                    <p className="mt-2 text-sm text-zinc-400">
                                        {songs.length}{" "}
                                        {songs.length === 1
                                            ? "song"
                                            : "songs"}
                                    </p>

                                    {/* PLAY ALL */}

                                    <button
                                        onClick={handlePlayAll}
                                        className="mt-4 flex h-11 items-center gap-2 rounded-full bg-white px-5 font-semibold text-black transition hover:bg-zinc-200 active:scale-95"
                                    >
                                        {currentSong?._id ===
                                            songs[0]._id &&
                                            isPlaying ? (
                                            <Pause
                                                size={18}
                                                fill="currentColor"
                                            />
                                        ) : (
                                            <Play
                                                size={18}
                                                fill="currentColor"
                                            />
                                        )}

                                        {currentSong?._id ===
                                            songs[0]._id &&
                                            isPlaying
                                            ? "Pause"
                                            : "Play All"}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* ===============================
                            SONGS
                        =============================== */}

                        <div className="space-y-2">
                            {songs.map(
                                (song, index) => {
                                    const isCurrentSong =
                                        currentSong?._id ===
                                        song._id;

                                    const showPause =
                                        isCurrentSong &&
                                        isPlaying;

                                    return (
                                        <div
                                            key={song._id}
                                            className={`group flex items-center gap-3 rounded-xl border p-3 transition ${isCurrentSong
                                                    ? "border-white/10 bg-zinc-800"
                                                    : "border-transparent bg-zinc-900 hover:bg-zinc-800"
                                                }`}
                                        >
                                            {/* NUMBER */}

                                            <span className="w-6 shrink-0 text-center text-sm text-zinc-500">
                                                {isCurrentSong &&
                                                    isPlaying ? (
                                                    <span className="text-white">
                                                        ♪
                                                    </span>
                                                ) : (
                                                    index + 1
                                                )}
                                            </span>

                                            {/* COVER */}

                                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-zinc-800">
                                                {song.coverUrl ? (
                                                    <img
                                                        src={`${API_URL}${song.coverUrl}`}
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

                                            {/* SONG INFO */}

                                            <div className="min-w-0 flex-1">
                                                <h3
                                                    className={`truncate font-medium ${isCurrentSong
                                                            ? "text-white"
                                                            : "text-zinc-200"
                                                        }`}
                                                >
                                                    {
                                                        song.title
                                                    }
                                                </h3>

                                                <p className="truncate text-sm text-zinc-400">
                                                    {
                                                        song.artist
                                                    }
                                                </p>
                                            </div>

                                            {/* QUEUE */}

                                            <button
                                                onClick={() =>
                                                    addToQueue(
                                                        song
                                                    )
                                                }
                                                className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-zinc-400 transition hover:bg-zinc-700 hover:text-white sm:flex"
                                                title="Add to queue"
                                            >
                                                <ListPlus
                                                    size={
                                                        17
                                                    }
                                                />
                                            </button>

                                            {/* PLAY / PAUSE */}

                                            <button
                                                onClick={() =>
                                                    handlePlay(
                                                        song
                                                    )
                                                }
                                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${isCurrentSong
                                                        ? "bg-white text-black"
                                                        : "bg-white text-black hover:bg-zinc-200"
                                                    }`}
                                            >
                                                {showPause ? (
                                                    <Pause
                                                        size={
                                                            17
                                                        }
                                                        fill="currentColor"
                                                    />
                                                ) : (
                                                    <Play
                                                        size={
                                                            17
                                                        }
                                                        fill="currentColor"
                                                    />
                                                )}
                                            </button>
                                        </div>
                                    );
                                }
                            )}
                        </div>
                    </>
                )}
        </div>
    );
}

export default Album;