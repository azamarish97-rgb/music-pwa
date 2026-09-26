import { useEffect, useState } from "react";

console.log("🔥 NEW HOME.JSX LOADED");

import API_URL from "../api/api";

import {
    Flame,
    Sparkles,
    Music2,
    ChevronRight,
    Play,
    Pause,
    Video,
} from "lucide-react";

import SongCard from "../components/SongCard";

function Home() {
    const [homeData, setHomeData] = useState({
        featured: [],
        trending: [],
        newReleases: [],
        posters: [],
        videoPosters: [],
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [playingVideo, setPlayingVideo] = useState(null);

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
    // VIDEO URL
    // ===============================

    const getVideoUrl = (url) => {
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

                console.log("🔥 HOME DATA:", data);
                console.log("🔥 VIDEO POSTERS:", data.videoPosters);
                console.log(
                    "🔥 VIDEO COUNT:",
                    data.videoPosters?.length
                );
                console.log("🔥 API URL:", API_URL);

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        "Failed to load home"
                    );
                }

                setHomeData({
                    featured:
                        Array.isArray(data.featured)
                            ? data.featured
                            : [],

                    trending:
                        Array.isArray(data.trending)
                            ? data.trending
                            : [],

                    newReleases:
                        Array.isArray(data.newReleases)
                            ? data.newReleases
                            : [],

                    posters:
                        Array.isArray(data.posters)
                            ? data.posters
                            : [],

                    videoPosters:
                        Array.isArray(data.videoPosters)
                            ? data.videoPosters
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
    // VIDEO PLAY / PAUSE
    // ===============================

    const handleVideoPlay = (video) => {
        if (!video?.videoUrl) {
            return;
        }

        setPlayingVideo(video._id);
    };

    const handleVideoPause = () => {
        setPlayingVideo(null);
    };

    // ===============================
    // VIDEO SLIDER
    // ===============================

    const renderVideoPosters = () => {
        if (
            !Array.isArray(homeData.videoPosters) ||
            homeData.videoPosters.length === 0
        ) {
            return null;
        }

        return (


            
            <section className="mb-12">
                {/* SECTION HEADER */}
                <div className="mb-5 flex items-end justify-between gap-4">
                    <div className="flex items-center gap-3">
                        {/* Icon */}
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-400/20 bg-gradient-to-br from-fuchsia-500/20 to-violet-500/10 shadow-lg shadow-fuchsia-500/10">
                            <Video
                                size={20}
                                className="text-fuchsia-300"
                            />
                        </div>

                        {/* Title */}
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-xl font-black tracking-tight text-white">
                                    Video Highlights
                                </h2>

                                <span className="rounded-full bg-fuchsia-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-fuchsia-300">
                                    HD
                                </span>
                            </div>

                            <p className="mt-1 text-sm text-zinc-500">
                                Watch the latest music videos
                            </p>
                        </div>
                    </div>

                    {/* Video Count */}
                    <div className="hidden items-center gap-2 rounded-full border border-fuchsia-400/10 bg-fuchsia-400/5 px-3 py-2 text-xs font-semibold text-fuchsia-200 sm:flex">
                        <Video size={13} />
                        {homeData.videoPosters.length} videos
                    </div>
                </div>

                {/* VIDEO SLIDER */}
                <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory">
                    {homeData.videoPosters.map((video) => {
                        const isPlaying = playingVideo === video._id;

                        return (
                            <div
                                key={video._id}
                                className="
                        group relative
                        min-w-[88%]
                        snap-start
                        overflow-hidden
                        rounded-[24px]
                        border border-fuchsia-400/10
                        bg-gradient-to-br
                        from-[#171225]
                        via-[#11101c]
                        to-[#0d0d14]
                        shadow-xl
                        shadow-black/30
                        transition-all duration-300
                        hover:-translate-y-1
                        hover:border-fuchsia-400/25
                        hover:shadow-2xl
                        hover:shadow-fuchsia-500/10
                        sm:min-w-[62%]
                        md:min-w-[46%]
                        lg:min-w-[32%]
                    "
                            >
                                {/* VIDEO / THUMBNAIL */}
                                <div className="relative aspect-video overflow-hidden bg-black">
                                    {isPlaying ? (
                                        <video
                                            src={getVideoUrl(video.videoUrl)}
                                            poster={getImageUrl(video.thumbnailUrl)}
                                            className="h-full w-full object-cover"
                                            controls
                                            autoPlay
                                            playsInline
                                            onPause={() =>
                                                setPlayingVideo(null)
                                            }
                                            onEnded={() =>
                                                setPlayingVideo(null)
                                            }
                                        />
                                    ) : (
                                        <>
                                            {/* Thumbnail */}
                                            <img
                                                src={getImageUrl(video.thumbnailUrl)}
                                                alt={
                                                    video.title ||
                                                    "Music video"
                                                }
                                                className="
                                        h-full w-full object-cover
                                        transition duration-700
                                        group-hover:scale-105
                                    "
                                            />

                                            {/* Cinematic Overlay */}
                                            <div className="absolute inset-0 bg-gradient-to-t from-[#09070f] via-black/20 to-black/10" />

                                            {/* Purple Glow */}
                                            <div className="absolute -left-10 -top-10 h-32 w-32 rounded-full bg-fuchsia-500/20 blur-3xl transition duration-500 group-hover:bg-fuchsia-500/30" />

                                            {/* TOP BADGE */}
                                            <div className="absolute left-3 top-3">
                                                <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/55 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-xl">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-400" />
                                                    Music Video
                                                </div>
                                            </div>

                                            {/* PLAY BUTTON */}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleVideoPlay(video)
                                                }
                                                className="
                                        absolute left-1/2 top-1/2
                                        flex h-14 w-14
                                        -translate-x-1/2
                                        -translate-y-1/2
                                        items-center justify-center
                                        rounded-full
                                        border border-white/30
                                        bg-white
                                        text-black
                                        shadow-2xl
                                        shadow-fuchsia-500/20
                                        transition-all duration-300
                                        group-hover:scale-110
                                        hover:bg-fuchsia-50
                                        active:scale-95
                                    "
                                                aria-label="Play video"
                                            >
                                                <Play
                                                    size={22}
                                                    fill="currentColor"
                                                    className="ml-1"
                                                />
                                            </button>

                                            {/* BOTTOM CONTENT OVER IMAGE */}
                                            <div className="absolute inset-x-0 bottom-0 p-4">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[11px] font-semibold text-white/80">
                                                        Watch now
                                                    </span>

                                                    <div className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white backdrop-blur-md">
                                                        <Play
                                                            size={12}
                                                            fill="currentColor"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>

                                {/* CARD INFO */}
                                {(video.title || video.subtitle) && (
                                    <div className="px-4 py-3">
                                        {video.title && (
                                            <h3 className="truncate text-base font-bold tracking-tight text-white">
                                                {video.title}
                                            </h3>
                                        )}

                                        {video.subtitle && (
                                            <p className="mt-0.5 truncate text-xs text-zinc-500">
                                                {video.subtitle}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>
        );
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

        // 5 songs per group

        const songGroups = Array.from(
            {
                length: Math.ceil(
                    songs.length / 5
                ),
            },
            (_, index) =>
                songs.slice(
                    index * 5,
                    index * 5 + 5
                )
        );

        return (
            <section className="mb-14">
                {/* ===============================
                    SECTION HEADER
                =============================== */}

                <div className="mb-5 flex items-end justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                        {/* ICON */}

                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 to-white/[0.03] shadow-lg shadow-black/20">
                            <div className="absolute inset-0 bg-white/[0.03]" />

                            <div className="relative">
                                {icon}
                            </div>
                        </div>

                        {/* TITLE */}

                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h2 className="truncate text-lg font-black tracking-tight text-white sm:text-xl">
                                    {title}
                                </h2>

                                <span className="hidden rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-zinc-500 sm:inline-block">
                                    {songs.length}
                                </span>
                            </div>

                            {subtitle && (
                                <p className="mt-1 truncate text-xs text-zinc-500 sm:text-sm">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* SONG COUNT */}

                    <div className="hidden shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-500 sm:flex">
                        <span>
                            {songs.length} songs
                        </span>

                        <ChevronRight size={14} />
                    </div>
                </div>

                {/* ===============================
                    SONG GROUPS
                =============================== */}

                <div className="space-y-6">
                    {songGroups.map(
                        (group, groupIndex) => (
                            <div
                                key={groupIndex}
                                className="space-y-5"
                            >
                                {/* SONG SCROLLER */}

                                <div
                                    className="
                                        flex
                                        gap-3
                                        overflow-x-auto
                                        pb-1
                                        scrollbar-hide
                                        overscroll-x-contain
                                        snap-x
                                        snap-mandatory
                                    "
                                >
                                    {group.map(
                                        (song) => (
                                            <div
                                                key={
                                                    song._id
                                                }
                                                className="
                                                    w-[calc((100%-12px)/2)]
                                                    shrink-0
                                                    snap-start
                                                "
                                            >
                                                <div className="transition-transform duration-200 active:scale-[0.98]">
                                                    <SongCard
                                                        song={
                                                            song
                                                        }
                                                        playlist={
                                                            songs
                                                        }
                                                    />
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>

                                {/* ===============================
                                    POSTER AFTER 5 SONGS
                                =============================== */}

                                {homeData
                                    .posters
                                    .length > 0 &&
                                    groupIndex <
                                    songGroups.length -
                                    1 && (
                                        <div className="group relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900 shadow-2xl shadow-black/30">
                                            {/* POSTER */}

                                            <button
                                                onClick={() =>
                                                    handlePosterClick(
                                                        homeData
                                                            .posters[
                                                        groupIndex %
                                                        homeData
                                                            .posters
                                                            .length
                                                        ]
                                                    )
                                                }
                                                className="relative block w-full overflow-hidden text-left"
                                            >
                                                <div className="aspect-[16/6.5] overflow-hidden">
                                                    <img
                                                        src={getImageUrl(
                                                            homeData
                                                                .posters[
                                                                groupIndex %
                                                                homeData
                                                                    .posters
                                                                    .length
                                                            ]
                                                                .imageUrl
                                                        )}
                                                        alt={
                                                            homeData
                                                                .posters[
                                                                groupIndex %
                                                                homeData
                                                                    .posters
                                                                    .length
                                                            ]
                                                                .title ||
                                                            "Featured"
                                                        }
                                                        className="
                                                            h-full
                                                            w-full
                                                            object-cover
                                                            transition
                                                            duration-700
                                                            ease-out
                                                            group-hover:scale-105
                                                        "
                                                    />
                                                </div>

                                                {/* DARK GRADIENT */}

                                                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />

                                                {/* SIDE GRADIENT */}

                                                <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-transparent" />

                                                {/* POSTER CONTENT */}

                                                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
                                                    {homeData
                                                        .posters[
                                                        groupIndex %
                                                        homeData
                                                            .posters
                                                            .length
                                                    ]
                                                        .title && (
                                                            <h3 className="line-clamp-1 text-base font-black tracking-tight text-white drop-shadow-lg sm:text-xl">
                                                                {
                                                                    homeData
                                                                        .posters[
                                                                        groupIndex %
                                                                        homeData
                                                                            .posters
                                                                            .length
                                                                    ]
                                                                        .title
                                                                }
                                                            </h3>
                                                        )}

                                                    {homeData
                                                        .posters[
                                                        groupIndex %
                                                        homeData
                                                            .posters
                                                            .length
                                                    ]
                                                        .subtitle && (
                                                            <p className="mt-1 line-clamp-2 max-w-xl text-xs text-zinc-300 drop-shadow sm:text-sm">
                                                                {
                                                                    homeData
                                                                        .posters[
                                                                        groupIndex %
                                                                        homeData
                                                                            .posters
                                                                            .length
                                                                    ]
                                                                        .subtitle
                                                                }
                                                            </p>
                                                        )}
                                                </div>
                                            </button>

                                            {/* POSTER BORDER GLOW */}

                                            <div className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/5" />
                                        </div>
                                    )}
                            </div>
                        )
                    )}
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

    // ===============================
    // MAIN
    // ===============================

    return (
        <main className="min-h-screen bg-black text-white">
            <div className="mx-auto max-w-7xl px-4 py-6 pb-32 sm:px-6 lg:px-8">
                {/* ===============================
                    PAGE HEADER
                =============================== */}

                <header
                    className="relative mb-8 overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 bg-cover bg-center shadow-2xl"
                    style={{
                        backgroundImage:
                            "url('https://static.vecteezy.com/system/resources/previews/037/044/052/non_2x/ai-generated-studio-shot-of-black-headphones-over-music-note-explosion-background-with-empty-space-for-text-photo.jpg')",
                    }}
                >
                    {/* DARK OVERLAY */}

                    <div className="absolute inset-0 bg-black/70" />

                    {/* GRADIENT */}

                    <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/30" />

                    {/* CONTENT */}

                    <div className="relative z-10 px-6 py-7 sm:px-10 sm:py-9">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-zinc-300">
                            Your Music Space
                        </p>

                        <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl">
                            Discover

                            <span className="ml-2 bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
                                Your Sound 🎧
                            </span>
                        </h1>

                        <p className="mt-2 max-w-lg text-sm leading-5 text-zinc-300">
                            Discover trending tracks,
                            fresh releases and music
                            made for your mood.
                        </p>
                    </div>
                </header>

                {/* ===============================
                    TOP FEATURED POSTERS
                =============================== */}

                {homeData.posters.length > 0 && (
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
                                        className="group relative min-w-[85%] snap-start overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 text-left shadow-xl shadow-black/20 sm:min-w-[55%] md:min-w-[42%] lg:min-w-[32%]"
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
                                                className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                                            />
                                        </div>

                                        {/* GRADIENT */}

                                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                                        {/* TEXT */}

                                        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                                            {poster.title && (
                                                <h3 className="text-base font-black tracking-tight sm:text-lg">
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
                    VIDEO HIGHLIGHTS
                =============================== */}

                {renderVideoPosters()}

                {/* ===============================
                    FEATURED SONGS
                =============================== */}

                {renderSection({
                    title: "Featured Songs",
                    subtitle:
                        "Hand-picked music for you",
                    songs: homeData.featured,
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
                    songs: homeData.trending,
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
                    songs: homeData.newReleases,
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
                    !homeData.posters.length &&
                    !homeData.videoPosters.length && (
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