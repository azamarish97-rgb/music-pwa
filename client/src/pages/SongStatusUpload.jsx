

import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Music2,
    Play,
    Pause,
    Upload,
    MessageSquareText,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import API_URL from "../api/api";

function SongStatusUpload() {
    const navigate = useNavigate();
    const location = useLocation();

    const { user, token } = useAuth();

    const song = location.state?.song;

    const audioRef = useRef(null);

    const [playing, setPlaying] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [duration, setDuration] = useState(0);

    // NEW: Status note
    const [note, setNote] = useState("");

    // Word count
    const wordCount = note.trim()
        ? note.trim().split(/\s+/).length
        : 0;

    const getMediaUrl = (url) => {
        if (!url) return "";

        if (
            url.startsWith("http://") ||
            url.startsWith("https://")
        ) {
            return url;
        }

        return `${API_URL}${url.startsWith("/") ? "" : "/"}${url}`;
    };

    const audioUrl = getMediaUrl(song?.audioUrl);

    const imageUrl = song?.coverUrl
        ? getMediaUrl(song.coverUrl)
        : "";

    const profileImage = user?.profilePicture
        ? getMediaUrl(user.profilePicture)
        : "";

    useEffect(() => {
        setPlaying(false);
        setDuration(0);

        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
    }, [audioUrl]);

    const togglePlay = async () => {
        const audio = audioRef.current;

        if (!audio) return;

        setError("");

        if (playing) {
            audio.pause();
            setPlaying(false);
            return;
        }

        try {
            if (audio.currentTime >= 50) {
                audio.currentTime = 0;
            }

            await audio.play();
            setPlaying(true);
        } catch (err) {
            console.error("Audio preview error:", err);
            setError("Unable to play this song. Please try again.");
        }
    };

    const handleTimeUpdate = () => {
        const audio = audioRef.current;

        if (!audio) return;

        if (audio.currentTime >= 50) {
            audio.pause();
            audio.currentTime = 50;
            setPlaying(false);
        }
    };

    // NEW: Note word limit
    const handleNoteChange = (e) => {
        const value = e.target.value;

        const words = value.trim()
            ? value.trim().split(/\s+/)
            : [];

        if (words.length <= 20) {
            setNote(value);
        }
    };

    const handleUpload = async () => {
        if (!song?._id) {
            setError("Song not found. Please select a song again.");
            return;
        }

        if (!token) {
            navigate("/login");
            return;
        }

        if (wordCount > 20) {
            setError("Note cannot contain more than 20 words.");
            return;
        }

        try {
            setUploading(true);
            setError("");

            if (audioRef.current) {
                audioRef.current.pause();
                setPlaying(false);
            }

            const response = await fetch(
                `${API_URL}/api/song-status`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        songId: song._id,
                        note: note.trim(),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Status upload failed"
                );
            }

            setSuccess(true);

            setTimeout(() => {
                navigate("/");
            }, 1200);

        } catch (err) {
            console.error("Song status upload error:", err);
            setError(err.message || "Something went wrong");
        } finally {
            setUploading(false);
        }
    };

    // No song selected
    if (!song?._id) {
        return (
            <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center px-4">
                <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.05] p-6 text-center">
                    <Music2
                        size={45}
                        className="mx-auto mb-4 text-purple-400"
                    />

                    <h2 className="text-xl font-bold">
                        No song selected
                    </h2>

                    <p className="mt-2 text-sm text-gray-400">
                        Please go back and select a song to create your status.
                    </p>

                    <button
                        onClick={() => navigate("/")}
                        className="mt-6 w-full rounded-xl bg-purple-600 py-3 font-semibold hover:bg-purple-700"
                    >
                        Go to Home
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#09090b] px-4 py-6 text-white">

            <div className="mx-auto max-w-xl">

                {/* HEADER */}
                <div className="mb-8 flex items-center gap-3">

                    <button
                        onClick={() => navigate(-1)}
                        className="rounded-full bg-white/10 p-2 transition hover:bg-white/20"
                    >
                        <ArrowLeft size={21} />
                    </button>

                    <div>
                        <h1 className="text-xl font-bold">
                            Add Song Status
                        </h1>

                        <p className="text-sm text-gray-400">
                            Share your favourite music
                        </p>
                    </div>

                </div>

                {/* PREVIEW CARD */}
                <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5">

                    {/* USER */}
                    <div className="mb-6 flex items-center gap-3">

                        {profileImage ? (
                            <img
                                src={profileImage}
                                alt="Profile"
                                className="h-12 w-12 rounded-full object-cover"
                            />
                        ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-600 text-xl font-bold">
                                {user?.username?.charAt(0)?.toUpperCase() || "U"}
                            </div>
                        )}

                        <div>
                            <p className="font-semibold">
                                {user?.username || "User"}
                            </p>

                            <p className="text-xs text-gray-400">
                                Your song status
                            </p>
                        </div>

                        <div className="ml-auto text-xs text-purple-400">
                            24 hours
                        </div>

                    </div>

                    {/* SONG PREVIEW */}
                    <div className="rounded-xl bg-gradient-to-br from-purple-900/60 to-pink-900/40 p-5">

                        <div className="flex items-center gap-4">

                            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10">

                                {imageUrl ? (
                                    <img
                                        src={imageUrl}
                                        alt={song.title}
                                        className="h-full w-full object-cover"
                                        onError={(e) => {
                                            e.currentTarget.style.display = "none";
                                        }}
                                    />
                                ) : (
                                    <Music2
                                        size={30}
                                        className="text-purple-300"
                                    />
                                )}

                            </div>

                            <div className="min-w-0 flex-1">

                                <p className="truncate font-semibold">
                                    {song.title}
                                </p>

                                <p className="mt-1 truncate text-xs text-gray-300">
                                    {song.artist || "Unknown Artist"}
                                </p>

                                <p className="mt-1 text-xs text-purple-300">
                                    {duration
                                        ? `${Math.min(duration, 50).toFixed(0)} sec preview`
                                        : "First 50 seconds"}
                                </p>

                            </div>

                            <button
                                onClick={togglePlay}
                                disabled={!audioUrl || success}
                                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-black transition hover:scale-105 disabled:opacity-40"
                            >
                                {playing ? (
                                    <Pause
                                        size={21}
                                        fill="black"
                                    />
                                ) : (
                                    <Play
                                        size={21}
                                        fill="black"
                                    />
                                )}
                            </button>

                        </div>

                        <audio
                            ref={audioRef}
                            src={audioUrl}
                            preload="metadata"
                            onLoadedMetadata={(e) => {
                                setDuration(
                                    e.currentTarget.duration || 0
                                );
                            }}
                            onTimeUpdate={handleTimeUpdate}
                            onEnded={() => setPlaying(false)}
                            onPause={() => setPlaying(false)}
                            className="hidden"
                        />

                    </div>

                    {/* NEW: STATUS NOTE */}
                    <div className="mt-6">

                        <div className="mb-3 flex items-center justify-between">

                            <label className="flex items-center gap-2 text-sm font-semibold">
                                <MessageSquareText
                                    size={17}
                                    className="text-purple-400"
                                />
                                Add a note
                                <span className="text-xs font-normal text-gray-500">
                                    (Optional)
                                </span>
                            </label>

                            <span className={`text-xs font-medium ${wordCount >= 20
                                    ? "text-purple-400"
                                    : "text-gray-400"
                                }`}>
                                {wordCount}/20 words
                            </span>

                        </div>

                        <textarea
                            value={note}
                            onChange={handleNoteChange}
                            placeholder="What's on your mind?"
                            rows={3}
                            maxLength={300}
                            disabled={uploading || success}
                            className="w-full resize-none rounded-xl border border-white/10 bg-black/30 p-4 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-purple-500 disabled:opacity-50"
                        />

                        <p className="mt-2 text-xs text-gray-500">
                            Share your thoughts with this song. Maximum 20 words.
                        </p>

                    </div>

                    {/* INFORMATION */}
                    <div className="mt-5 space-y-2 text-xs text-gray-400">

                        <p>
                            • Selected song ka first 50 seconds status mein jayega.
                        </p>

                        <p>
                            • Audio automatically trim hokar upload hoga.
                        </p>

                        <p>
                            • Everyone can see and listen to your status.
                        </p>

                        <p>
                            • Status 24 hours ke baad automatically expire hoga.
                        </p>

                    </div>

                    {/* ERROR */}
                    {error && (
                        <p className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                            {error}
                        </p>
                    )}

                    {/* SUCCESS */}
                    {success && (
                        <p className="mt-4 rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
                            Status uploaded successfully!
                        </p>
                    )}

                    {/* UPLOAD BUTTON */}
                    <button
                        onClick={handleUpload}
                        disabled={uploading || success || !audioUrl}
                        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 py-3 font-semibold transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {uploading ? (
                            "Processing and uploading..."
                        ) : success ? (
                            "Uploaded Successfully"
                        ) : (
                            <>
                                <Upload size={18} />
                                Upload Status
                            </>
                        )}
                    </button>

                </div>

            </div>

        </div>
    );
}

export default SongStatusUpload;
