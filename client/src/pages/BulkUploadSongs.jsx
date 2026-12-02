import { useState, useRef, useMemo } from "react";
import {
    ArrowLeft,
    UploadCloud,
    Music,
    X,
    CheckCircle2,
    XCircle,
    Loader2,
    RotateCcw,
    ImagePlus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

const API_BASE = "https://music-pwa-production.up.railway.app";

// Ek time pe kitne songs parallel upload honge.
// Zyada karoge to Railway/Cloudinary timeout ya rate-limit kar sakta hai.
// 3-4 safe range hai. Chaho to yahan se badha/ghata sakte ho.
const CONCURRENCY = 3;

// Filename se title/artist guess karta hai.
// Supports: "Artist - Title.mp3" ya sirf "Title.mp3"
function parseFileName(fileName) {
    const nameWithoutExt = fileName.replace(/\.[^/.]+$/, "");

    if (nameWithoutExt.includes(" - ")) {
        const [artist, ...rest] = nameWithoutExt.split(" - ");

        return {
            artist: artist.trim(),
            title: rest.join(" - ").trim(),
        };
    }

    return {
        artist: "",
        title: nameWithoutExt.trim(),
    };
}

function BulkUploadSongs() {
    const navigate = useNavigate();
    const { user, token } = useAuth();

    const fileInputRef = useRef(null);
    const coverInputRef = useRef(null);
    const perItemCoverInputRef = useRef(null);

    const [defaultArtist, setDefaultArtist] = useState("");
    const [defaultAlbum, setDefaultAlbum] = useState("");
    const [defaultGenre, setDefaultGenre] = useState("");
    const [sharedCover, setSharedCover] = useState(null);

    // Kis song ke liye cover pick ho raha hai, per-item cover input ke liye
    const [coverTargetId, setCoverTargetId] = useState(null);

    // Har item: { id, file, title, artist, album, genre, coverFile, coverPreview, status, message }
    // status: pending | uploading | done | error
    const [queue, setQueue] = useState([]);
    const [isUploading, setIsUploading] = useState(false);

    if (user?.role !== "admin") {
        navigate("/", { replace: true });
        return null;
    }

    const handleFilesSelected = (event) => {
        const files = Array.from(event.target.files || []);

        const newItems = files.map((file) => {
            const parsed = parseFileName(file.name);

            return {
                id: `${file.name}-${file.size}-${file.lastModified}`,
                file,
                title: parsed.title,
                artist: parsed.artist || defaultArtist,
                album: defaultAlbum,
                genre: defaultGenre,
                coverFile: null,
                coverPreview: null,
                status: "pending",
                message: "",
            };
        });

        setQueue((current) => [...current, ...newItems]);

        // Same files dobara select karne dene ke liye input reset
        event.target.value = "";
    };

    const updateField = (id, field, value) => {
        setQueue((current) =>
            current.map((item) =>
                item.id === id ? { ...item, [field]: value } : item
            )
        );
    };

    const removeItem = (id) => {
        setQueue((current) => current.filter((item) => item.id !== id));
    };

    const triggerCoverPicker = (id) => {
        setCoverTargetId(id);
        perItemCoverInputRef.current?.click();
    };

    const handlePerItemCoverChange = (event) => {
        const file = event.target.files?.[0];

        if (file && coverTargetId) {
            const previewUrl = URL.createObjectURL(file);

            setQueue((current) =>
                current.map((item) =>
                    item.id === coverTargetId
                        ? { ...item, coverFile: file, coverPreview: previewUrl }
                        : item
                )
            );
        }

        event.target.value = "";
        setCoverTargetId(null);
    };

    const removeItemCover = (id) => {
        setQueue((current) =>
            current.map((item) =>
                item.id === id
                    ? { ...item, coverFile: null, coverPreview: null }
                    : item
            )
        );
    };

    const applyDefaultsToAll = () => {
        setQueue((current) =>
            current.map((item) => ({
                ...item,
                artist: item.artist || defaultArtist,
                album: item.album || defaultAlbum,
                genre: item.genre || defaultGenre,
            }))
        );
    };

    const uploadOne = async (item) => {
        setQueue((current) =>
            current.map((entry) =>
                entry.id === item.id
                    ? { ...entry, status: "uploading", message: "" }
                    : entry
            )
        );

        try {
            const formData = new FormData();

            formData.append("title", item.title || "Untitled");
            formData.append("artist", item.artist || "Unknown Artist");
            formData.append("album", item.album || "");
            formData.append("genre", item.genre || "");
            formData.append("audio", item.file);

            // Song ka apna cover ho to wahi use hoga, warna shared cover
            const coverToUse = item.coverFile || sharedCover;

            if (coverToUse) {
                formData.append("cover", coverToUse);
            }

            const response = await fetch(`${API_BASE}/api/songs/upload`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Upload failed");
            }

            setQueue((current) =>
                current.map((entry) =>
                    entry.id === item.id
                        ? { ...entry, status: "done", message: "" }
                        : entry
                )
            );
        } catch (error) {
            setQueue((current) =>
                current.map((entry) =>
                    entry.id === item.id
                        ? {
                              ...entry,
                              status: "error",
                              message: error.message || "Upload failed",
                          }
                        : entry
                )
            );
        }
    };

    // Simple worker-pool: CONCURRENCY workers, sab shared queue se items uthate hain
    const startUpload = async (itemsToUpload) => {
        setIsUploading(true);

        const pool = [...itemsToUpload];

        const workers = Array.from({ length: CONCURRENCY }).map(async () => {
            while (pool.length > 0) {
                const next = pool.shift();

                if (next) {
                    await uploadOne(next);
                }
            }
        });

        await Promise.all(workers);

        setIsUploading(false);
    };

    const handleUploadAll = () => {
        const pending = queue.filter(
            (item) => item.status === "pending" || item.status === "error"
        );

        if (pending.length === 0) return;

        startUpload(pending);
    };

    const handleRetryFailed = () => {
        const failed = queue.filter((item) => item.status === "error");

        if (failed.length === 0) return;

        startUpload(failed);
    };

    const stats = useMemo(() => {
        return {
            total: queue.length,
            done: queue.filter((item) => item.status === "done").length,
            error: queue.filter((item) => item.status === "error").length,
            pending: queue.filter(
                (item) =>
                    item.status === "pending" || item.status === "uploading"
            ).length,
        };
    }, [queue]);

    const progressPercent =
        stats.total === 0
            ? 0
            : Math.round(((stats.done + stats.error) / stats.total) * 100);

    return (
        <div className="min-h-screen bg-black px-4 py-5 pb-28 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl">
                {/* Header */}
                <div className="mb-6 flex items-center gap-3">
                    <button
                        onClick={() => navigate("/admin/songs")}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 transition hover:bg-zinc-800"
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <div>
                        <h1 className="text-2xl font-bold sm:text-3xl">
                            Bulk Upload Songs
                        </h1>

                        <p className="mt-1 text-sm text-zinc-500">
                            Ek saath kai songs select karke upload karein
                        </p>
                    </div>
                </div>

                {/* Defaults applied to all */}
                <div className="mb-5 rounded-2xl border border-white/10 bg-zinc-950 p-4">
                    <h2 className="mb-3 text-sm font-semibold text-zinc-300">
                        Default values (sabhi songs pe apply karne ke liye)
                    </h2>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <input
                            type="text"
                            placeholder="Artist"
                            value={defaultArtist}
                            onChange={(e) => setDefaultArtist(e.target.value)}
                            className="rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm outline-none placeholder:text-zinc-600 focus:border-white/20"
                        />

                        <input
                            type="text"
                            placeholder="Album"
                            value={defaultAlbum}
                            onChange={(e) => setDefaultAlbum(e.target.value)}
                            className="rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm outline-none placeholder:text-zinc-600 focus:border-white/20"
                        />

                        <input
                            type="text"
                            placeholder="Genre"
                            value={defaultGenre}
                            onChange={(e) => setDefaultGenre(e.target.value)}
                            className="rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm outline-none placeholder:text-zinc-600 focus:border-white/20"
                        />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                        <button
                            onClick={applyDefaultsToAll}
                            className="rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-700"
                        >
                            Apply to empty fields below
                        </button>

                        <button
                            onClick={() => coverInputRef.current?.click()}
                            className="rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-700"
                            title="Ye cover un songs ke liye use hoga jinka apna alag cover set nahi kiya"
                        >
                            {sharedCover
                                ? "Default cover selected ✓"
                                : "Set default cover (fallback)"}
                        </button>

                        <input
                            ref={coverInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                                setSharedCover(e.target.files?.[0] || null)
                            }
                        />
                    </div>
                </div>

                {/* File picker */}
                <div className="mb-5 rounded-2xl border-2 border-dashed border-white/10 bg-zinc-950 p-8 text-center">
                    <UploadCloud
                        size={32}
                        className="mx-auto mb-3 text-zinc-500"
                    />

                    <p className="mb-4 text-sm text-zinc-400">
                        200-300 audio files ek saath select kar sakte hain
                        (Ctrl/Cmd + A ya drag-select)
                    </p>

                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black"
                    >
                        Select Audio Files
                    </button>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="audio/*"
                        multiple
                        className="hidden"
                        onChange={handleFilesSelected}
                    />
                </div>

                {/* Hidden input jo per-song cover pick karne ke liye reuse hota hai */}
                <input
                    ref={perItemCoverInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePerItemCoverChange}
                />

                {/* Progress + actions */}
                {queue.length > 0 && (
                    <div className="mb-5 rounded-2xl border border-white/10 bg-zinc-950 p-4">
                        <div className="mb-2 flex items-center justify-between text-sm">
                            <span className="text-zinc-400">
                                {stats.done} done • {stats.error} failed •{" "}
                                {stats.pending} pending / {stats.total} total
                            </span>

                            <span className="font-semibold">
                                {progressPercent}%
                            </span>
                        </div>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
                            <div
                                className="h-full bg-white transition-all"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>

                        <div className="mt-4 flex flex-wrap gap-3">
                            <button
                                onClick={handleUploadAll}
                                disabled={isUploading}
                                className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black disabled:opacity-50"
                            >
                                {isUploading ? "Uploading..." : "Upload All"}
                            </button>

                            {stats.error > 0 && (
                                <button
                                    onClick={handleRetryFailed}
                                    disabled={isUploading}
                                    className="flex items-center gap-2 rounded-xl bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-zinc-700 disabled:opacity-50"
                                >
                                    <RotateCcw size={15} />
                                    Retry Failed ({stats.error})
                                </button>
                            )}

                            <button
                                onClick={() => setQueue([])}
                                disabled={isUploading}
                                className="rounded-xl bg-red-500/10 px-5 py-2.5 text-sm font-semibold text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                            >
                                Clear List
                            </button>
                        </div>
                    </div>
                )}

                {/* Queue list */}
                {queue.length > 0 && (
                    <div className="space-y-2">
                        {queue.map((item) => (
                            <div
                                key={item.id}
                                className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-zinc-950 p-3 sm:flex-row sm:items-center"
                            >
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900">
                                    {item.status === "done" && (
                                        <CheckCircle2
                                            size={18}
                                            className="text-green-400"
                                        />
                                    )}

                                    {item.status === "error" && (
                                        <XCircle
                                            size={18}
                                            className="text-red-400"
                                        />
                                    )}

                                    {item.status === "uploading" && (
                                        <Loader2
                                            size={18}
                                            className="animate-spin text-zinc-400"
                                        />
                                    )}

                                    {item.status === "pending" && (
                                        <Music
                                            size={18}
                                            className="text-zinc-600"
                                        />
                                    )}
                                </div>

                                {/* Is song ka apna cover (optional) */}
                                <button
                                    type="button"
                                    onClick={() => triggerCoverPicker(item.id)}
                                    disabled={
                                        item.status === "uploading" ||
                                        item.status === "done"
                                    }
                                    title={
                                        item.coverFile
                                            ? "Cover badalne ke liye click karo"
                                            : "Is song ka apna cover chuno"
                                    }
                                    className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-zinc-900 disabled:opacity-50"
                                >
                                    {item.coverPreview ? (
                                        <img
                                            src={item.coverPreview}
                                            alt="Cover"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center">
                                            <ImagePlus
                                                size={15}
                                                className="text-zinc-600"
                                            />
                                        </div>
                                    )}
                                </button>

                                {item.coverFile &&
                                    item.status !== "uploading" &&
                                    item.status !== "done" && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                removeItemCover(item.id)
                                            }
                                            className="shrink-0 rounded-lg bg-zinc-900 p-1.5 text-zinc-500 hover:bg-zinc-800"
                                            title="Cover hatao"
                                        >
                                            <X size={12} />
                                        </button>
                                    )}

                                <input
                                    type="text"
                                    value={item.title}
                                    onChange={(e) =>
                                        updateField(
                                            item.id,
                                            "title",
                                            e.target.value
                                        )
                                    }
                                    placeholder="Title"
                                    disabled={
                                        item.status === "uploading" ||
                                        item.status === "done"
                                    }
                                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-2 text-sm outline-none disabled:opacity-50"
                                />

                                <input
                                    type="text"
                                    value={item.artist}
                                    onChange={(e) =>
                                        updateField(
                                            item.id,
                                            "artist",
                                            e.target.value
                                        )
                                    }
                                    placeholder="Artist"
                                    disabled={
                                        item.status === "uploading" ||
                                        item.status === "done"
                                    }
                                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-2 text-sm outline-none disabled:opacity-50"
                                />

                                <input
                                    type="text"
                                    value={item.album}
                                    onChange={(e) =>
                                        updateField(
                                            item.id,
                                            "album",
                                            e.target.value
                                        )
                                    }
                                    placeholder="Album"
                                    disabled={
                                        item.status === "uploading" ||
                                        item.status === "done"
                                    }
                                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-2 text-sm outline-none disabled:opacity-50"
                                />

                                <input
                                    type="text"
                                    value={item.genre}
                                    onChange={(e) =>
                                        updateField(
                                            item.id,
                                            "genre",
                                            e.target.value
                                        )
                                    }
                                    placeholder="Genre"
                                    disabled={
                                        item.status === "uploading" ||
                                        item.status === "done"
                                    }
                                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-2 text-sm outline-none disabled:opacity-50"
                                />

                                {item.status === "error" && (
                                    <span className="text-xs text-red-400">
                                        {item.message}
                                    </span>
                                )}

                                {item.status !== "uploading" && (
                                    <button
                                        onClick={() => removeItem(item.id)}
                                        className="shrink-0 rounded-lg bg-zinc-900 p-2 text-zinc-500 hover:bg-zinc-800"
                                    >
                                        <X size={15} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default BulkUploadSongs;
