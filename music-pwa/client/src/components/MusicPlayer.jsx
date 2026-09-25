import {
    Play,
    Pause,
    SkipBack,
    SkipForward,
    Volume2,
    ListMusic,
    Shuffle,
    Repeat,
    Repeat1,
    Music2,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useMusic } from "../context/MusicContext";

function MusicPlayer() {
    const navigate = useNavigate();

    const {
        currentSong,
        isPlaying,
        currentTime,
        duration,
        queue,
        repeatMode,
        shuffle,
        togglePlay,
        seek,
        setVolume,
        previousSong,
        nextSong,
        toggleShuffle,
        toggleRepeat,
    } = useMusic();

    const API_URL = "http://localhost:5000";

    // ===============================
    // FORMAT TIME
    // ===============================

    const formatTime = (time) => {
        if (!time || isNaN(time)) {
            return "0:00";
        }

        const minutes = Math.floor(time / 60);

        const seconds = Math.floor(time % 60);

        return `${minutes}:${seconds
            .toString()
            .padStart(2, "0")}`;
    };

    // ===============================
    // IMAGE URL
    // ===============================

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

    // ===============================
    // NO SONG
    // ===============================

    if (!currentSong) {
        return null;
    }

    const imageUrl = getImageUrl(
        currentSong.coverUrl
    );

    const progress =
        duration > 0
            ? (currentTime / duration) * 100
            : 0;

    return (
        <div className="fixed bottom-16 left-0 right-0 z-40 border-t border-white/10 bg-zinc-950/95 shadow-2xl backdrop-blur-xl md:bottom-0">

            <div className="mx-auto max-w-7xl px-3 py-2 sm:px-4 md:px-6">

                {/* ===============================
                    PROGRESS
                =============================== */}

                <div className="relative mb-2">

                    <div className="absolute left-0 top-1/2 h-1 w-full -translate-y-1/2 rounded-full bg-white/10" />

                    <div
                        className="pointer-events-none absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white"
                        style={{
                            width: `${Math.min(
                                progress,
                                100
                            )}%`,
                        }}
                    />

                    <input
                        type="range"
                        min="0"
                        max={duration || 0}
                        value={currentTime}
                        onChange={(e) =>
                            seek(
                                Number(
                                    e.target.value
                                )
                            )
                        }
                        disabled={!currentSong}
                        className="relative z-10 h-1 w-full cursor-pointer appearance-none bg-transparent accent-white disabled:cursor-default"
                    />
                </div>

                {/* ===============================
                    MAIN PLAYER
                =============================== */}

                <div className="flex items-center gap-2 sm:gap-4">

                    {/* ===============================
                        SONG INFO
                    =============================== */}

                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">

                        {/* COVER */}

                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-zinc-800 sm:h-14 sm:w-14">

                            {imageUrl ? (
                                <img
                                    src={imageUrl}
                                    alt={
                                        currentSong.title ||
                                        "Song"
                                    }
                                    className="h-full w-full object-cover"
                                    onError={(
                                        event
                                    ) => {
                                        event.currentTarget.style.display =
                                            "none";

                                        event.currentTarget.parentElement
                                            .querySelector(
                                                ".player-image-fallback"
                                            )
                                            ?.classList.remove(
                                                "hidden"
                                            );
                                    }}
                                />
                            ) : null}

                            <div
                                className={`player-image-fallback absolute inset-0 flex items-center justify-center ${imageUrl
                                        ? "hidden"
                                        : ""
                                    }`}
                            >
                                <Music2
                                    size={22}
                                    className="text-zinc-600"
                                />
                            </div>
                        </div>

                        {/* TITLE */}

                        <div className="min-w-0">

                            <p
                                className="truncate text-xs font-semibold text-white sm:text-sm"
                                title={
                                    currentSong.title
                                }
                            >
                                {
                                    currentSong.title
                                }
                            </p>

                            <p
                                className="truncate text-[11px] text-zinc-500 sm:text-xs"
                                title={
                                    currentSong.artist
                                }
                            >
                                {
                                    currentSong.artist ||
                                    "Unknown Artist"
                                }
                            </p>

                            {/* TIME MOBILE */}

                            <div className="mt-1 flex items-center gap-1 text-[9px] text-zinc-600 sm:hidden">
                                <span>
                                    {formatTime(
                                        currentTime
                                    )}
                                </span>

                                <span>
                                    /
                                </span>

                                <span>
                                    {formatTime(
                                        duration
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* ===============================
                        CONTROLS
                    =============================== */}

                    <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">

                        {/* SHUFFLE */}

                        <button
                            onClick={
                                toggleShuffle
                            }
                            disabled={
                                queue.length < 2
                            }
                            className={`hidden h-9 w-9 items-center justify-center rounded-full transition sm:flex ${shuffle
                                    ? "bg-white text-black"
                                    : "text-zinc-500 hover:bg-white/10 hover:text-white"
                                } disabled:cursor-not-allowed disabled:opacity-30`}
                            title={
                                shuffle
                                    ? "Shuffle On"
                                    : "Shuffle Off"
                            }
                        >
                            <Shuffle
                                size={17}
                            />
                        </button>

                        {/* PREVIOUS */}

                        <button
                            onClick={
                                previousSong
                            }
                            disabled={
                                queue.length === 0
                            }
                            className="hidden h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 sm:flex"
                            title="Previous"
                        >
                            <SkipBack
                                size={19}
                            />
                        </button>

                        {/* PLAY / PAUSE */}

                        <button
                            onClick={
                                togglePlay
                            }
                            disabled={
                                !currentSong
                            }
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-105 hover:bg-zinc-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:h-12 sm:w-12"
                            title={
                                isPlaying
                                    ? "Pause"
                                    : "Play"
                            }
                        >
                            {isPlaying ? (
                                <Pause
                                    size={20}
                                    fill="currentColor"
                                />
                            ) : (
                                <Play
                                    size={20}
                                    fill="currentColor"
                                />
                            )}
                        </button>

                        {/* NEXT */}

                        <button
                            onClick={nextSong}
                            disabled={
                                queue.length === 0
                            }
                            className="h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 sm:flex"
                            title="Next"
                        >
                            <SkipForward
                                size={19}
                            />
                        </button>

                        {/* REPEAT */}

                        <button
                            onClick={
                                toggleRepeat
                            }
                            disabled={
                                queue.length === 0
                            }
                            className={`hidden h-9 w-9 items-center justify-center rounded-full transition sm:flex ${repeatMode !==
                                    "off"
                                    ? "bg-white text-black"
                                    : "text-zinc-500 hover:bg-white/10 hover:text-white"
                                } disabled:cursor-not-allowed disabled:opacity-30`}
                            title={`Repeat: ${repeatMode}`}
                        >
                            {repeatMode ===
                                "one" ? (
                                <Repeat1
                                    size={17}
                                />
                            ) : (
                                <Repeat
                                    size={17}
                                />
                            )}
                        </button>

                        {/* QUEUE */}

                        <button
                            onClick={() =>
                                navigate(
                                    "/queue"
                                )
                            }
                            disabled={
                                queue.length === 0
                            }
                            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                            title="Queue"
                        >
                            <ListMusic
                                size={18}
                            />
                        </button>
                    </div>

                    {/* ===============================
                        VOLUME
                    =============================== */}

                    <div className="hidden w-32 shrink-0 items-center gap-2 md:flex">

                        <Volume2
                            size={18}
                            className="shrink-0 text-zinc-500"
                        />

                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            defaultValue="0.8"
                            onChange={(e) =>
                                setVolume(
                                    Number(
                                        e.target
                                            .value
                                    )
                                )
                            }
                            className="w-full cursor-pointer accent-white"
                            title="Volume"
                        />
                    </div>
                </div>

                {/* ===============================
                    DESKTOP TIME
                =============================== */}

                <div className="mt-1 hidden justify-between px-16 text-[10px] text-zinc-600 sm:flex md:px-20">

                    <span>
                        {formatTime(
                            currentTime
                        )}
                    </span>

                    <span>
                        {formatTime(
                            duration
                        )}
                    </span>
                </div>
            </div>
        </div>
    );
}

export default MusicPlayer;