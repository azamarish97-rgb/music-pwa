import { useEffect, useState } from "react";

import {
    Flame,
    Sparkles,
    Music2,
    ChevronRight,
} from "lucide-react";

import SongCard from "../components/SongCard";

function Home() {
    const [homeData, setHomeData] = useState({
        featured: [],
        trending: [],
        newReleases: [],
        posters: [],
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const API_URL = "http://localhost:5000";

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
    // LOAD HOME DATA
    // ===============================

    useEffect(() => {
        const loadHome = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(
                    `${API_URL}/api/home`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        "Failed to load home"
                    );
                }

                setHomeData({
                    featured:
                        Array.isArray(
                            data.featured
                        )
                            ? data.featured
                            : [],

                    trending:
                        Array.isArray(
                            data.trending
                        )
                            ? data.trending
                            : [],

                    newReleases:
                        Array.isArray(
                            data.newReleases
                        )
                            ? data.newReleases
                            : [],

                    posters:
                        Array.isArray(
                            data.posters
                        )
                            ? data.posters
                            : [],
                });
            } catch (error) {
                console.error(
                    "Home load error:",
                    error
                );

                setError(
                    error.message ||
                    "Failed to load music"
                );
            } finally {
                setLoading(false);
            }
        };

        loadHome();
    }, []);

    // ===============================
    // POSTER CLICK
    // ===============================

    const handlePosterClick = (poster) => {
        if (!poster?.link) {
            return;
        }

        const link = poster.link.trim();

        if (!link) {
            return;
        }

        if (
            link.startsWith("http://") ||
            link.startsWith("https://")
        ) {
            window.open(
                link,
                "_blank",
                "noopener,noreferrer"
            );

            return;
        }

        window.location.href = link;
    };

    // ===============================
    // SECTION
    // ===============================

    const renderSection = ({
        title,
        subtitle,
        songs,
        icon,
    }) => {
        if (!songs?.length) {
            return null;
        }

        return (
            <section className="mb-10">

                {/* SECTION HEADER */}

                <div className="mb-4 flex items-end justify-between gap-3">

                    <div className="flex min-w-0 items-center gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                            {icon}
                        </div>

                        <div className="min-w-0">

                            <h2 className="truncate text-lg font-bold text-white sm:text-xl">
                                {title}
                            </h2>

                            {subtitle && (
                                <p className="mt-0.5 truncate text-xs text-zinc-500 sm:text-sm">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="hidden items-center gap-1 text-xs text-zinc-500 sm:flex">
                        <span>
                            {songs.length} songs
                        </span>

                        <ChevronRight
                            size={15}
                        />
                    </div>
                </div>

                {/* SONG GRID */}

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {songs.map((song) => (
                        <SongCard
                            key={song._id}
                            song={song}
                        />
                    ))}
                </div>
            </section>
        );
    };

    // ===============================
    // LOADING
    // ===============================

    if (loading) {
        return (
            <main className="min-h-screen bg-black px-4 py-6 text-white sm:px-6">

                <div className="mx-auto max-w-7xl">

                    {/* HEADER SKELETON */}

                    <div className="mb-8">

                        <div className="h-8 w-48 animate-pulse rounded-lg bg-zinc-800" />

                        <div className="mt-3 h-4 w-72 animate-pulse rounded bg-zinc-900" />
                    </div>

                    {/* CARD SKELETON */}

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">

                        {Array.from({
                            length: 6,
                        }).map((_, index) => (
                            <div
                                key={index}
                                className="overflow-hidden rounded-2xl border border-white/5 bg-zinc-900"
                            >
                                <div className="aspect-square animate-pulse bg-zinc-800" />

                                <div className="space-y-2 p-3">
                                    <div className="h-4 animate-pulse rounded bg-zinc-800" />

                                    <div className="h-3 w-2/3 animate-pulse rounded bg-zinc-800" />

                                    <div className="h-9 animate-pulse rounded-lg bg-zinc-800" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        );
    }

    // ===============================
    // ERROR
    // ===============================

    if (error) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-black px-4 text-white">

                <div className="w-full max-w-md rounded-2xl border border-red-500/20 bg-zinc-900 p-6 text-center">

                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-red-400">
                        <Music2 size={26} />
                    </div>

                    <h2 className="mt-4 text-lg font-semibold">
                        Something went wrong
                    </h2>

                    <p className="mt-2 text-sm text-zinc-500">
                        {error}
                    </p>

                    <button
                        onClick={() =>
                            window.location.reload()
                        }
                        className="mt-5 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200"
                    >
                        Try again
                    </button>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-black text-white">

            <div className="mx-auto max-w-7xl px-4 py-6 pb-32 sm:px-6 lg:px-8">

                {/* ===============================
                    PAGE HEADER
                =============================== */}

                <header className="mb-8">

                    <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">
                        Your music space
                    </p>

                    <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
                        Discover Music
                        <span className="ml-2">
                            🎵
                        </span>
                    </h1>

                    <p className="mt-2 max-w-xl text-sm text-zinc-500 sm:text-base">
                        Listen to your favorite songs,
                        discover new music and build
                        your own collection.
                    </p>
                </header>

                {/* ===============================
                    POSTERS
                =============================== */}

                {homeData.posters.length >
                    0 && (
                        <section className="mb-10">

                            <div className="mb-4 flex items-center justify-between">

                                <div>
                                    <h2 className="text-lg font-bold sm:text-xl">
                                        Featured
                                    </h2>

                                    <p className="mt-1 text-xs text-zinc-500 sm:text-sm">
                                        Discover something new
                                    </p>
                                </div>

                                <Sparkles
                                    size={20}
                                    className="text-zinc-500"
                                />
                            </div>

                            <div className="flex snap-x gap-4 overflow-x-auto pb-2 scrollbar-hide">

                                {homeData.posters.map(
                                    (poster) => (
                                        <button
                                            key={
                                                poster._id
                                            }
                                            onClick={() =>
                                                handlePosterClick(
                                                    poster
                                                )
                                            }
                                            className="group relative min-w-[85%] snap-start overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 text-left sm:min-w-[55%] md:min-w-[42%] lg:min-w-[32%]"
                                        >

                                            <div className="aspect-[16/7] overflow-hidden">

                                                <img
                                                    src={getImageUrl(
                                                        poster.imageUrl
                                                    )}
                                                    alt={
                                                        poster.title ||
                                                        "Featured"
                                                    }
                                                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                                />
                                            </div>

                                            {/* POSTER GRADIENT */}

                                            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                                            {/* POSTER TEXT */}

                                            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">

                                                {poster.title && (
                                                    <h3 className="text-base font-bold sm:text-lg">
                                                        {
                                                            poster.title
                                                        }
                                                    </h3>
                                                )}

                                                {poster.subtitle && (
                                                    <p className="mt-1 line-clamp-2 text-xs text-zinc-300 sm:text-sm">
                                                        {
                                                            poster.subtitle
                                                        }
                                                    </p>
                                                )}
                                            </div>
                                        </button>
                                    )
                                )}
                            </div>
                        </section>
                    )}

                {/* ===============================
                    FEATURED SONGS
                =============================== */}

                {renderSection({
                    title: "Featured Songs",
                    subtitle:
                        "Hand-picked music for you",
                    songs:
                        homeData.featured,
                    icon: (
                        <Sparkles
                            size={19}
                            className="text-zinc-300"
                        />
                    ),
                })}

                {/* ===============================
                    TRENDING
                =============================== */}

                {renderSection({
                    title: "Trending Now",
                    subtitle:
                        "Popular songs right now",
                    songs:
                        homeData.trending,
                    icon: (
                        <Flame
                            size={19}
                            className="text-zinc-300"
                        />
                    ),
                })}

                {/* ===============================
                    NEW RELEASES
                =============================== */}

                {renderSection({
                    title: "New Releases",
                    subtitle:
                        "Recently added to Music",
                    songs:
                        homeData.newReleases,
                    icon: (
                        <Music2
                            size={19}
                            className="text-zinc-300"
                        />
                    ),
                })}

                {/* ===============================
                    EMPTY STATE
                =============================== */}

                {!homeData.featured.length &&
                    !homeData.trending.length &&
                    !homeData.newReleases.length &&
                    !homeData.posters.length && (
                        <div className="flex min-h-[45vh] flex-col items-center justify-center text-center">

                            <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-white/10 bg-zinc-900">
                                <Music2
                                    size={34}
                                    className="text-zinc-600"
                                />
                            </div>

                            <h2 className="mt-5 text-lg font-semibold">
                                No music yet
                            </h2>

                            <p className="mt-2 max-w-sm text-sm text-zinc-500">
                                Songs will appear here
                                when they are added to
                                the platform.
                            </p>
                        </div>
                    )}
            </div>
        </main>
    );
}

export default Home;