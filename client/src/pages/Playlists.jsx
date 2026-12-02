import {
    ListMusic,
    Plus,
    Trash2,
    ArrowLeft,
} from "lucide-react";

import {
    useEffect,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

function Playlists() {

    const navigate = useNavigate();

    const { token } = useAuth();

    const [playlists, setPlaylists] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [showCreate, setShowCreate] =
        useState(false);

    const [name, setName] =
        useState("");

    const [description, setDescription] =
        useState("");

    const [creating, setCreating] =
        useState(false);


    // ===============================
    // FETCH PLAYLISTS
    // ===============================

    const fetchPlaylists = async () => {

        try {

            const response =
                await fetch(
                    "https://music-pwa-production.up.railway.app/api/playlists",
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
                    "Failed to load playlists"
                );

            }

            setPlaylists(
                Array.isArray(data)
                    ? data
                    : data.playlists || []
            );

        } catch (error) {

            console.error(
                "Playlist error:",
                error
            );

        } finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        if (token) {
            fetchPlaylists();
        }

    }, [token]);


    // ===============================
    // CREATE PLAYLIST
    // ===============================

    const handleCreate = async (e) => {

        e.preventDefault();

        if (!name.trim()) {

            return;

        }

        setCreating(true);

        try {

            const response =
                await fetch(
                    "https://music-pwa-production.up.railway.app/api/playlists",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json",

                            Authorization:
                                `Bearer ${token}`,
                        },

                        body: JSON.stringify({
                            name:
                                name.trim(),

                            description:
                                description.trim(),
                        }),
                    }
                );

            const data =
                await response.json();

            if (!response.ok) {

                throw new Error(
                    data.message ||
                    "Failed to create playlist"
                );

            }

            setPlaylists(
                (current) => [
                    data.playlist ||
                    data,
                    ...current,
                ]
            );

            setName("");

            setDescription("");

            setShowCreate(false);

        } catch (error) {

            console.error(
                "Create playlist error:",
                error
            );

            alert(
                error.message ||
                "Failed to create playlist."
            );

        } finally {

            setCreating(false);

        }

    };


    // ===============================
    // DELETE PLAYLIST
    // ===============================

    const handleDelete = async (
        playlistId
    ) => {

        const confirmed =
            window.confirm(
                "Delete this playlist?"
            );

        if (!confirmed) {
            return;
        }

        try {

            const response =
                await fetch(
                    `https://music-pwa-production.up.railway.app/api/playlists/${playlistId}`,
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
                    "Failed to delete playlist"
                );

            }

            setPlaylists(
                (current) =>
                    current.filter(
                        (playlist) =>
                            playlist._id !==
                            playlistId
                    )
            );

        } catch (error) {

            console.error(
                "Delete playlist error:",
                error
            );

            alert(
                error.message ||
                "Failed to delete playlist."
            );

        }

    };


    if (loading) {

        return (
            <div className="flex min-h-[70vh] items-center justify-center px-4">
                <p className="text-gray-400">
                    Loading playlists... 🎵
                </p>
            </div>
        );

    }


    return (
        <div className="mx-auto max-w-4xl px-4 py-6 pb-28 md:px-8 md:py-10">

            {/* HEADER */}

            <div className="mb-8">

                <button
                    onClick={() =>
                        navigate(
                            "/library"
                        )
                    }
                    className="mb-5 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />
                    Back to Library
                </button>


                <div className="flex items-center justify-between gap-4">

                    <div className="flex items-center gap-3">

                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900">
                            <ListMusic
                                size={23}
                            />
                        </div>

                        <div>

                            <h1 className="text-3xl font-bold md:text-4xl">
                                My Playlists
                            </h1>

                            <p className="mt-1 text-sm text-gray-400">
                                {playlists.length}{" "}
                                playlists
                            </p>

                        </div>

                    </div>


                    <button
                        onClick={() =>
                            setShowCreate(
                                true
                            )
                        }
                        className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-white px-3 text-sm font-semibold text-black transition hover:bg-gray-200"
                    >
                        <Plus size={18} />

                        <span className="hidden sm:inline">
                            New Playlist
                        </span>
                    </button>

                </div>

            </div>


            {/* CREATE FORM */}

            {showCreate && (

                <div className="mb-6 rounded-2xl border border-white/10 bg-zinc-950 p-5">

                    <h2 className="text-lg font-semibold">
                        Create Playlist
                    </h2>

                    <form
                        onSubmit={
                            handleCreate
                        }
                        className="mt-4 space-y-3"
                    >

                        <input
                            type="text"
                            value={name}
                            onChange={(e) =>
                                setName(
                                    e.target.value
                                )
                            }
                            placeholder="Playlist name"
                            maxLength={100}
                            className="h-12 w-full rounded-xl border border-white/10 bg-zinc-900 px-4 text-white outline-none placeholder:text-gray-600 focus:border-white/30"
                            autoFocus
                        />


                        <textarea
                            value={
                                description
                            }
                            onChange={(e) =>
                                setDescription(
                                    e.target.value
                                )
                            }
                            placeholder="Description (optional)"
                            rows={3}
                            className="w-full resize-none rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-white outline-none placeholder:text-gray-600 focus:border-white/30"
                        />


                        <div className="flex gap-2">

                            <button
                                type="submit"
                                disabled={
                                    creating ||
                                    !name.trim()
                                }
                                className="h-11 rounded-xl bg-white px-5 text-sm font-semibold text-black disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {creating
                                    ? "Creating..."
                                    : "Create"}
                            </button>


                            <button
                                type="button"
                                onClick={() =>
                                    setShowCreate(
                                        false
                                    )
                                }
                                className="h-11 rounded-xl border border-white/10 bg-zinc-900 px-5 text-sm"
                            >
                                Cancel
                            </button>

                        </div>

                    </form>

                </div>

            )}


            {/* EMPTY */}

            {playlists.length === 0 && (

                <div className="rounded-2xl border border-white/10 bg-zinc-950 p-8 text-center">

                    <ListMusic
                        size={42}
                        className="mx-auto text-gray-600"
                    />

                    <h2 className="mt-4 text-lg font-semibold">
                        No playlists yet
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                        Create your first playlist.
                    </p>

                    <button
                        onClick={() =>
                            setShowCreate(
                                true
                            )
                        }
                        className="mt-5 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black"
                    >
                        Create Playlist
                    </button>

                </div>

            )}


            {/* PLAYLISTS */}

            {playlists.length > 0 && (

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                    {playlists.map(
                        (playlist) => (

                            <div
                                key={
                                    playlist._id
                                }
                                className="rounded-2xl border border-white/10 bg-zinc-950 p-4"
                            >

                                <button
                                    onClick={() =>
                                        navigate(
                                            `/playlists/${playlist._id}`
                                        )
                                    }
                                    className="w-full text-left"
                                >

                                    <div className="flex items-center gap-3">

                                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-zinc-900">
                                            <ListMusic
                                                size={27}
                                                className="text-gray-500"
                                            />
                                        </div>


                                        <div className="min-w-0">

                                            <h2 className="truncate font-semibold">
                                                {
                                                    playlist.name
                                                }
                                            </h2>

                                            <p className="mt-1 text-sm text-gray-500">
                                                {
                                                    playlist.songs?.length ||
                                                    0
                                                }{" "}
                                                songs
                                            </p>

                                        </div>

                                    </div>


                                    {playlist.description && (

                                        <p className="mt-3 line-clamp-2 text-sm text-gray-500">
                                            {
                                                playlist.description
                                            }
                                        </p>

                                    )}

                                </button>


                                <button
                                    onClick={() =>
                                        handleDelete(
                                            playlist._id
                                        )
                                    }
                                    className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 text-sm text-gray-400 transition hover:bg-red-500/10 hover:text-red-400"
                                >
                                    <Trash2
                                        size={16}
                                    />
                                    Delete Playlist
                                </button>

                            </div>

                        )
                    )}

                </div>

            )}

        </div>
    );
}

export default Playlists;