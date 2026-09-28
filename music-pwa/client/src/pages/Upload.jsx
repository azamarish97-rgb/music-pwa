import { useState } from "react";

import {
    Upload as UploadIcon,
    Music,
    Image,
    X,
} from "lucide-react";

import API_URL from "../api/api";

function Upload() {
    const [title, setTitle] = useState("");
    const [artist, setArtist] = useState("");
    const [album, setAlbum] = useState("");
    const [genre, setGenre] = useState("");

    const [audio, setAudio] = useState(null);
    const [cover, setCover] = useState(null);

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    // =====================================================
    // FORMAT FILE SIZE
    // =====================================================

    const formatSize = (bytes) => {
        if (!bytes) return "0 Bytes";

        const sizes = ["Bytes", "KB", "MB", "GB"];

        const i = Math.floor(
            Math.log(bytes) / Math.log(1024)
        );

        return (
            parseFloat(
                (bytes / Math.pow(1024, i)).toFixed(2)
            ) +
            " " +
            sizes[i]
        );
    };

    // =====================================================
    // AUDIO SELECT
    // =====================================================

    const handleAudioChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (file.size > 50 * 1024 * 1024) {
            setMessage(
                "Audio file must be less than 50MB."
            );

            e.target.value = "";
            return;
        }

        setAudio(file);
        setMessage("");
    };

    // =====================================================
    // COVER SELECT
    // =====================================================

    const handleCoverChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            setMessage(
                "Cover image must be less than 5MB."
            );

            e.target.value = "";
            return;
        }

        setCover(file);
        setMessage("");
    };

    // =====================================================
    // REMOVE AUDIO
    // =====================================================

    const removeAudio = () => {
        setAudio(null);
    };

    // =====================================================
    // REMOVE COVER
    // =====================================================

    const removeCover = () => {
        setCover(null);
    };

    // =====================================================
    // SUBMIT
    // =====================================================

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");

        // -----------------------------
        // VALIDATION
        // -----------------------------

        if (!title.trim()) {
            setMessage("Please enter song title.");
            return;
        }

        if (!artist.trim()) {
            setMessage("Please enter artist name.");
            return;
        }

        if (!audio) {
            setMessage("Please select an audio file.");
            return;
        }

        // -----------------------------
        // TOKEN
        // -----------------------------

        const token = localStorage.getItem("token");

        if (!token) {
            setMessage("You are not logged in.");
            return;
        }

        try {
            setLoading(true);

            // -----------------------------
            // FORM DATA
            // -----------------------------

            const formData = new FormData();

            formData.append(
                "title",
                title.trim()
            );

            formData.append(
                "artist",
                artist.trim()
            );

            formData.append(
                "album",
                album.trim()
            );

            formData.append(
                "genre",
                genre.trim()
            );

            formData.append(
                "audio",
                audio
            );

            if (cover) {
                formData.append(
                    "cover",
                    cover
                );
            }

            // -----------------------------
            // UPLOAD URL
            // -----------------------------

            const uploadURL =
                `${API_URL}/api/songs/upload`;

            console.log(
                "================================"
            );

            console.log(
                "🎵 STARTING SONG UPLOAD"
            );

            console.log(
                "Uploading to:",
                uploadURL
            );

            console.log(
                "Audio:",
                audio.name,
                formatSize(audio.size),
                audio.type
            );

            console.log(
                "Cover:",
                cover
                    ? `${cover.name} (${formatSize(
                        cover.size
                    )})`
                    : "No cover"
            );

            console.log(
                "================================"
            );

            // -----------------------------
            // FETCH
            // -----------------------------

            const response = await fetch(
                uploadURL,
                {
                    method: "POST",

                    headers: {
                        Authorization:
                            `Bearer ${token}`,
                    },

                    body: formData,
                }
            );

            // -----------------------------
            // READ RESPONSE
            // -----------------------------

            let data;

            const contentType =
                response.headers.get(
                    "content-type"
                );

            console.log(
                "Response Content-Type:",
                contentType
            );

            if (
                contentType &&
                contentType.includes(
                    "application/json"
                )
            ) {
                data = await response.json();
            } else {
                const text =
                    await response.text();

                data = {
                    message: text,
                };
            }

            // -----------------------------
            // IMPORTANT DEBUG LOGS
            // -----------------------------

            console.log(
                "================================"
            );

            console.log(
                "🔥 SERVER RESPONSE"
            );

            console.log(
                "STATUS:",
                response.status
            );

            console.log(
                "OK:",
                response.ok
            );

            console.log(
                "DATA:",
                data
            );

            console.log(
                "DATA JSON:",
                JSON.stringify(
                    data,
                    null,
                    2
                )
            );

            console.log(
                "SERVER MESSAGE:",
                data?.message
            );

            console.log(
                "SERVER ERROR:",
                data?.error
            );

            console.log(
                "================================"
            );

            // -----------------------------
            // ERROR
            // -----------------------------

            if (!response.ok) {
                console.error(
                    "🔥 SERVER ERROR MESSAGE:",
                    data?.message
                );

                console.error(
                    "🔥 SERVER FULL ERROR:",
                    data
                );

                throw new Error(
                    data?.message ||
                    data?.error ||
                    `Upload failed with status ${response.status}`
                );
            }

            // -----------------------------
            // SUCCESS
            // -----------------------------

            console.log(
                "✅ SONG UPLOADED SUCCESSFULLY"
            );

            setMessage(
                "Song uploaded successfully 🎵"
            );

            // -----------------------------
            // RESET FORM
            // -----------------------------

            setTitle("");
            setArtist("");
            setAlbum("");
            setGenre("");
            setAudio(null);
            setCover(null);

            // -----------------------------
            // RESET FILE INPUTS
            // -----------------------------

            const audioInput =
                document.getElementById(
                    "audio-input"
                );

            const coverInput =
                document.getElementById(
                    "cover-input"
                );

            if (audioInput) {
                audioInput.value = "";
            }

            if (coverInput) {
                coverInput.value = "";
            }

        } catch (error) {
            console.error(
                "================================"
            );

            console.error(
                "🔥 UPLOAD ERROR:",
                error
            );

            console.error(
                "🔥 ERROR MESSAGE:",
                error?.message
            );

            console.error(
                "================================"
            );

            setMessage(
                error?.message ||
                "Failed to upload song."
            );
        } finally {
            setLoading(false);
        }
    };

    // =====================================================
    // UI
    // =====================================================

    return (
        <div className="min-h-screen bg-gray-950 text-white p-4 sm:p-6">

            <div className="max-w-3xl mx-auto">

                {/* HEADER */}

                <div className="mb-8">

                    <h1 className="text-2xl sm:text-3xl font-bold">
                        Upload Song
                    </h1>

                    <p className="text-gray-400 mt-2">
                        Add a new song to your music library.
                    </p>

                </div>

                {/* MESSAGE */}

                {message && (
                    <div
                        className={`mb-6 p-4 rounded-xl border ${message.includes(
                            "successfully"
                        )
                                ? "bg-green-500/10 border-green-500/30 text-green-400"
                                : "bg-red-500/10 border-red-500/30 text-red-400"
                            }`}
                    >
                        {message}
                    </div>
                )}

                {/* FORM */}

                <form
                    onSubmit={handleSubmit}
                    className="space-y-6"
                >

                    {/* SONG DETAILS */}

                    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 sm:p-6">

                        <h2 className="text-lg font-semibold mb-5">
                            Song Details
                        </h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                            {/* TITLE */}

                            <div>

                                <label className="block text-sm text-gray-300 mb-2">
                                    Song Title *
                                </label>

                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) =>
                                        setTitle(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Enter song title"
                                    className="w-full bg-gray-950 border border-gray-700 rounded-xl px-4 py-3 outline-none focus:border-blue-500"
                                />

                            </div>

                            {/* ARTIST */}

                            <div>

                                <label className="block text-sm text-gray-300 mb-2">
                                    Artist *
                                </label>

                                <input
                                    type="text"
                                    value={artist}
                                    onChange={(e) =>
                                        setArtist(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Enter artist name"
                                    className="w-full bg-gray-950 border border-gray-700 rounded-xl px-4 py-3 outline-none focus:border-blue-500"
                                />

                            </div>

                            {/* ALBUM */}

                            <div>

                                <label className="block text-sm text-gray-300 mb-2">
                                    Album
                                </label>

                                <input
                                    type="text"
                                    value={album}
                                    onChange={(e) =>
                                        setAlbum(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Enter album name"
                                    className="w-full bg-gray-950 border border-gray-700 rounded-xl px-4 py-3 outline-none focus:border-blue-500"
                                />

                            </div>

                            {/* GENRE */}

                            <div>

                                <label className="block text-sm text-gray-300 mb-2">
                                    Genre
                                </label>

                                <input
                                    type="text"
                                    value={genre}
                                    onChange={(e) =>
                                        setGenre(
                                            e.target.value
                                        )
                                    }
                                    placeholder="e.g. Pop, Bollywood"
                                    className="w-full bg-gray-950 border border-gray-700 rounded-xl px-4 py-3 outline-none focus:border-blue-500"
                                />

                            </div>

                        </div>

                    </div>

                    {/* AUDIO */}

                    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 sm:p-6">

                        <h2 className="text-lg font-semibold mb-5">
                            Audio File
                        </h2>

                        {!audio ? (
                            <label
                                htmlFor="audio-input"
                                className="flex flex-col items-center justify-center border-2 border-dashed border-gray-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 hover:bg-gray-800/50 transition"
                            >

                                <Music
                                    size={42}
                                    className="text-blue-400 mb-4"
                                />

                                <p className="font-medium">
                                    Choose audio file
                                </p>

                                <p className="text-sm text-gray-500 mt-2">
                                    MP3, WAV, OGG or M4A
                                </p>

                                <p className="text-xs text-gray-600 mt-1">
                                    Maximum 50MB
                                </p>

                                <input
                                    id="audio-input"
                                    type="file"
                                    accept="audio/*"
                                    onChange={
                                        handleAudioChange
                                    }
                                    className="hidden"
                                />

                            </label>
                        ) : (

                            <div className="flex items-center gap-4 bg-gray-950 border border-gray-700 rounded-xl p-4">

                                <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0">

                                    <Music
                                        className="text-blue-400"
                                        size={24}
                                    />

                                </div>

                                <div className="min-w-0 flex-1">

                                    <p className="font-medium truncate">
                                        {audio.name}
                                    </p>

                                    <p className="text-sm text-gray-500">
                                        {formatSize(
                                            audio.size
                                        )}
                                    </p>

                                </div>

                                <button
                                    type="button"
                                    onClick={
                                        removeAudio
                                    }
                                    className="p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400"
                                >
                                    <X size={20} />
                                </button>

                            </div>

                        )}

                    </div>

                    {/* COVER */}

                    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 sm:p-6">

                        <h2 className="text-lg font-semibold mb-5">
                            Cover Image
                        </h2>

                        {!cover ? (

                            <label
                                htmlFor="cover-input"
                                className="flex flex-col items-center justify-center border-2 border-dashed border-gray-700 rounded-2xl p-8 cursor-pointer hover:border-purple-500 hover:bg-gray-800/50 transition"
                            >

                                <Image
                                    size={42}
                                    className="text-purple-400 mb-4"
                                />

                                <p className="font-medium">
                                    Choose cover image
                                </p>

                                <p className="text-sm text-gray-500 mt-2">
                                    JPG, PNG or WEBP
                                </p>

                                <p className="text-xs text-gray-600 mt-1">
                                    Maximum 5MB
                                </p>

                                <input
                                    id="cover-input"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={
                                        handleCoverChange
                                    }
                                    className="hidden"
                                />

                            </label>

                        ) : (

                            <div className="flex items-center gap-4 bg-gray-950 border border-gray-700 rounded-xl p-4">

                                <img
                                    src={URL.createObjectURL(
                                        cover
                                    )}
                                    alt="Cover preview"
                                    className="w-16 h-16 rounded-xl object-cover"
                                />

                                <div className="min-w-0 flex-1">

                                    <p className="font-medium truncate">
                                        {cover.name}
                                    </p>

                                    <p className="text-sm text-gray-500">
                                        {formatSize(
                                            cover.size
                                        )}
                                    </p>

                                </div>

                                <button
                                    type="button"
                                    onClick={
                                        removeCover
                                    }
                                    className="p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400"
                                >
                                    <X size={20} />
                                </button>

                            </div>

                        )}

                    </div>

                    {/* SUBMIT */}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-xl py-3.5 font-semibold transition"
                    >

                        <UploadIcon size={20} />

                        {loading
                            ? "Uploading..."
                            : "Upload Song"}

                    </button>

                </form>

            </div>

        </div>
    );
}

export default Upload;