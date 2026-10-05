import { useEffect, useState } from "react";
import {
    ArrowLeft,
    ImagePlus,
    Trash2,
    Power,
    PowerOff,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function AdminPosters() {
    const navigate = useNavigate();

    const { user, token } = useAuth();

    const [posters, setPosters] = useState([]);

    const [title, setTitle] = useState("");
    const [subtitle, setSubtitle] =
        useState("");
    const [link, setLink] = useState("");
    const [order, setOrder] = useState(0);
    const [image, setImage] = useState(null);

    const [preview, setPreview] =
        useState("");

    const [loading, setLoading] =
        useState(true);

    const [uploading, setUploading] =
        useState(false);

    const [error, setError] = useState("");

    useEffect(() => {
        if (user?.role !== "admin") {
            navigate("/", {
                replace: true,
            });

            return;
        }

        fetchPosters();
    }, [user]);

    const fetchPosters = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                "https://music-pwa-production.up.railway.app/api/admin/posters/all",
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to load posters"
                );
            }

            setPosters(data);
        } catch (error) {
            console.error(
                "Poster loading error:",
                error
            );

            setError(
                error.message ||
                "Failed to load posters"
            );
        } finally {
            setLoading(false);
        }
    };

    const handleImageChange = (
        event
    ) => {
        const file =
            event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert(
                "Please select an image file"
            );
            return;
        }

        if (
            file.size >
            10 * 1024 * 1024
        ) {
            alert(
                "Image must be less than 10MB"
            );
            return;
        }

        setImage(file);

        setPreview(
            URL.createObjectURL(file)
        );
    };

    const handleSubmit = async (
        event
    ) => {
        event.preventDefault();

        if (!image) {
            alert(
                "Please select a poster image"
            );
            return;
        }

        try {
            setUploading(true);

            const formData =
                new FormData();

            formData.append(
                "title",
                title
            );

            formData.append(
                "subtitle",
                subtitle
            );

            formData.append(
                "link",
                link
            );

            formData.append(
                "order",
                order
            );

            formData.append(
                "image",
                image
            );

            const response = await fetch(
                "https://music-pwa-production.up.railway.app/api/admin/posters",
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: formData,
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to create poster"
                );
            }

            setTitle("");
            setSubtitle("");
            setLink("");
            setOrder(0);
            setImage(null);
            setPreview("");

            await fetchPosters();

            alert(
                "Poster created successfully 🎉"
            );
        } catch (error) {
            console.error(
                "Poster upload error:",
                error
            );

            alert(
                error.message ||
                "Failed to create poster"
            );
        } finally {
            setUploading(false);
        }
    };

    const togglePoster = async (
        poster
    ) => {
        try {
            const response = await fetch(
                `https://music-pwa-production.up.railway.app/api/admin/posters/${poster._id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type":
                            "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        active:
                            !poster.active,
                    }),
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to update poster"
                );
            }

            setPosters((current) =>
                current.map((item) =>
                    item._id ===
                        poster._id
                        ? {
                            ...item,
                            active:
                                !item.active,
                        }
                        : item
                )
            );
        } catch (error) {
            console.error(
                "Poster status error:",
                error
            );

            alert(
                error.message ||
                "Failed to update poster"
            );
        }
    };

    const deletePoster = async (
        posterId
    ) => {
        const confirmed =
            window.confirm(
                "Are you sure you want to delete this poster?"
            );

        if (!confirmed) return;

        try {
            const response = await fetch(
                `https://music-pwa-production.up.railway.app/api/admin/posters/${posterId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to delete poster"
                );
            }

            setPosters((current) =>
                current.filter(
                    (item) =>
                        item._id !== posterId
                )
            );
        } catch (error) {
            console.error(
                "Poster delete error:",
                error
            );

            alert(
                error.message ||
                "Failed to delete poster"
            );
        }
    };

    if (user?.role !== "admin") {
        return null;
    }

    return (
        <div className="min-h-screen bg-black px-4 py-5 text-white sm:px-6 lg:px-8">

            {/* Header */}
            <div className="mb-6 flex items-center gap-3">

                <button
                    onClick={() =>
                        navigate("/admin")
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 transition hover:bg-zinc-800"
                >
                    <ArrowLeft size={20} />
                </button>

                <div>
                    <div className="flex items-center gap-2">
                        <ImagePlus size={20} />

                        <h1 className="text-xl font-bold sm:text-2xl">
                            Posters
                        </h1>
                    </div>

                    <p className="text-sm text-zinc-500">
                        Manage Home promotional banners
                    </p>
                </div>

            </div>

            {/* Create Poster */}
            <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-white/10 bg-zinc-900 p-4"
            >

                <h2 className="text-lg font-semibold">
                    Create Poster
                </h2>

                {/* Image */}
                <label className="mt-4 block cursor-pointer">

                    <div className="flex min-h-44 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-white/20 bg-zinc-800">

                        {preview ? (
                            <img
                                src={preview}
                                alt="Poster preview"
                                className="h-full max-h-64 w-full object-cover"
                            />
                        ) : (
                            <div className="text-center text-zinc-500">
                                <ImagePlus
                                    size={32}
                                    className="mx-auto mb-2"
                                />

                                <p className="text-sm">
                                    Select poster image
                                </p>

                                <p className="mt-1 text-xs">
                                    JPG, PNG or WEBP
                                </p>
                            </div>
                        )}

                    </div>

                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={
                            handleImageChange
                        }
                        className="hidden"
                    />

                </label>

                {/* Title */}
                <input
                    type="text"
                    value={title}
                    onChange={(event) =>
                        setTitle(
                            event.target.value
                        )
                    }
                    placeholder="Poster title"
                    className="mt-4 h-12 w-full rounded-xl border border-white/10 bg-zinc-800 px-4 text-white outline-none placeholder:text-zinc-600 focus:border-white/30"
                />

                {/* Subtitle */}
                <input
                    type="text"
                    value={subtitle}
                    onChange={(event) =>
                        setSubtitle(
                            event.target.value
                        )
                    }
                    placeholder="Subtitle"
                    className="mt-3 h-12 w-full rounded-xl border border-white/10 bg-zinc-800 px-4 text-white outline-none placeholder:text-zinc-600 focus:border-white/30"
                />

                {/* Link */}
                <input
                    type="text"
                    value={link}
                    onChange={(event) =>
                        setLink(
                            event.target.value
                        )
                    }
                    placeholder="Optional link"
                    className="mt-3 h-12 w-full rounded-xl border border-white/10 bg-zinc-800 px-4 text-white outline-none placeholder:text-zinc-600 focus:border-white/30"
                />

                {/* Order */}
                <input
                    type="number"
                    min="0"
                    value={order}
                    onChange={(event) =>
                        setOrder(
                            event.target.value
                        )
                    }
                    placeholder="Display order"
                    className="mt-3 h-12 w-full rounded-xl border border-white/10 bg-zinc-800 px-4 text-white outline-none placeholder:text-zinc-600 focus:border-white/30"
                />

                {/* Submit */}
                <button
                    type="submit"
                    disabled={uploading}
                    className="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-white font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50"
                >
                    {uploading
                        ? "Uploading..."
                        : "Create Poster"}
                </button>

            </form>

            {/* Loading */}
            {loading && (
                <div className="py-16 text-center text-zinc-400">
                    Loading posters...
                </div>
            )}

            {/* Error */}
            {!loading && error && (
                <div className="mt-5 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-400">
                    {error}
                </div>
            )}

            {/* Poster List */}
            {!loading &&
                !error &&
                posters.length === 0 && (
                    <div className="mt-5 rounded-2xl bg-zinc-900 py-12 text-center text-zinc-500">
                        No posters yet.
                    </div>
                )}

            {!loading &&
                !error &&
                posters.length > 0 && (
                    <div className="mt-6 space-y-4">

                        {posters.map(
                            (poster) => (
                                <div
                                    key={
                                        poster._id
                                    }
                                    className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900"
                                >

                                    {/* Image */}
                                    <div className="aspect-[16/8] w-full bg-zinc-800">

                                        <img
                                            src={
                                                poster.imageUrl.startsWith(
                                                    "http"
                                                )
                                                    ? poster.imageUrl
                                                    : `https://music-pwa-production.up.railway.app${poster.imageUrl}`
                                            }
                                            alt={
                                                poster.title ||
                                                "Poster"
                                            }
                                            className="h-full w-full object-cover"
                                        />

                                    </div>

                                    {/* Info */}
                                    <div className="p-4">

                                        <div className="flex items-start justify-between gap-3">

                                            <div className="min-w-0">

                                                <h3 className="truncate font-semibold">
                                                    {poster.title ||
                                                        "Untitled Poster"}
                                                </h3>

                                                {poster.subtitle && (
                                                    <p className="mt-1 text-sm text-zinc-400">
                                                        {
                                                            poster.subtitle
                                                        }
                                                    </p>
                                                )}

                                                <p className="mt-2 text-xs text-zinc-600">
                                                    Order:{" "}
                                                    {
                                                        poster.order
                                                    }
                                                </p>

                                            </div>

                                            <div
                                                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${poster.active
                                                        ? "bg-white text-black"
                                                        : "bg-zinc-800 text-zinc-500"
                                                    }`}
                                            >
                                                {poster.active
                                                    ? "Active"
                                                    : "Inactive"}
                                            </div>

                                        </div>

                                        {/* Actions */}
                                        <div className="mt-4 grid grid-cols-2 gap-2">

                                            <button
                                                onClick={() =>
                                                    togglePoster(
                                                        poster
                                                    )
                                                }
                                                className="flex h-10 items-center justify-center gap-2 rounded-xl bg-zinc-800 text-sm transition hover:bg-zinc-700"
                                            >
                                                {poster.active ? (
                                                    <PowerOff
                                                        size={
                                                            16
                                                        }
                                                    />
                                                ) : (
                                                    <Power
                                                        size={
                                                            16
                                                        }
                                                    />
                                                )}

                                                {poster.active
                                                    ? "Deactivate"
                                                    : "Activate"}
                                            </button>

                                            <button
                                                onClick={() =>
                                                    deletePoster(
                                                        poster._id
                                                    )
                                                }
                                                className="flex h-10 items-center justify-center gap-2 rounded-xl bg-red-500/10 text-sm text-red-400 transition hover:bg-red-500/20"
                                            >
                                                <Trash2
                                                    size={
                                                        16
                                                    }
                                                />

                                                Delete
                                            </button>

                                        </div>

                                    </div>

                                </div>
                            )
                        )}

                    </div>
                )}

        </div>
    );
}

export default AdminPosters;