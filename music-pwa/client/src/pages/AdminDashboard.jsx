import { useEffect, useState } from "react";

import {
    Users,
    Music,
    Star,
    TrendingUp,
    ShieldCheck,
    ArrowLeft,
    ImagePlus,
    Video,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function AdminDashboard() {
    const navigate = useNavigate();
    const { user, token } = useAuth();

    const [users, setUsers] = useState([]);
    const [songs, setSongs] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (user?.role !== "admin") {
            navigate("/", {
                replace: true,
            });

            return;
        }

        fetchDashboard();
    }, [user]);

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            setError("");

            const [
                usersResponse,
                songsResponse,
            ] = await Promise.all([
                fetch(
                    "https://music-pwa-production.up.railway.app/api/admin/users",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                ),

                fetch(
                    "https://music-pwa-production.up.railway.app/api/admin/songs",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                ),
            ]);

            const usersData =
                await usersResponse.json();

            const songsData =
                await songsResponse.json();

            if (!usersResponse.ok) {
                throw new Error(
                    usersData.message ||
                    "Failed to load users"
                );
            }

            if (!songsResponse.ok) {
                throw new Error(
                    songsData.message ||
                    "Failed to load songs"
                );
            }

            setUsers(usersData);
            setSongs(songsData);
        } catch (error) {
            console.error(
                "Admin dashboard error:",
                error
            );

            setError(
                error.message ||
                "Failed to load dashboard"
            );
        } finally {
            setLoading(false);
        }
    };

    const featuredCount = songs.filter(
        (song) => song.featured
    ).length;

    const trendingCount = songs.filter(
        (song) => song.trending
    ).length;

    if (user?.role !== "admin") {
        return null;
    }

    return (
        <div className="min-h-screen bg-black px-4 py-5 text-white sm:px-6 lg:px-8">
            {/* ===============================
                HEADER
            =============================== */}

            <div className="mb-6 flex items-center gap-3">
                <button
                    onClick={() => navigate("/")}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 transition hover:bg-zinc-800"
                >
                    <ArrowLeft size={20} />
                </button>

                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="text-xl font-bold sm:text-2xl">
                            Admin Dashboard
                        </h1>

                        <ShieldCheck
                            size={20}
                            className="text-zinc-400"
                        />
                    </div>

                    <p className="text-sm text-zinc-500">
                        Music PWA management
                    </p>
                </div>
            </div>

            {/* ===============================
                LOADING
            =============================== */}

            {loading && (
                <div className="py-20 text-center text-zinc-400">
                    Loading dashboard...
                </div>
            )}

            {/* ===============================
                ERROR
            =============================== */}

            {!loading && error && (
                <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-400">
                    {error}
                </div>
            )}

            {/* ===============================
                DASHBOARD
            =============================== */}

            {!loading && !error && (
                <>
                    {/* ===============================
                        STATS
                    =============================== */}

                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {/* USERS */}

                        <div className="rounded-2xl border border-white/10 bg-zinc-900 p-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800">
                                <Users size={20} />
                            </div>

                            <p className="mt-4 text-sm text-zinc-500">
                                Users
                            </p>

                            <p className="mt-1 text-2xl font-bold">
                                {users.length}
                            </p>
                        </div>

                        {/* SONGS */}

                        <div className="rounded-2xl border border-white/10 bg-zinc-900 p-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800">
                                <Music size={20} />
                            </div>

                            <p className="mt-4 text-sm text-zinc-500">
                                Songs
                            </p>

                            <p className="mt-1 text-2xl font-bold">
                                {songs.length}
                            </p>
                        </div>

                        {/* FEATURED */}

                        <div className="rounded-2xl border border-white/10 bg-zinc-900 p-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800">
                                <Star size={20} />
                            </div>

                            <p className="mt-4 text-sm text-zinc-500">
                                Featured
                            </p>

                            <p className="mt-1 text-2xl font-bold">
                                {featuredCount}
                            </p>
                        </div>

                        {/* TRENDING */}

                        <div className="rounded-2xl border border-white/10 bg-zinc-900 p-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800">
                                <TrendingUp size={20} />
                            </div>

                            <p className="mt-4 text-sm text-zinc-500">
                                Trending
                            </p>

                            <p className="mt-1 text-2xl font-bold">
                                {trendingCount}
                            </p>
                        </div>
                    </div>

                    {/* ===============================
                        ADMIN CONTROLS
                    =============================== */}

                    <div className="mt-6">
                        <h2 className="mb-3 text-lg font-semibold">
                            Admin Controls
                        </h2>

                        <div className="grid gap-3 sm:grid-cols-2">
                            {/* USERS */}

                            <button
                                onClick={() =>
                                    navigate(
                                        "/admin/users"
                                    )
                                }
                                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-zinc-900 p-4 text-left transition hover:bg-zinc-800"
                            >
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-800">
                                    <Users size={21} />
                                </div>

                                <div className="min-w-0">
                                    <h3 className="font-semibold">
                                        Manage Users
                                    </h3>

                                    <p className="mt-1 text-sm text-zinc-500">
                                        View all registered users
                                    </p>
                                </div>
                            </button>

                            {/* FEATURED POSTERS */}

                            <button
                                onClick={() =>
                                    navigate(
                                        "/admin/posters"
                                    )
                                }
                                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-zinc-900 p-4 text-left transition hover:bg-zinc-800"
                            >
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-800">
                                    <ImagePlus size={21} />
                                </div>

                                <div className="min-w-0">
                                    <h3 className="font-semibold">
                                        Manage Posters
                                    </h3>

                                    <p className="mt-1 text-sm text-zinc-500">
                                        Manage Home promotional banners
                                    </p>
                                </div>
                            </button>

                            {/* ===============================
                                VIDEO POSTERS
                            =============================== */}

                            <button
                                onClick={() =>
                                    navigate(
                                        "/admin/video-posters"
                                    )
                                }
                                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-zinc-900 p-4 text-left transition hover:bg-zinc-800"
                            >
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-800">
                                    <Video size={21} />
                                </div>

                                <div className="min-w-0">
                                    <h3 className="font-semibold">
                                        Manage Video Posters
                                    </h3>

                                    <p className="mt-1 text-sm text-zinc-500">
                                        Upload video and thumbnail
                                    </p>
                                </div>
                            </button>

                            {/* SONGS */}

                            <button
                                onClick={() =>
                                    navigate(
                                        "/admin/songs"
                                    )
                                }
                                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-zinc-900 p-4 text-left transition hover:bg-zinc-800"
                            >
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-800">
                                    <Music size={21} />
                                </div>

                                <div className="min-w-0">
                                    <h3 className="font-semibold">
                                        Manage Songs
                                    </h3>

                                    <p className="mt-1 text-sm text-zinc-500">
                                        Manage uploaded music
                                    </p>
                                </div>
                            </button>

                            {/* FEATURED SONGS */}

                            <button
                                onClick={() =>
                                    navigate(
                                        "/admin/songs"
                                    )
                                }
                                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-zinc-900 p-4 text-left transition hover:bg-zinc-800"
                            >
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-800">
                                    <Star size={21} />
                                </div>

                                <div className="min-w-0">
                                    <h3 className="font-semibold">
                                        Featured Songs
                                    </h3>

                                    <p className="mt-1 text-sm text-zinc-500">
                                        Manage featured content
                                    </p>
                                </div>
                            </button>

                            {/* TRENDING SONGS */}

                            <button
                                onClick={() =>
                                    navigate(
                                        "/admin/songs"
                                    )
                                }
                                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-zinc-900 p-4 text-left transition hover:bg-zinc-800"
                            >
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-800">
                                    <TrendingUp size={21} />
                                </div>

                                <div className="min-w-0">
                                    <h3 className="font-semibold">
                                        Trending Songs
                                    </h3>

                                    <p className="mt-1 text-sm text-zinc-500">
                                        Manage trending content
                                    </p>
                                </div>
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

export default AdminDashboard;