import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Play } from "lucide-react";
import { useMusic } from "../context/MusicContext";
import API_URL from "../api/api";

function Artist() {
    const { artistName } = useParams();
    const navigate = useNavigate();

    const { playSong } = useMusic();

    const [songs, setSongs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // ===============================
    // IMAGE URL
    // ===============================
    const getImageUrl = (url) => {
        if (!url) return "";

        // Cloudinary / external URL
        if (
            url.startsWith("http://") ||
            url.startsWith("https://")
        ) {
            return url;
        }

        // Old local upload path
        return `${API_URL}${url}`;
    };

    // ===============================
    // FETCH ARTIST
    // ===============================
    useEffect(() => {
        const fetchArtist = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(
                    `${API_URL}/api/songs/artist/${encodeURIComponent(
                        artistName
                    )}`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        "Failed to load artist"
                    );
                }

                setSongs(data);
            } catch (error) {
                console.error(error);

                setError(
                    error.message ||
                    "Failed to load artist"
                );
            } finally {
                setLoading(false);
            }
        };

        fetchArtist();
    }, [artistName]);

    // ===============================
    // PLAY SONG
    // ===============================
    const handlePlay = async (song) => {
        await playSong(song);
    };

    // ===============================
    // PLAY ALL
    // ===============================
    const handlePlayAll = async () => {
        if (songs.length === 0) return;

        await playSong(songs[0]);
    };

    return (
        <div className="min-h-screen bg-black px-4 py-5 pb-32 text-white sm:px-6 lg:px-8">

            {/* ===============================
                HEADER
            =============================== */}
            <div className="mb-6 flex items-center gap-3">

                <button
                    onClick={() => navigate(-1)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-900 transition hover:bg-zinc-800"
                >
                    <ArrowLeft size={20} />
                </button>

                <div className="min-w-0">
                    <p className="text-sm text-zinc-400">
                        Artist
                    </p>

                    <h1 className="truncate text-xl font-bold sm:text-2xl">
                        {artistName}
                    </h1>
                </div>

            </div>

            {/* ===============================
                LOADING
            =============================== */}
            {loading && (
                <div className="py-20 text-center text-zinc-400">
                    Loading artist...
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
                        No songs found for this artist.
                    </div>
                )}

            {/* ===============================
                ARTIST
            =============================== */}
            {!loading &&
                !error &&
                songs.length > 0 && (
                    <>
                        {/* ===============================
                            ARTIST INFO
                        =============================== */}
                        <div className="mb-6 rounded-2xl bg-zinc-900 p-5 sm:p-6">

                            <div className="flex flex-col items-center text-center">

                                {/* ARTIST ICON */}
                                <div className="flex h-28 w-28 items-center justify-center rounded-full bg-zinc-800 text-5xl shadow-lg sm:h-36 sm:w-36">
                                    🎤
                                </div>

                                <p className="mt-4 text-sm text-zinc-400">
                                    Artist
                                </p>

                                <h2 className="mt-1 max-w-full truncate text-2xl font-bold sm:text-3xl">
                                    {artistName}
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
                                    <Play
                                        size={18}
                                        fill="currentColor"
                                    />

                                    Play All
                                </button>

                            </div>

                        </div>

                        {/* ===============================
                            SONGS
                        =============================== */}
                        <div className="space-y-2">

                            {songs.map((song, index) => (
                                <div
                                    key={song._id}
                                    className="flex items-center gap-3 rounded-xl bg-zinc-900 p-3 transition hover:bg-zinc-800"
                                >

                                    {/* NUMBER */}
                                    <span className="w-6 shrink-0 text-center text-sm text-zinc-500">
                                        {index + 1}
                                    </span>

                                    {/* COVER */}
                                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-zinc-800">

                                        {song.coverUrl ? (
                                            <img
                                                src={getImageUrl(
                                                    song.coverUrl
                                                )}
                                                alt={song.title}
                                                className="h-full w-full object-cover"
                                                onError={(e) => {
                                                    e.currentTarget.style.display =
                                                        "none";
                                                }}
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center">
                                                🎵
                                            </div>
                                        )}

                                    </div>

                                    {/* SONG INFO */}
                                    <div className="min-w-0 flex-1">

                                        <h3 className="truncate font-medium">
                                            {song.title}
                                        </h3>

                                        <p className="truncate text-sm text-zinc-400">
                                            {song.album}
                                        </p>

                                    </div>

                                    {/* PLAY */}
                                    <button
                                        onClick={() =>
                                            handlePlay(song)
                                        }
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-black transition hover:bg-zinc-200 active:scale-95"
                                    >
                                        <Play
                                            size={17}
                                            fill="currentColor"
                                        />
                                    </button>

                                </div>
                            ))}

                        </div>
                    </>
                )}

        </div>
    );
}

export default Artist;