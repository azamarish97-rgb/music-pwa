
import { useEffect, useRef, useState } from "react";

import {
    Upload as UploadIcon,
    Music,
    Image as ImageIcon,
    X,
    Film,
} from "lucide-react";

import API_URL from "../api/api";

function ReelUpload() {
    const [title, setTitle] = useState("");
    const [audio, setAudio] = useState(null);
    const [cover, setCover] = useState(null);
    const [coverPreview, setCoverPreview] = useState("");

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    const audioInputRef = useRef(null);
    const coverInputRef = useRef(null);

    const MAX_AUDIO_SIZE = 500 * 1024;
    const MAX_COVER_SIZE = 20 * 1024;

    // Cover preview cleanup
    useEffect(() => {
        if (!cover) {
            setCoverPreview("");
            return;
        }

        const previewURL = URL.createObjectURL(cover);
        setCoverPreview(previewURL);

        return () => URL.revokeObjectURL(previewURL);
    }, [cover]);

    const formatSize = (bytes) => {
        if (!bytes) return "0 KB";
        return `${(bytes / 1024).toFixed(2)} KB`;
    };

    // AUDIO SELECT
    const handleAudioChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.name.toLowerCase().endsWith(".mp3")) {
            setMessage("Only MP3 files are allowed.");
            e.target.value = "";
            return;
        }

        if (file.size > MAX_AUDIO_SIZE) {
            setMessage("MP3 song must be 500 KB or less.");
            e.target.value = "";
            return;
        }

        setAudio(file);
        setMessage("");
    };

    // COVER SELECT
    const handleCoverChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            setMessage("Only JPG, PNG or WEBP images are allowed.");
            e.target.value = "";
            return;
        }

        if (file.size > MAX_COVER_SIZE) {
            setMessage("Cover image must be 20 KB or less.");
            e.target.value = "";
            return;
        }

        setCover(file);
        setMessage("");
    };

    const removeAudio = () => {
        setAudio(null);
        if (audioInputRef.current) {
            audioInputRef.current.value = "";
        }
    };

    const removeCover = () => {
        setCover(null);
        if (coverInputRef.current) {
            coverInputRef.current.value = "";
        }
    };

    // SUBMIT
    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage("");

        if (!title.trim()) {
            setMessage("Please enter song name.");
            return;
        }

        if (!audio) {
            setMessage("Please select an MP3 song.");
            return;
        }

        if (!cover) {
            setMessage("Please select a song cover image.");
            return;
        }

        // Recheck file sizes before upload
        if (audio.size > MAX_AUDIO_SIZE) {
            setMessage("MP3 song must be 500 KB or less.");
            return;
        }

        if (cover.size > MAX_COVER_SIZE) {
            setMessage("Cover image must be 20 KB or less.");
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            setMessage("Please login before uploading.");
            return;
        }

        try {
            setLoading(true);

            const formData = new FormData();

            formData.append("title", title.trim());
            formData.append("artist", "Reel");
            formData.append("album", "Shorts");
            formData.append("genre", "Shorts");
            formData.append("audio", audio);
            formData.append("cover", cover);

            const response = await fetch(
                `${API_URL}/api/songs/reel-upload`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: formData,
                }
            );

            let data;

            const contentType = response.headers.get("content-type");

            if (contentType?.includes("application/json")) {
                data = await response.json();
            } else {
                data = {
                    message: await response.text(),
                };
            }

            if (!response.ok) {
                throw new Error(
                    data?.message ||
                    data?.error ||
                    `Upload failed (${response.status})`
                );
            }

            setMessage("Reel song uploaded successfully! 🎉");

            setTitle("");
            setAudio(null);
            setCover(null);

            if (audioInputRef.current) {
                audioInputRef.current.value = "";
            }

            if (coverInputRef.current) {
                coverInputRef.current.value = "";
            }
        } catch (error) {
            console.error("Reel upload error:", error);
            setMessage(error.message || "Failed to upload Reel song.");
        } finally {
            setLoading(false);
        }
    };

    const isSuccess = message.includes("successfully");

    return (
        <div className="min-h-screen bg-gray-950 px-4 py-6 text-white sm:px-6">

            <div className="mx-auto max-w-xl">

                {/* HEADER */}
                <div className="mb-7 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-pink-500 shadow-lg shadow-purple-500/20">
                        <Film size={32} />
                    </div>

                    <h1 className="text-2xl font-extrabold sm:text-3xl">
                        Upload Reel Song
                    </h1>

                    <p className="mt-2 text-sm text-gray-400">
                        Share your short music with everyone.
                    </p>
                </div>

                {/* FIXED DETAILS */}
                <div className="mb-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-purple-500/20 bg-purple-500/10 p-4">
                        <p className="text-xs text-gray-400">Artist</p>
                        <p className="mt-1 font-bold text-purple-300">Reel</p>
                    </div>

                    <div className="rounded-xl border border-pink-500/20 bg-pink-500/10 p-4">
                        <p className="text-xs text-gray-400">Album</p>
                        <p className="mt-1 font-bold text-pink-300">Shorts</p>
                    </div>
                </div>

                {/* MESSAGE */}
                {message && (
                    <div
                        className={`mb-5 rounded-xl border p-4 text-sm ${isSuccess
                                ? "border-green-500/30 bg-green-500/10 text-green-400"
                                : "border-red-500/30 bg-red-500/10 text-red-400"
                            }`}
                    >
                        {message}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">

                    {/* SONG NAME */}
                    <div className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
                        <label className="mb-2 block text-sm font-medium text-gray-300">
                            Song Name *
                        </label>

                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Enter your song name"
                            maxLength={150}
                            className="w-full rounded-xl border border-gray-700 bg-gray-950 px-4 py-3 outline-none transition focus:border-purple-500"
                        />
                    </div>

                    {/* AUDIO */}
                    <div className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="font-semibold">MP3 Song *</h2>
                            <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs text-purple-300">
                                Max 500 KB
                            </span>
                        </div>

                        {!audio ? (
                            <label
                                htmlFor="reel-audio-input"
                                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-700 p-7 transition hover:border-purple-500 hover:bg-purple-500/5"
                            >
                                <Music size={38} className="mb-3 text-purple-400" />

                                <p className="font-medium">Choose MP3 Song</p>

                                <p className="mt-1 text-xs text-gray-500">
                                    MP3 only · Maximum 500 KB
                                </p>

                                <input
                                    ref={audioInputRef}
                                    id="reel-audio-input"
                                    type="file"
                                    accept=".mp3,audio/mpeg"
                                    onChange={handleAudioChange}
                                    className="hidden"
                                />
                            </label>
                        ) : (
                            <div className="flex items-center gap-3 rounded-xl border border-gray-700 bg-gray-950 p-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400">
                                    <Music size={23} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium">
                                        {audio.name}
                                    </p>
                                    <p className="text-xs text-green-400">
                                        {formatSize(audio.size)}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={removeAudio}
                                    className="rounded-lg p-2 text-gray-400 hover:bg-red-500/10 hover:text-red-400"
                                >
                                    <X size={19} />
                                </button>
                            </div>
                        )}
                    </div>

                    {/* COVER */}
                    <div className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="font-semibold">Song Cover *</h2>
                            <span className="rounded-full bg-pink-500/10 px-3 py-1 text-xs text-pink-300">
                                Max 20 KB
                            </span>
                        </div>

                        {!cover ? (
                            <label
                                htmlFor="reel-cover-input"
                                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-700 p-7 transition hover:border-pink-500 hover:bg-pink-500/5"
                            >
                                <ImageIcon size={38} className="mb-3 text-pink-400" />

                                <p className="font-medium">Choose Song Image</p>

                                <p className="mt-1 text-xs text-gray-500">
                                    JPG, PNG or WEBP · Maximum 20 KB
                                </p>

                                <input
                                    ref={coverInputRef}
                                    id="reel-cover-input"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleCoverChange}
                                    className="hidden"
                                />
                            </label>
                        ) : (
                            <div className="flex items-center gap-3 rounded-xl border border-gray-700 bg-gray-950 p-3">
                                {coverPreview && (
                                    <img
                                        src={coverPreview}
                                        alt="Song cover preview"
                                        className="h-16 w-16 rounded-xl object-cover"
                                    />
                                )}

                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium">
                                        {cover.name}
                                    </p>
                                    <p className="text-xs text-green-400">
                                        {formatSize(cover.size)}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={removeCover}
                                    className="rounded-lg p-2 text-gray-400 hover:bg-red-500/10 hover:text-red-400"
                                >
                                    <X size={19} />
                                </button>
                            </div>
                        )}
                    </div>

                    {/* SUBMIT */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 py-4 font-bold text-white shadow-lg shadow-purple-500/20 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <UploadIcon size={20} />
                        {loading ? "Uploading Reel..." : "Upload Reel Song"}
                    </button>

                    <p className="text-center text-xs text-gray-500">
                        MP3 up to 500 KB · Image up to 20 KB
                    </p>
                </form>
            </div>
        </div>
    );
}

export default ReelUpload;
