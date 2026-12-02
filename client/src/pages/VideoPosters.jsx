import { useEffect, useState } from "react";

import {
    ArrowLeft,
    Video,
    ImagePlus,
    Upload,
    Trash2,
    Edit3,
    X,
    Save,
    Eye,
    EyeOff,
    Loader2,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
const API_URL =
    "https://music-pwa-production.up.railway.app";

function VideoPosters() {
    const navigate = useNavigate();
    const { user, token } = useAuth();

    const [videoPosters, setVideoPosters] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [editingId, setEditingId] = useState(null);

    const [title, setTitle] = useState("");
    const [subtitle, setSubtitle] = useState("");
    const [order, setOrder] = useState(0);
    const [active, setActive] = useState(true);

    const [thumbnail, setThumbnail] = useState(null);
    const [video, setVideo] = useState(null);

    const [thumbnailPreview, setThumbnailPreview] = useState("");
    const [videoPreview, setVideoPreview] = useState("");

    useEffect(() => {
        if (user?.role !== "admin") {
            navigate("/", { replace: true });
            return;
        }

        fetchVideoPosters();
    }, [user]);

    const getImageUrl = (url) => {
        if (!url) return "";

        if (
            url.startsWith("http://") ||
            url.startsWith("https://")
        ) {
            return url;
        }

        return `${API_URL}${url}`;
    };

    const getVideoUrl = (url) => {
        if (!url) return "";

        if (
            url.startsWith("http://") ||
            url.startsWith("https://")
        ) {
            return url;
        }

        return `${API_URL}${url}`;
    };

    const fetchVideoPosters = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_URL}/api/video-posters/all`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to load video posters"
                );
            }

            setVideoPosters(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error(
                "Fetch video posters error:",
                error
            );

            setError(
                error.message ||
                "Failed to load video posters"
            );
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setEditingId(null);

        setTitle("");
        setSubtitle("");
        setOrder(0);
        setActive(true);

        setThumbnail(null);
        setVideo(null);

        setThumbnailPreview("");
        setVideoPreview("");

        setError("");
    };

    const handleThumbnailChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        setThumbnail(file);

        const previewUrl =
            URL.createObjectURL(file);

        setThumbnailPreview(previewUrl);
    };

    const handleVideoChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        setVideo(file);

        const previewUrl =
            URL.createObjectURL(file);

        setVideoPreview(previewUrl);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            if (!editingId) {
                if (!thumbnail) {
                    throw new Error(
                        "Please select a thumbnail"
                    );
                }

                if (!video) {
                    throw new Error(
                        "Please select a video"
                    );
                }
            }

            const formData = new FormData();

            formData.append("title", title);
            formData.append("subtitle", subtitle);
            formData.append("order", Number(order));
            formData.append(
                "active",
                active ? "true" : "false"
            );

            if (thumbnail) {
                formData.append(
                    "thumbnail",
                    thumbnail
                );
            }

            if (video) {
                formData.append("video", video);
            }

            const url = editingId
                ? `${API_URL}/api/video-posters/${editingId}`
                : `${API_URL}/api/video-posters`;

            const method = editingId
                ? "PUT"
                : "POST";

            const response = await fetch(url, {
                method,
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to save video poster"
                );
            }

            setSuccess(
                editingId
                    ? "Video poster updated successfully"
                    : "Video poster uploaded successfully"
            );

            resetForm();

            await fetchVideoPosters();
        } catch (error) {
            console.error(
                "Save video poster error:",
                error
            );

            setError(
                error.message ||
                "Failed to save video poster"
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (item) => {
        setEditingId(item._id);

        setTitle(item.title || "");
        setSubtitle(item.subtitle || "");
        setOrder(item.order ?? 0);
        setActive(item.active !== false);

        setThumbnail(null);
        setVideo(null);

        setThumbnailPreview(
            getImageUrl(item.thumbnailUrl)
        );

        setVideoPreview(
            getVideoUrl(item.videoUrl)
        );

        setError("");
        setSuccess("");

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this video poster?"
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            const response = await fetch(
                `${API_URL}/api/video-posters/${id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to delete video poster"
                );
            }

            setSuccess(
                "Video poster deleted successfully"
            );

            await fetchVideoPosters();
        } catch (error) {
            console.error(
                "Delete video poster error:",
                error
            );

            setError(
                error.message ||
                "Failed to delete video poster"
            );
        }
    };

    const handleCancelEdit = () => {
        resetForm();
    };

    if (user?.role !== "admin") {
        return null;
    }

    return (
        <div className="min-h-screen bg-black px-4 py-5 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">

                {/* Header */}
                <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() =>
                                navigate("/admin")
                            }
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 transition hover:bg-zinc-800"
                        >
                            <ArrowLeft size={20} />
                        </button>

                        <div>
                            <h1 className="text-2xl font-bold sm:text-3xl">
                                Video Posters
                            </h1>

                            <p className="mt-1 text-sm text-zinc-500">
                                Manage homepage video slider
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-4 py-3">
                        <Video size={18} />

                        <span className="text-sm text-zinc-300">
                            {videoPosters.length} videos
                        </span>
                    </div>
                </div>

                {/* Messages */}
                {error && (
                    <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                        <span>{error}</span>

                        <button
                            onClick={() => setError("")}
                            className="shrink-0"
                        >
                            <X size={18} />
                        </button>
                    </div>
                )}

                {success && (
                    <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-300">
                        <span>{success}</span>

                        <button
                            onClick={() => setSuccess("")}
                            className="shrink-0"
                        >
                            <X size={18} />
                        </button>
                    </div>
                )}

                {/* Upload Form */}
                <div className="mb-8 rounded-2xl border border-white/10 bg-zinc-950 p-5 sm:p-6">
                    <div className="mb-5 flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-bold">
                                {editingId
                                    ? "Edit Video Poster"
                                    : "Add Video Poster"}
                            </h2>

                            <p className="mt-1 text-sm text-zinc-500">
                                Upload a thumbnail and video
                            </p>
                        </div>

                        {editingId && (
                            <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800"
                            >
                                <X size={16} />
                                Cancel
                            </button>
                        )}
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="space-y-5"
                    >
                        {/* Title / Subtitle */}
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-zinc-300">
                                    Title
                                </label>

                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) =>
                                        setTitle(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Enter video title"
                                    className="w-full rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-white/30"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-zinc-300">
                                    Subtitle
                                </label>

                                <input
                                    type="text"
                                    value={subtitle}
                                    onChange={(e) =>
                                        setSubtitle(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Enter subtitle"
                                    className="w-full rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-white/30"
                                />
                            </div>
                        </div>

                        {/* Order / Active */}
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-zinc-300">
                                    Display Order
                                </label>

                                <input
                                    type="number"
                                    value={order}
                                    onChange={(e) =>
                                        setOrder(
                                            e.target.value
                                        )
                                    }
                                    min="0"
                                    className="w-full rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-sm text-white outline-none focus:border-white/30"
                                />
                            </div>

                            <div className="flex items-end">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setActive(
                                            !active
                                        )
                                    }
                                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 transition ${active
                                            ? "border-green-500/20 bg-green-500/10"
                                            : "border-white/10 bg-zinc-900"
                                        }`}
                                >
                                    <div className="flex items-center gap-3">
                                        {active ? (
                                            <Eye
                                                size={18}
                                            />
                                        ) : (
                                            <EyeOff
                                                size={18}
                                            />
                                        )}

                                        <div className="text-left">
                                            <p className="text-sm font-medium">
                                                {active
                                                    ? "Active"
                                                    : "Inactive"}
                                            </p>

                                            <p className="text-xs text-zinc-500">
                                                {active
                                                    ? "Visible on homepage"
                                                    : "Hidden from homepage"}
                                            </p>
                                        </div>
                                    </div>

                                    <div
                                        className={`h-5 w-9 rounded-full p-1 transition ${active
                                                ? "bg-white"
                                                : "bg-zinc-700"
                                            }`}
                                    >
                                        <div
                                            className={`h-3 w-3 rounded-full bg-black transition ${active
                                                    ? "translate-x-4"
                                                    : "translate-x-0"
                                                }`}
                                        />
                                    </div>
                                </button>
                            </div>
                        </div>

                        {/* Upload Boxes */}
                        <div className="grid gap-5 lg:grid-cols-2">

                            {/* Thumbnail */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-zinc-300">
                                    Thumbnail / Poster
                                    {!editingId && (
                                        <span className="ml-1 text-red-400">
                                            *
                                        </span>
                                    )}
                                </label>

                                <label className="group relative flex min-h-[220px] cursor-pointer overflow-hidden rounded-2xl border border-dashed border-white/15 bg-zinc-900 transition hover:border-white/30">
                                    {thumbnailPreview ? (
                                        <>
                                            <img
                                                src={
                                                    thumbnailPreview
                                                }
                                                alt="Thumbnail preview"
                                                className="absolute inset-0 h-full w-full object-cover"
                                            />

                                            <div className="absolute inset-0 bg-black/50 opacity-0 transition group-hover:opacity-100" />

                                            <div className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
                                                <div className="rounded-xl bg-black/70 px-4 py-3 text-sm">
                                                    Change
                                                    thumbnail
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="m-auto text-center">
                                            <ImagePlus
                                                size={35}
                                                className="mx-auto mb-3 text-zinc-500"
                                            />

                                            <p className="text-sm font-medium text-zinc-300">
                                                Choose thumbnail
                                            </p>

                                            <p className="mt-1 text-xs text-zinc-600">
                                                JPG, PNG or WEBP
                                            </p>
                                        </div>
                                    )}

                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={
                                            handleThumbnailChange
                                        }
                                        className="hidden"
                                    />
                                </label>
                            </div>

                            {/* Video */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-zinc-300">
                                    Video
                                    {!editingId && (
                                        <span className="ml-1 text-red-400">
                                            *
                                        </span>
                                    )}
                                </label>

                                <label className="group relative flex min-h-[220px] cursor-pointer overflow-hidden rounded-2xl border border-dashed border-white/15 bg-zinc-900 transition hover:border-white/30">
                                    {videoPreview ? (
                                        <>
                                            <video
                                                src={
                                                    videoPreview
                                                }
                                                className="absolute inset-0 h-full w-full object-cover"
                                                muted
                                                controls
                                                playsInline
                                            />

                                            <div className="pointer-events-none absolute inset-0 bg-black/10" />

                                            <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-black/70 px-3 py-2 text-xs text-white">
                                                Click to change
                                            </div>
                                        </>
                                    ) : (
                                        <div className="m-auto text-center">
                                            <Upload
                                                size={35}
                                                className="mx-auto mb-3 text-zinc-500"
                                            />

                                            <p className="text-sm font-medium text-zinc-300">
                                                Choose video
                                            </p>

                                            <p className="mt-1 text-xs text-zinc-600">
                                                MP4, WEBM, OGG or MOV
                                            </p>
                                        </div>
                                    )}

                                    <input
                                        type="file"
                                        accept="video/mp4,video/webm,video/ogg,video/quicktime"
                                        onChange={
                                            handleVideoChange
                                        }
                                        className="hidden"
                                    />
                                </label>
                            </div>
                        </div>

                        {/* Submit */}
                        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                            <button
                                type="submit"
                                disabled={saving}
                                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving ? (
                                    <>
                                        <Loader2
                                            size={18}
                                            className="animate-spin"
                                        />

                                        Uploading...
                                    </>
                                ) : editingId ? (
                                    <>
                                        <Save size={18} />

                                        Update Video Poster
                                    </>
                                ) : (
                                    <>
                                        <Upload size={18} />

                                        Upload Video Poster
                                    </>
                                )}
                            </button>

                            {editingId && (
                                <button
                                    type="button"
                                    onClick={
                                        handleCancelEdit
                                    }
                                    className="rounded-xl border border-white/10 bg-zinc-900 px-5 py-3 font-semibold text-white transition hover:bg-zinc-800"
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                {/* Existing Videos */}
                <div>
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="text-xl font-bold">
                                Uploaded Videos
                            </h2>

                            <p className="mt-1 text-sm text-zinc-500">
                                Manage your homepage video slider
                            </p>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex min-h-[250px] items-center justify-center rounded-2xl border border-white/10 bg-zinc-950">
                            <Loader2
                                size={30}
                                className="animate-spin text-zinc-500"
                            />
                        </div>
                    ) : videoPosters.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-white/10 bg-zinc-950 px-6 py-16 text-center">
                            <Video
                                size={40}
                                className="mx-auto mb-4 text-zinc-700"
                            />

                            <h3 className="font-semibold text-zinc-300">
                                No video posters yet
                            </h3>

                            <p className="mt-1 text-sm text-zinc-600">
                                Upload your first video above.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                            {videoPosters.map(
                                (item) => (
                                    <div
                                        key={item._id}
                                        className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-950"
                                    >
                                        {/* Thumbnail */}
                                        <div className="relative aspect-video overflow-hidden bg-zinc-900">
                                            <img
                                                src={getImageUrl(
                                                    item.thumbnailUrl
                                                )}
                                                alt={
                                                    item.title ||
                                                    "Video thumbnail"
                                                }
                                                className="h-full w-full object-cover"
                                            />

                                            <div className="absolute left-3 top-3 flex items-center gap-2">
                                                <span className="rounded-lg bg-black/70 px-2.5 py-1 text-xs text-white">
                                                    #
                                                    {item.order ??
                                                        0}
                                                </span>

                                                <span
                                                    className={`rounded-lg px-2.5 py-1 text-xs ${item.active
                                                            ? "bg-green-500/20 text-green-300"
                                                            : "bg-red-500/20 text-red-300"
                                                        }`}
                                                >
                                                    {item.active
                                                        ? "Active"
                                                        : "Inactive"}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Content */}
                                        <div className="p-4">
                                            <h3 className="truncate font-semibold">
                                                {item.title ||
                                                    "Untitled Video"}
                                            </h3>

                                            {item.subtitle && (
                                                <p className="mt-1 truncate text-sm text-zinc-500">
                                                    {
                                                        item.subtitle
                                                    }
                                                </p>
                                            )}

                                            <div className="mt-4 flex gap-2">
                                                <button
                                                    onClick={() =>
                                                        handleEdit(
                                                            item
                                                        )
                                                    }
                                                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm font-medium transition hover:bg-zinc-800"
                                                >
                                                    <Edit3
                                                        size={
                                                            16
                                                        }
                                                    />

                                                    Edit
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        handleDelete(
                                                            item._id
                                                        )
                                                    }
                                                    className="flex items-center justify-center rounded-xl border border-red-500/10 bg-red-500/10 px-3 py-2.5 text-red-300 transition hover:bg-red-500/20"
                                                >
                                                    <Trash2
                                                        size={
                                                            16
                                                        }
                                                    />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default VideoPosters;