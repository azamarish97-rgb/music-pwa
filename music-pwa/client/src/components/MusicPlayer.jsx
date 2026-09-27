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
    ChevronUp,
} from "lucide-react";

import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useMusic } from "../context/MusicContext";
import API_URL from "../api/api";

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

    const [expanded, setExpanded] = useState(false);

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
            ? Math.min(
                (currentTime / duration) * 100,
                100
            )
            : 0;

    return (
        <>
            {/* =====================================================
                MOBILE MINI PLAYER
            ===================================================== */}

            <div
                className="
                    fixed
                    bottom-16
                    left-2
                    right-2
                    z-40
                    overflow-hidden
                    rounded-2xl
                    border
                    bg-zinc-950/90
                    shadow-2xl
                    backdrop-blur-2xl
                    md:hidden
                "
                style={{
                    borderColor:
                        "var(--theme-border)",
                    boxShadow:
                        "0 8px 35px rgba(0,0,0,.55)",
                }}
            >
                {/* MINI PROGRESS */}

                <div className="
                    absolute
                    left-0
                    right-0
                    top-0
                    h-[2px]
                    bg-white/10
                ">
                    <div
                        className="
                            h-full
                            transition-[width]
                            duration-100
                        "
                        style={{
                            width: `${progress}%`,
                            backgroundColor:
                                "var(--theme)",
                            boxShadow:
                                "0 0 10px var(--theme)",
                        }}
                    />
                </div>

                <div className="
                    flex
                    items-center
                    gap-3
                    p-2
                ">
                    {/* COVER */}

                    <div
                        className="
                            relative
                            h-12
                            w-12
                            shrink-0
                            overflow-hidden
                            rounded-xl
                            bg-zinc-800
                        "
                        style={{
                            boxShadow:
                                "0 0 15px var(--theme-glow)",
                        }}
                    >
                        {imageUrl ? (
                            <img
                                src={imageUrl}
                                alt={
                                    currentSong.title ||
                                    "Song"
                                }
                                className="
                                    h-full
                                    w-full
                                    object-cover
                                "
                            />
                        ) : (
                            <div className="
                                flex
                                h-full
                                w-full
                                items-center
                                justify-center
                            ">
                                <Music2
                                    size={22}
                                    className="text-zinc-600"
                                />
                            </div>
                        )}
                    </div>

                    {/* INFO */}

                    <button
                        onClick={() =>
                            setExpanded(true)
                        }
                        className="
                            min-w-0
                            flex-1
                            text-left
                        "
                    >
                        <p className="
                            truncate
                            text-[13px]
                            font-semibold
                            text-white
                        ">
                            {currentSong.title}
                        </p>

                        <p className="
                            mt-0.5
                            truncate
                            text-[10px]
                            text-zinc-500
                        ">
                            {currentSong.artist ||
                                "Unknown Artist"}
                        </p>
                    </button>

                    {/* PLAY */}

                    <button
                        onClick={togglePlay}
                        className="
                            flex
                            h-10
                            w-10
                            shrink-0
                            items-center
                            justify-center
                            rounded-full
                            text-white
                            transition
                            active:scale-90
                        "
                        style={{
                            backgroundColor:
                                "var(--theme)",
                            boxShadow:
                                "0 0 18px var(--theme-glow)",
                        }}
                    >
                        {isPlaying ? (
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
                    </button>

                    {/* NEXT */}

                    <button
                        onClick={nextSong}
                        disabled={
                            queue.length === 0
                        }
                        className="
                            flex
                            h-9
                            w-9
                            shrink-0
                            items-center
                            justify-center
                            rounded-full
                            text-zinc-400
                            transition
                            active:scale-90
                            disabled:opacity-30
                        "
                    >
                        <SkipForward size={18} />
                    </button>
                </div>
            </div>

            {/* =====================================================
                MOBILE FULL PLAYER
            ===================================================== */}

            {expanded && (
                <div className="
                    fixed
                    inset-0
                    z-[60]
                    flex
                    flex-col
                    bg-zinc-950
                    md:hidden
                ">
                    {/* HEADER */}

                    <div className="
                        flex
                        items-center
                        justify-between
                        px-5
                        pb-4
                        pt-[calc(env(safe-area-inset-top)+16px)]
                    ">
                        <button
                            onClick={() =>
                                setExpanded(false)
                            }
                            className="
                                flex
                                h-10
                                w-10
                                items-center
                                justify-center
                                rounded-full
                                bg-white/5
                                text-zinc-300
                            "
                        >
                            <ChevronUp
                                size={22}
                            />
                        </button>

                        <div className="
                            text-center
                        ">
                            <p className="
                                text-[10px]
                                font-medium
                                uppercase
                                tracking-[.25em]
                                text-zinc-500
                            ">
                                Now Playing
                            </p>

                            <p
                                className="
                                    mt-1
                                    text-xs
                                    font-semibold
                                "
                                style={{
                                    color:
                                        "var(--theme-light)",
                                }}
                            >
                                {currentSong.artist ||
                                    "Music"}
                            </p>
                        </div>

                        <button
                            onClick={() =>
                                navigate(
                                    "/queue"
                                )
                            }
                            className="
                                flex
                                h-10
                                w-10
                                items-center
                                justify-center
                                rounded-full
                                bg-white/5
                                text-zinc-300
                            "
                        >
                            <ListMusic
                                size={20}
                            />
                        </button>
                    </div>

                    {/* ARTWORK */}

                    <div className="
                        flex
                        flex-1
                        items-center
                        justify-center
                        px-8
                    ">
                        <div
                            className="
                                relative
                                aspect-square
                                w-full
                                max-w-[360px]
                                overflow-hidden
                                rounded-[28px]
                                bg-zinc-900
                            "
                            style={{
                                boxShadow:
                                    "0 20px 70px var(--theme-glow)",
                                border:
                                    "1px solid var(--theme-border)",
                            }}
                        >
                            {imageUrl ? (
                                <img
                                    src={imageUrl}
                                    alt={
                                        currentSong.title ||
                                        "Song"
                                    }
                                    className="
                                        h-full
                                        w-full
                                        object-cover
                                    "
                                />
                            ) : (
                                <div className="
                                    flex
                                    h-full
                                    w-full
                                    items-center
                                    justify-center
                                ">
                                    <Music2
                                        size={70}
                                        className="text-zinc-700"
                                    />
                                </div>
                            )}

                            <div className="
                                pointer-events-none
                                absolute
                                inset-0
                                bg-gradient-to-t
                                from-black/40
                                via-transparent
                                to-transparent
                            " />
                        </div>
                    </div>

                    {/* SONG INFO */}

                    <div className="
                        px-7
                        pt-5
                    ">
                        <div className="
                            flex
                            items-center
                            justify-between
                            gap-4
                        ">
                            <div className="min-w-0">
                                <h2 className="
                                    truncate
                                    text-xl
                                    font-bold
                                    text-white
                                ">
                                    {currentSong.title}
                                </h2>

                                <p className="
                                    mt-1
                                    truncate
                                    text-sm
                                    text-zinc-500
                                ">
                                    {currentSong.artist ||
                                        "Unknown Artist"}
                                </p>
                            </div>

                            <button
                                className="
                                    flex
                                    h-10
                                    w-10
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-full
                                    bg-white/5
                                    text-zinc-400
                                "
                            >
                                <Music2
                                    size={19}
                                />
                            </button>
                        </div>

                        {/* PROGRESS */}

                        <div className="
                            mt-7
                        ">
                            <div className="
                                relative
                                h-1.5
                                w-full
                                rounded-full
                                bg-white/10
                            ">
                                <div
                                    className="
                                        absolute
                                        left-0
                                        top-0
                                        h-full
                                        rounded-full
                                    "
                                    style={{
                                        width: `${progress}%`,
                                        backgroundColor:
                                            "var(--theme)",
                                        boxShadow:
                                            "0 0 12px var(--theme-glow)",
                                    }}
                                />

                                <input
                                    type="range"
                                    min="0"
                                    max={
                                        duration || 0
                                    }
                                    value={
                                        currentTime
                                    }
                                    onChange={(
                                        e
                                    ) =>
                                        seek(
                                            Number(
                                                e
                                                    .target
                                                    .value
                                            )
                                        )
                                    }
                                    className="
                                        absolute
                                        left-0
                                        top-1/2
                                        h-5
                                        w-full
                                        -translate-y-1/2
                                        cursor-pointer
                                        appearance-none
                                        bg-transparent
                                    "
                                    style={{
                                        accentColor:
                                            "var(--theme)",
                                    }}
                                />
                            </div>

                            <div className="
                                mt-2
                                flex
                                justify-between
                                text-[10px]
                                text-zinc-600
                            ">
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

                        {/* CONTROLS */}

                        <div className="
                            mt-5
                            flex
                            items-center
                            justify-between
                        ">
                            {/* SHUFFLE */}

                            <button
                                onClick={
                                    toggleShuffle
                                }
                                disabled={
                                    queue.length <
                                    2
                                }
                                className="
                                    flex
                                    h-11
                                    w-11
                                    items-center
                                    justify-center
                                    rounded-full
                                    transition
                                    disabled:opacity-25
                                "
                                style={
                                    shuffle
                                        ? {
                                            color:
                                                "var(--theme)",
                                            backgroundColor:
                                                "var(--theme-soft)",
                                        }
                                        : {
                                            color:
                                                "rgb(113,113,122)",
                                        }
                                }
                            >
                                <Shuffle
                                    size={19}
                                />
                            </button>

                            {/* PREVIOUS */}

                            <button
                                onClick={
                                    previousSong
                                }
                                disabled={
                                    queue.length ===
                                    0
                                }
                                className="
                                    flex
                                    h-12
                                    w-12
                                    items-center
                                    justify-center
                                    rounded-full
                                    text-zinc-300
                                    disabled:opacity-25
                                "
                            >
                                <SkipBack
                                    size={23}
                                    fill="currentColor"
                                />
                            </button>

                            {/* PLAY */}

                            <button
                                onClick={
                                    togglePlay
                                }
                                className="
                                    flex
                                    h-16
                                    w-16
                                    items-center
                                    justify-center
                                    rounded-full
                                    text-white
                                    transition
                                    active:scale-90
                                "
                                style={{
                                    backgroundColor:
                                        "var(--theme)",
                                    boxShadow:
                                        "0 0 35px var(--theme-glow)",
                                }}
                            >
                                {isPlaying ? (
                                    <Pause
                                        size={28}
                                        fill="currentColor"
                                    />
                                ) : (
                                    <Play
                                        size={28}
                                        fill="currentColor"
                                    />
                                )}
                            </button>

                            {/* NEXT */}

                            <button
                                onClick={nextSong}
                                disabled={
                                    queue.length ===
                                    0
                                }
                                className="
                                    flex
                                    h-12
                                    w-12
                                    items-center
                                    justify-center
                                    rounded-full
                                    text-zinc-300
                                    disabled:opacity-25
                                "
                            >
                                <SkipForward
                                    size={23}
                                    fill="currentColor"
                                />
                            </button>

                            {/* REPEAT */}

                            <button
                                onClick={
                                    toggleRepeat
                                }
                                disabled={
                                    queue.length ===
                                    0
                                }
                                className="
                                    flex
                                    h-11
                                    w-11
                                    items-center
                                    justify-center
                                    rounded-full
                                    transition
                                    disabled:opacity-25
                                "
                                style={
                                    repeatMode !==
                                        "off"
                                        ? {
                                            color:
                                                "var(--theme)",
                                            backgroundColor:
                                                "var(--theme-soft)",
                                        }
                                        : {
                                            color:
                                                "rgb(113,113,122)",
                                        }
                                }
                            >
                                {repeatMode ===
                                    "one" ? (
                                    <Repeat1
                                        size={19}
                                    />
                                ) : (
                                    <Repeat
                                        size={19}
                                    />
                                )}
                            </button>
                        </div>

                        {/* VOLUME */}

                        <div className="
                            mb-7
                            mt-5
                            flex
                            items-center
                            gap-3
                        ">
                            <Volume2
                                size={17}
                                className="text-zinc-600"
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
                                className="
                                    h-1
                                    flex-1
                                    cursor-pointer
                                    appearance-none
                                    rounded-full
                                    bg-white/10
                                "
                                style={{
                                    accentColor:
                                        "var(--theme)",
                                }}
                            />

                            <Volume2
                                size={17}
                                style={{
                                    color:
                                        "var(--theme)",
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* =====================================================
                DESKTOP PLAYER
            ===================================================== */}

            <div
                className="
                    fixed
                    bottom-0
                    left-0
                    right-0
                    z-40
                    hidden
                    border-t
                    bg-zinc-950/95
                    shadow-2xl
                    backdrop-blur-2xl
                    md:block
                "
                style={{
                    borderColor:
                        "var(--theme-border)",
                }}
            >
                {/* PROGRESS */}

                <div className="
                    absolute
                    left-0
                    right-0
                    top-0
                    h-1
                    bg-white/10
                ">
                    <div
                        className="
                            h-full
                            transition-[width]
                            duration-100
                        "
                        style={{
                            width: `${progress}%`,
                            backgroundColor:
                                "var(--theme)",
                            boxShadow:
                                "0 0 15px var(--theme-glow)",
                        }}
                    />
                </div>

                <div className="
                    mx-auto
                    flex
                    max-w-7xl
                    items-center
                    gap-5
                    px-5
                    py-3
                ">
                    {/* SONG */}

                    <div className="
                        flex
                        min-w-0
                        w-[28%]
                        items-center
                        gap-3
                    ">
                        <div
                            className="
                                h-14
                                w-14
                                shrink-0
                                overflow-hidden
                                rounded-xl
                                bg-zinc-800
                            "
                            style={{
                                border:
                                    "1px solid var(--theme-border)",
                            }}
                        >
                            {imageUrl ? (
                                <img
                                    src={imageUrl}
                                    alt={
                                        currentSong.title ||
                                        "Song"
                                    }
                                    className="
                                        h-full
                                        w-full
                                        object-cover
                                    "
                                />
                            ) : (
                                <div className="
                                    flex
                                    h-full
                                    w-full
                                    items-center
                                    justify-center
                                ">
                                    <Music2
                                        size={23}
                                        className="text-zinc-600"
                                    />
                                </div>
                            )}
                        </div>

                        <div className="min-w-0">
                            <p className="
                                truncate
                                text-sm
                                font-semibold
                                text-white
                            ">
                                {currentSong.title}
                            </p>

                            <p className="
                                mt-1
                                truncate
                                text-xs
                                text-zinc-500
                            ">
                                {currentSong.artist ||
                                    "Unknown Artist"}
                            </p>
                        </div>
                    </div>

                    {/* CENTER */}

                    <div className="
                        flex-1
                    ">
                        <div className="
                            flex
                            items-center
                            justify-center
                            gap-2
                        ">
                            <button
                                onClick={
                                    toggleShuffle
                                }
                                disabled={
                                    queue.length <
                                    2
                                }
                                className="
                                    flex
                                    h-9
                                    w-9
                                    items-center
                                    justify-center
                                    rounded-full
                                    transition
                                    disabled:opacity-20
                                "
                                style={
                                    shuffle
                                        ? {
                                            color:
                                                "var(--theme)",
                                            backgroundColor:
                                                "var(--theme-soft)",
                                        }
                                        : {
                                            color:
                                                "rgb(113,113,122)",
                                        }
                                }
                            >
                                <Shuffle
                                    size={17}
                                />
                            </button>

                            <button
                                onClick={
                                    previousSong
                                }
                                disabled={
                                    queue.length ===
                                    0
                                }
                                className="
                                    flex
                                    h-9
                                    w-9
                                    items-center
                                    justify-center
                                    rounded-full
                                    text-zinc-400
                                    transition
                                    hover:bg-white/10
                                    hover:text-white
                                    disabled:opacity-20
                                "
                            >
                                <SkipBack
                                    size={18}
                                />
                            </button>

                            <button
                                onClick={
                                    togglePlay
                                }
                                className="
                                    flex
                                    h-12
                                    w-12
                                    items-center
                                    justify-center
                                    rounded-full
                                    text-white
                                    transition
                                    hover:scale-105
                                    active:scale-95
                                "
                                style={{
                                    backgroundColor:
                                        "var(--theme)",
                                    boxShadow:
                                        "0 0 25px var(--theme-glow)",
                                }}
                            >
                                {isPlaying ? (
                                    <Pause
                                        size={21}
                                        fill="currentColor"
                                    />
                                ) : (
                                    <Play
                                        size={21}
                                        fill="currentColor"
                                    />
                                )}
                            </button>

                            <button
                                onClick={nextSong}
                                disabled={
                                    queue.length ===
                                    0
                                }
                                className="
                                    flex
                                    h-9
                                    w-9
                                    items-center
                                    justify-center
                                    rounded-full
                                    text-zinc-400
                                    transition
                                    hover:bg-white/10
                                    hover:text-white
                                    disabled:opacity-20
                                "
                            >
                                <SkipForward
                                    size={18}
                                />
                            </button>

                            <button
                                onClick={
                                    toggleRepeat
                                }
                                disabled={
                                    queue.length ===
                                    0
                                }
                                className="
                                    flex
                                    h-9
                                    w-9
                                    items-center
                                    justify-center
                                    rounded-full
                                    transition
                                    disabled:opacity-20
                                "
                                style={
                                    repeatMode !==
                                        "off"
                                        ? {
                                            color:
                                                "var(--theme)",
                                            backgroundColor:
                                                "var(--theme-soft)",
                                        }
                                        : {
                                            color:
                                                "rgb(113,113,122)",
                                        }
                                }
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
                        </div>

                        {/* TIME + PROGRESS */}

                        <div className="
                            mt-2
                            flex
                            items-center
                            gap-2
                        ">
                            <span className="
                                w-9
                                text-right
                                text-[9px]
                                text-zinc-600
                            ">
                                {formatTime(
                                    currentTime
                                )}
                            </span>

                            <input
                                type="range"
                                min="0"
                                max={
                                    duration || 0
                                }
                                value={
                                    currentTime
                                }
                                onChange={(e) =>
                                    seek(
                                        Number(
                                            e.target
                                                .value
                                        )
                                    )
                                }
                                className="
                                    h-1
                                    flex-1
                                    cursor-pointer
                                    appearance-none
                                    rounded-full
                                    bg-white/10
                                "
                                style={{
                                    accentColor:
                                        "var(--theme)",
                                }}
                            />

                            <span className="
                                w-9
                                text-[9px]
                                text-zinc-600
                            ">
                                {formatTime(
                                    duration
                                )}
                            </span>
                        </div>
                    </div>

                    {/* RIGHT */}

                    <div className="
                        flex
                        w-[20%]
                        items-center
                        justify-end
                        gap-3
                    ">
                        <div className="
                            flex
                            w-32
                            items-center
                            gap-2
                        ">
                            <Volume2
                                size={17}
                                className="text-zinc-600"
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
                                className="
                                    h-1
                                    w-full
                                    cursor-pointer
                                    appearance-none
                                    rounded-full
                                    bg-white/10
                                "
                                style={{
                                    accentColor:
                                        "var(--theme)",
                                }}
                            />
                        </div>

                        <button
                            onClick={() =>
                                navigate(
                                    "/queue"
                                )
                            }
                            disabled={
                                queue.length === 0
                            }
                            className="
                                flex
                                h-10
                                w-10
                                items-center
                                justify-center
                                rounded-full
                                text-zinc-500
                                transition
                                hover:bg-white/10
                                hover:text-white
                                disabled:opacity-20
                            "
                            title="Queue"
                        >
                            <ListMusic
                                size={19}
                            />
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}

export default MusicPlayer;