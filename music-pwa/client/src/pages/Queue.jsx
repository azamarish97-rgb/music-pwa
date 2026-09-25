import {
    ListMusic,
    Trash2,
    Play,
    ArrowLeft,
    Trash,
} from "lucide-react";

import {
    useNavigate,
} from "react-router-dom";

import { useMusic } from "../context/MusicContext";

function Queue() {

    const navigate = useNavigate();

    const {
        queue,
        currentSong,
        playSong,
        removeFromQueue,
        clearQueue,
    } = useMusic();


    const handleClear = async () => {

        const confirmed =
            window.confirm(
                "Clear entire queue?"
            );

        if (!confirmed) {
            return;
        }

        await clearQueue();

    };


    return (
        <div className="mx-auto max-w-4xl px-4 py-6 pb-28 md:px-8 md:py-10">

            {/* HEADER */}

            <div className="mb-8">

                <button
                    onClick={() =>
                        navigate(-1)
                    }
                    className="mb-5 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
                >
                    <ArrowLeft
                        size={18}
                    />

                    Back
                </button>


                <div className="flex items-center justify-between gap-4">

                    <div className="flex min-w-0 items-center gap-3">

                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-zinc-900">
                            <ListMusic
                                size={23}
                            />
                        </div>

                        <div className="min-w-0">

                            <h1 className="text-3xl font-bold md:text-4xl">
                                Queue
                            </h1>

                            <p className="mt-1 text-sm text-gray-400">
                                {queue.length}{" "}
                                {queue.length === 1
                                    ? "song"
                                    : "songs"}
                            </p>

                        </div>

                    </div>


                    {queue.length > 0 && (

                        <button
                            onClick={
                                handleClear
                            }
                            className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-3 text-sm text-gray-300 transition hover:bg-red-500/10 hover:text-red-400"
                        >

                            <Trash
                                size={17}
                            />

                            <span className="hidden sm:inline">
                                Clear
                            </span>

                        </button>

                    )}

                </div>

            </div>


            {/* EMPTY */}

            {queue.length === 0 && (

                <div className="rounded-2xl border border-white/10 bg-zinc-950 p-8 text-center">

                    <ListMusic
                        size={42}
                        className="mx-auto text-gray-600"
                    />

                    <h2 className="mt-4 text-lg font-semibold">
                        Queue is empty
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                        Add songs to your queue and they will appear here.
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


            {/* QUEUE */}

            {queue.length > 0 && (

                <div className="space-y-3">

                    {queue.map(
                        (song, index) => {

                            const isCurrent =
                                currentSong?._id ===
                                song?._id;


                            return (

                                <div
                                    key={song._id}
                                    className={`flex items-center gap-3 rounded-2xl border p-3 ${isCurrent
                                            ? "border-white/30 bg-zinc-800"
                                            : "border-white/10 bg-zinc-950"
                                        }`}
                                >

                                    {/* INDEX */}

                                    <div className="hidden w-6 shrink-0 text-center text-sm text-gray-500 sm:block">
                                        {index + 1}
                                    </div>


                                    {/* COVER */}

                                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-zinc-800">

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
                                            {song.title}
                                        </h2>

                                        <p className="truncate text-sm text-gray-400">
                                            {song.artist}
                                        </p>

                                        {isCurrent && (

                                            <p className="mt-0.5 text-xs text-gray-500">
                                                Currently selected
                                            </p>

                                        )}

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
                                            removeFromQueue(
                                                song._id
                                            )
                                        }
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-gray-400 transition hover:bg-red-500/20 hover:text-red-400"
                                        title="Remove from queue"
                                    >

                                        <Trash2
                                            size={18}
                                        />

                                    </button>

                                </div>

                            );

                        }
                    )}

                </div>

            )}

        </div>
    );
}

export default Queue;