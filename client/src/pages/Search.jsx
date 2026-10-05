import { useEffect, useRef, useState } from "react";

import {
    Search as SearchIcon,
    X,
    Loader2,
    Music2,
} from "lucide-react";

import SongCard from "../components/SongCard";
import API_URL from "../api/api";

function Search() {
    const [query, setQuery] = useState("");
    const [songs, setSongs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);

    const inputRef = useRef(null);
    const abortControllerRef = useRef(null);

    // =====================================================
    // HIDE MOBILE KEYBOARD
    // =====================================================

    const hideKeyboard = () => {
        inputRef.current?.blur();

        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
    };

    // =====================================================
    // SEARCH API
    // =====================================================

    const searchSongs = async (searchText) => {
        const text = searchText.trim();

        if (!text) {
            setSongs([]);
            setSearched(false);
            setLoading(false);
            return;
        }

        // Cancel previous request
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }

        const controller = new AbortController();
        abortControllerRef.current = controller;

        setLoading(true);
        setSearched(true);

        try {
            const response = await fetch(
                `${API_URL}/api/songs/search?q=${encodeURIComponent(
                    text
                )}`,
                {
                    signal: controller.signal,
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data?.message || "Search failed"
                );
            }

            const resultSongs = Array.isArray(data)
                ? data
                : Array.isArray(data?.songs)
                    ? data.songs
                    : [];

            setSongs(resultSongs);
        } catch (error) {
            // Ignore cancelled requests
            if (error.name === "AbortError") {
                return;
            }

            console.error("Search error:", error);

            setSongs([]);
        } finally {
            if (!controller.signal.aborted) {
                setLoading(false);
            }
        }
    };

    // =====================================================
    // SMART LIVE SEARCH
    // =====================================================

    useEffect(() => {
        const text = query.trim();

        // Empty search
        if (!text) {
            setSongs([]);
            setSearched(false);
            setLoading(false);
            return;
        }

        // Very short text
        if (text.length < 1) {
            return;
        }

        const timer = setTimeout(() => {
            searchSongs(text);
        }, 300);

        return () => {
            clearTimeout(timer);
        };
    }, [query]);

    // =====================================================
    // FORM SEARCH
    // =====================================================

    const handleSearch = async (e) => {
        e.preventDefault();

        const searchText = query.trim();

        if (!searchText) {
            return;
        }

        // Mobile keyboard immediately hide
        hideKeyboard();

        // Search immediately without waiting debounce
        await searchSongs(searchText);
    };

    // =====================================================
    // CLEAR SEARCH
    // =====================================================

    const clearSearch = () => {
        setQuery("");
        setSongs([]);
        setSearched(false);
        setLoading(false);

        // Cancel current request
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }

        // Focus search box again
        setTimeout(() => {
            inputRef.current?.focus();
        }, 50);
    };

    return (
        <main className="min-h-screen bg-black text-white">
            <div className="mx-auto max-w-7xl px-4 py-6 pb-32 md:px-8 md:py-10">

                {/* =====================================================
                    TITLE
                ===================================================== */}

                <div className="mb-6">
                    <div className="flex items-center gap-3">
                        <div
                            className="
                                flex h-11 w-11
                                items-center justify-center
                                rounded-2xl
                                border
                                bg-[var(--theme-soft)]
                                shadow-[0_0_20px_var(--theme-glow)]
                            "
                            style={{
                                borderColor:
                                    "var(--theme-border)",
                            }}
                        >
                            <SearchIcon
                                size={20}
                                style={{
                                    color:
                                        "var(--theme-light)",
                                }}
                            />
                        </div>

                        <div>
                            <h1 className="text-3xl font-black tracking-tight md:text-4xl">
                                Search 🎵
                            </h1>

                            <p className="mt-1 text-sm text-zinc-500 md:text-base">
                                Find songs, artists, albums and genres.
                            </p>
                        </div>
                    </div>
                </div>

                {/* =====================================================
                    SEARCH BOX
                ===================================================== */}

                <form
                    onSubmit={handleSearch}
                    className="mb-8"
                >
                    <div className="flex gap-2">

                        {/* INPUT */}

                        <div className="relative flex-1">
                            <SearchIcon
                                size={20}
                                className="
                                    absolute
                                    left-4
                                    top-1/2
                                    -translate-y-1/2
                                    text-zinc-500
                                    pointer-events-none
                                "
                            />

                            <input
                                ref={inputRef}
                                type="search"
                                value={query}
                                onChange={(e) =>
                                    setQuery(
                                        e.target.value
                                    )
                                }
                                placeholder="Search songs, artists, albums..."
                                autoComplete="off"
                                autoCorrect="off"
                                spellCheck="false"
                                className="
                                    h-13
                                    w-full
                                    rounded-2xl
                                    border
                                    bg-zinc-900
                                    pl-12
                                    pr-12
                                    text-white
                                    outline-none
                                    transition

                                    placeholder:text-zinc-600

                                    focus:bg-zinc-950
                                "
                                style={{
                                    borderColor:
                                        query
                                            ? "var(--theme-border)"
                                            : "rgba(255,255,255,0.10)",
                                    boxShadow:
                                        query
                                            ? "0 0 20px var(--theme-glow)"
                                            : "none",
                                }}
                            />

                            {/* LOADING */}

                            {loading && (
                                <Loader2
                                    size={19}
                                    className="
                                        absolute
                                        right-4
                                        top-1/2
                                        -translate-y-1/2
                                        animate-spin
                                    "
                                    style={{
                                        color:
                                            "var(--theme-light)",
                                    }}
                                />
                            )}

                            {/* CLEAR BUTTON */}

                            {!loading && query && (
                                <button
                                    type="button"
                                    onClick={clearSearch}
                                    className="
                                        absolute
                                        right-2
                                        top-1/2
                                        flex
                                        h-9
                                        w-9
                                        -translate-y-1/2
                                        items-center
                                        justify-center
                                        rounded-xl
                                        text-zinc-500
                                        transition
                                        hover:bg-white/10
                                        hover:text-white
                                    "
                                >
                                    <X size={18} />
                                </button>
                            )}
                        </div>

                        {/* SEARCH BUTTON */}

                        <button
                            type="submit"
                            disabled={
                                loading ||
                                !query.trim()
                            }
                            className="
                                flex
                                h-13
                                shrink-0
                                items-center
                                justify-center
                                gap-2
                                rounded-2xl
                                px-5
                                font-bold
                                text-white
                                transition
                                active:scale-95
                                disabled:cursor-not-allowed
                                disabled:opacity-40
                            "
                            style={{
                                backgroundColor:
                                    "var(--theme)",
                                boxShadow:
                                    "0 0 20px var(--theme-glow)",
                            }}
                        >
                            {loading ? (
                                <Loader2
                                    size={18}
                                    className="animate-spin"
                                />
                            ) : (
                                <SearchIcon size={18} />
                            )}

                            <span className="hidden sm:inline">
                                {loading
                                    ? "Searching..."
                                    : "Search"}
                            </span>
                        </button>
                    </div>

                    {/* LIVE SEARCH INFO */}

                    {query.trim() && (
                        <div className="mt-3 flex items-center gap-2 px-1">
                            <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{
                                    backgroundColor:
                                        "var(--theme)",
                                    boxShadow:
                                        "0 0 8px var(--theme-glow)",
                                }}
                            />

                            <p className="text-[11px] text-zinc-600">
                                Live search enabled
                            </p>

                            {query.trim().length > 0 && (
                                <span className="text-[11px] text-zinc-700">
                                    •
                                </span>
                            )}

                            <p className="truncate text-[11px] text-zinc-600">
                                Searching for "{query.trim()}"
                            </p>
                        </div>
                    )}
                </form>

                {/* =====================================================
                    SEARCHING
                ===================================================== */}

                {loading && songs.length === 0 && (
                    <div className="py-12 text-center">
                        <div
                            className="
                                mx-auto
                                flex
                                h-16
                                w-16
                                items-center
                                justify-center
                                rounded-2xl
                                border
                            "
                            style={{
                                backgroundColor:
                                    "var(--theme-soft)",
                                borderColor:
                                    "var(--theme-border)",
                            }}
                        >
                            <Loader2
                                size={28}
                                className="animate-spin"
                                style={{
                                    color:
                                        "var(--theme-light)",
                                }}
                            />
                        </div>

                        <p className="mt-4 text-sm text-zinc-500">
                            Finding music...
                        </p>
                    </div>
                )}

                {/* =====================================================
                    NO RESULTS
                ===================================================== */}

                {!loading &&
                    searched &&
                    songs.length === 0 && (
                        <div className="py-14 text-center">

                            <div
                                className="
                                    mx-auto
                                    flex
                                    h-20
                                    w-20
                                    items-center
                                    justify-center
                                    rounded-3xl
                                    border
                                "
                                style={{
                                    backgroundColor:
                                        "var(--theme-soft)",
                                    borderColor:
                                        "var(--theme-border)",
                                }}
                            >
                                <Music2
                                    size={32}
                                    style={{
                                        color:
                                            "var(--theme-light)",
                                    }}
                                />
                            </div>

                            <h2 className="mt-5 text-lg font-bold">
                                No songs found
                            </h2>

                            <p className="mt-2 text-sm text-zinc-500">
                                Try another song, artist,
                                album or genre.
                            </p>
                        </div>
                    )}

                {/* =====================================================
                    RESULTS
                ===================================================== */}

                {!loading && songs.length > 0 && (
                    <section>

                        {/* RESULT HEADER */}

                        <div className="mb-5 flex items-end justify-between">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-xl font-black">
                                        Search Results
                                    </h2>

                                    <span
                                        className="
                                            rounded-full
                                            border
                                            px-2
                                            py-0.5
                                            text-[10px]
                                            font-semibold
                                        "
                                        style={{
                                            color:
                                                "var(--theme-light)",
                                            backgroundColor:
                                                "var(--theme-soft)",
                                            borderColor:
                                                "var(--theme-border)",
                                        }}
                                    >
                                        {songs.length}
                                    </span>
                                </div>

                                <p className="mt-1 text-xs text-zinc-600">
                                    Results for "{query.trim()}"
                                </p>
                            </div>

                            <Music2
                                size={20}
                                style={{
                                    color:
                                        "var(--theme-light)",
                                }}
                            />
                        </div>

                        {/* SONG GRID */}

                        <div
                            className="
                                grid
                                grid-cols-2
                                gap-4
                                sm:grid-cols-3
                                md:grid-cols-4
                                lg:grid-cols-5
                            "
                        >
                            {songs.map((song) => (
                                <SongCard
                                    key={song._id}
                                    song={song}
                                />
                            ))}
                        </div>
                    </section>
                )}

                {/* =====================================================
                    INITIAL STATE
                ===================================================== */}

                {!searched &&
                    !query.trim() && (
                        <div className="flex min-h-[35vh] flex-col items-center justify-center text-center">

                            <div
                                className="
                                    flex
                                    h-20
                                    w-20
                                    items-center
                                    justify-center
                                    rounded-3xl
                                    border
                                "
                                style={{
                                    backgroundColor:
                                        "var(--theme-soft)",
                                    borderColor:
                                        "var(--theme-border)",
                                    boxShadow:
                                        "0 0 30px var(--theme-glow)",
                                }}
                            >
                                <SearchIcon
                                    size={34}
                                    style={{
                                        color:
                                            "var(--theme-light)",
                                    }}
                                />
                            </div>

                            <h2 className="mt-5 text-lg font-bold">
                                Search your music
                            </h2>

                            <p className="mt-2 max-w-sm text-sm text-zinc-500">
                                Start typing to instantly find
                                songs, artists, albums and genres.
                            </p>
                        </div>
                    )}
            </div>
        </main>
    );
}

export default Search;