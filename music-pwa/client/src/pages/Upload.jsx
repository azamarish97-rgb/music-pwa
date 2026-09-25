import { useState } from "react";
import {
    Upload as UploadIcon,
    Music,
    Image,
    X,
} from "lucide-react";

function Upload() {
    const [title, setTitle] = useState("");
    const [artist, setArtist] = useState("");
    const [album, setAlbum] = useState("");
    const [genre, setGenre] = useState("");

    const [audio, setAudio] = useState(null);
    const [cover, setCover] = useState(null);

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    const formatSize = (bytes) => {
        if (!bytes) {
            return "0 KB";
        }

        const mb = bytes / (1024 * 1024);

        if (mb >= 1) {
            return `${mb.toFixed(2)} MB`;
        }

        return `${(bytes / 1024).toFixed(1)} KB`;
    };

    const removeAudio = () => {
        setAudio(null);

        const input =
            document.getElementById("audio");

        if (input) {
            input.value = "";
        }
    };

    const removeCover = () => {
        setCover(null);

        const input =
            document.getElementById("cover");

        if (input) {
            input.value = "";
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!audio) {
            setMessage(
                "Please select an audio file."
            );
            return;
        }

        const token =
            localStorage.getItem("token");

        if (!token) {
            setMessage(
                "Please login first."
            );
            return;
        }

        const formData =
            new FormData();

        formData.append(
            "title",
            title
        );

        formData.append(
            "artist",
            artist
        );

        formData.append(
            "album",
            album || "Unknown Album"
        );

        formData.append(
            "genre",
            genre || "Unknown"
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

        setLoading(true);
        setMessage("");

        try {
            const response =
                await fetch(
                    "https://music-pwa-production.up.railway.app/api/songs/upload",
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
                    "Upload failed"
                );
            }

            setMessage(
                "Song uploaded successfully! 🎵"
            );

            setTitle("");
            setArtist("");
            setAlbum("");
            setGenre("");

            removeAudio();
            removeCover();

        } catch (error) {
            console.error(
                "Upload error:",
                error
            );

            setMessage(
                error.message ||
                "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto max-w-2xl px-4 py-6 pb-28 md:px-8 md:py-10">

            {/* Header */}

            <div className="mb-8">

                <h1 className="text-3xl font-bold md:text-4xl">
                    Upload Song
                </h1>

                <p className="mt-2 text-sm text-gray-400">
                    Add your music to Music PWA.
                </p>

            </div>

            <form
                onSubmit={handleSubmit}
                className="space-y-5"
            >

                {/* Song Title */}

                <div>

                    <label className="mb-2 block text-sm font-medium">
                        Song Title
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
                        required
                        className="h-12 w-full rounded-xl border border-white/10 bg-zinc-900 px-4 text-white outline-none placeholder:text-gray-500 focus:border-white/30"
                    />

                </div>

                {/* Artist */}

                <div>

                    <label className="mb-2 block text-sm font-medium">
                        Artist
                    </label>

                    <input
                        type="text"
                        value={artist}
                        onChange={(e) =>
                            setArtist(
                                e.target.value
                            )
                        }
                        placeholder="Artist name"
                        required
                        className="h-12 w-full rounded-xl border border-white/10 bg-zinc-900 px-4 text-white outline-none placeholder:text-gray-500 focus:border-white/30"
                    />

                </div>

                {/* Album + Genre */}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                    <div>

                        <label className="mb-2 block text-sm font-medium">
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
                            placeholder="Album name"
                            className="h-12 w-full rounded-xl border border-white/10 bg-zinc-900 px-4 text-white outline-none placeholder:text-gray-500 focus:border-white/30"
                        />

                    </div>

                    <div>

                        <label className="mb-2 block text-sm font-medium">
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
                            placeholder="Pop, Lo-fi..."
                            className="h-12 w-full rounded-xl border border-white/10 bg-zinc-900 px-4 text-white outline-none placeholder:text-gray-500 focus:border-white/30"
                        />

                    </div>

                </div>

                {/* Audio Upload */}

                <div>

                    <label className="mb-2 block text-sm font-medium">
                        Audio File
                    </label>

                    {!audio ? (
                        <label
                            htmlFor="audio"
                            className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-zinc-900 px-4 text-center transition hover:border-white/40"
                        >

                            <Music
                                size={32}
                                className="mb-3 text-gray-400"
                            />

                            <span className="text-sm font-medium text-gray-300">
                                Choose audio file
                            </span>

                            <span className="mt-1 text-xs text-gray-500">
                                MP3, WAV, OGG or M4A • Max 50MB
                            </span>

                        </label>
                    ) : (
                        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900 p-4">

                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-800">
                                <Music
                                    size={22}
                                    className="text-gray-300"
                                />
                            </div>

                            <div className="min-w-0 flex-1">

                                <p className="truncate text-sm font-medium">
                                    {audio.name}
                                </p>

                                <p className="mt-1 text-xs text-gray-500">
                                    {formatSize(
                                        audio.size
                                    )}
                                </p>

                            </div>

                            <button
                                type="button"
                                onClick={removeAudio}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-gray-400 transition hover:bg-zinc-700 hover:text-white"
                            >
                                <X size={18} />
                            </button>

                        </div>
                    )}

                    <input
                        id="audio"
                        type="file"
                        accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/x-m4a"
                        onChange={(e) =>
                            setAudio(
                                e.target.files?.[0] ||
                                null
                            )
                        }
                        className="hidden"
                    />

                </div>

                {/* Cover Upload */}

                <div>

                    <label className="mb-2 block text-sm font-medium">
                        Cover Image
                    </label>

                    {!cover ? (
                        <label
                            htmlFor="cover"
                            className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-zinc-900 px-4 text-center transition hover:border-white/40"
                        >

                            <Image
                                size={32}
                                className="mb-3 text-gray-400"
                            />

                            <span className="text-sm font-medium text-gray-300">
                                Choose cover image
                            </span>

                            <span className="mt-1 text-xs text-gray-500">
                                JPG, PNG or WEBP
                            </span>

                        </label>
                    ) : (
                        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900 p-3">

                            <img
                                src={URL.createObjectURL(
                                    cover
                                )}
                                alt="Cover preview"
                                className="h-16 w-16 rounded-xl object-cover"
                            />

                            <div className="min-w-0 flex-1">

                                <p className="truncate text-sm font-medium">
                                    {cover.name}
                                </p>

                                <p className="mt-1 text-xs text-gray-500">
                                    {formatSize(
                                        cover.size
                                    )}
                                </p>

                            </div>

                            <button
                                type="button"
                                onClick={removeCover}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-gray-400 transition hover:bg-zinc-700 hover:text-white"
                            >
                                <X size={18} />
                            </button>

                        </div>
                    )}

                    <input
                        id="cover"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) =>
                            setCover(
                                e.target.files?.[0] ||
                                null
                            )
                        }
                        className="hidden"
                    />

                </div>

                {/* Message */}

                {message && (
                    <div className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-sm text-gray-300">
                        {message}
                    </div>
                )}

                {/* Upload Button */}

                <button
                    type="submit"
                    disabled={loading}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white font-semibold text-black transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
                >

                    <UploadIcon size={19} />

                    {loading
                        ? "Uploading..."
                        : "Upload Song"}

                </button>

            </form>

        </div>
    );
}

export default Upload;