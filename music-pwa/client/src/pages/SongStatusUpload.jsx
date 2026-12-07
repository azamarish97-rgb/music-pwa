
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
    ArrowLeft,
    Music2,
    Play,
    Pause,
    Upload,
    MessageSquareText,
    Smile,
    Scissors,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import API_URL from "../api/api";

const CLIP_LENGTH = 50;

const MOODS = [
    { name: "Love", emoji: "😍" },
    { name: "Romantic", emoji: "❤️" },
    { name: "Cute", emoji: "🥰" },
    { name: "Happy", emoji: "😊" },
    { name: "Party", emoji: "🥳" },
    { name: "Energetic", emoji: "🔥" },
    { name: "Cool", emoji: "😎" },
    { name: "Motivated", emoji: "💪" },
    { name: "Sad", emoji: "😢" },
    { name: "Heartbroken", emoji: "💔" },
    { name: "Emotional", emoji: "🥺" },
    { name: "Lonely", emoji: "😔" },
    { name: "Angry", emoji: "😡" },
    { name: "Crazy", emoji: "🤯" },
    { name: "Sleepy", emoji: "😴" },
    { name: "Peaceful", emoji: "🧘" },
    { name: "Rainy", emoji: "🌧️" },
    { name: "Night Vibes", emoji: "🌙" },
    { name: "Dreamy", emoji: "✨" },
    { name: "Grateful", emoji: "🙏" },
];

const formatTime = (seconds) => {
    const value = Math.max(0, Math.floor(seconds || 0));
    const minutes = Math.floor(value / 60);
    const remaining = value % 60;

    return `${minutes}:${String(remaining).padStart(2, "0")}`;
};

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
    const [startTime, setStartTime] = useState(0);

    const [note, setNote] = useState("");
    const [selectedMood, setSelectedMood] = useState(null);

    const wordCount = note.trim()
        ? note.trim().split(/\s+/).length
        : 0;

    const isLongSong = duration > CLIP_LENGTH;

    const maxStartTime = Math.max(
        0,
        duration - CLIP_LENGTH
    );

    const endTime = isLongSong
        ? startTime + CLIP_LENGTH
        : duration;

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

    // Reset when selected song changes
    useEffect(() => {
        setPlaying(false);
        setDuration(0);
        setStartTime(0);
        setError("");

        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
    }, [audioUrl]);

    // Load audio duration
    const handleMetadata = (e) => {
        const audioDuration = e.currentTarget.duration;

        if (
            Number.isFinite(audioDuration) &&
            audioDuration > 0
        ) {
            setDuration(audioDuration);
            setStartTime(0);
        }
    };

    // Preview selected audio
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
            // Long song: play selected 50-second portion
            // Short song: play complete song
            if (isLongSong) {
                if (
                    audio.currentTime < startTime ||
                    audio.currentTime >= endTime
                ) {
                    audio.currentTime = startTime;
                }
            } else if (
                audio.currentTime >= duration ||
                audio.currentTime < 0
            ) {
                audio.currentTime = 0;
            }

            await audio.play();
            setPlaying(true);

        } catch (err) {
            console.error("Audio preview error:", err);
            setError(
                "Unable to play this song. Please try again."
            );
        }
    };

    // Stop preview at selected clip end for long songs
    const handleTimeUpdate = () => {
        const audio = audioRef.current;

        if (!audio) return;

        if (
            isLongSong &&
            audio.currentTime >= endTime
        ) {
            audio.pause();
            audio.currentTime = endTime;
            setPlaying(false);
        }
    };

    // Select another portion
    const handleStartChange = (e) => {
        const newStart = Number(e.target.value);

        setStartTime(newStart);
        setError("");

        const audio = audioRef.current;

        if (audio) {
            audio.pause();
            audio.currentTime = newStart;
            setPlaying(false);
        }
    };

    // Note word limit
    const handleNoteChange = (e) => {
        const value = e.target.value;

        const words = value.trim()
            ? value.trim().split(/\s+/)
            : [];

        if (words.length <= 20) {
            setNote(value);
        }
    };

    // Mood selection
    const handleMoodSelect = (mood) => {
        setSelectedMood((previous) =>
            previous?.name === mood.name ? null : mood
        );

        setError("");
    };

    // Upload status
    const handleUpload = async () => {
        if (!song?._id) {
            setError(
                "Song not found. Please select a song again."
            );
            return;
        }

        if (!token) {
            navigate("/login");
            return;
        }

        if (!duration || !Number.isFinite(duration)) {
            setError("Please wait until song duration loads.");
            return;
        }

        // Only long songs need a valid 50-second selection
        if (
            isLongSong &&
            (
                startTime < 0 ||
                startTime + CLIP_LENGTH > duration + 0.05
            )
        ) {
            setError("Please select a valid audio portion.");
            return;
        }

        if (wordCount > 20) {
            setError(
                "Note cannot contain more than 20 words."
            );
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
                        mood: selectedMood?.name || "",
                        moodEmoji: selectedMood?.emoji || "",

                        // Short songs always upload completely.
                        // Long songs upload selected 50-second clip.
                        startTime: isLongSong ? startTime : 0,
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
            console.error(
                "Song status upload error:",
                err
            );

            setError(
                err.message || "Something went wrong"
            );

        } finally {
            setUploading(false);
        }
    };

    // No song selected
    if (!song?._id) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#09090b] px-4 text-white">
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

                {/* Header */}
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

                {/* Preview Card */}
                <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5">

                    {/* User */}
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

                    {/* Song Preview */}
                    <div className="rounded-xl bg-gradient-to-br from-purple-900/60 to-pink-900/40 p-5">
                        <div className="flex items-center gap-4">

                            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10">
                                {imageUrl ? (
                                    <img
                                        src={imageUrl}
                                        alt={song.title}
                                        className="h-full w-full object-cover"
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
                                    {duration > 0
                                        ? isLongSong
                                            ? `${formatTime(startTime)} – ${formatTime(endTime)} (50 sec clip)`
                                            : `Full song (${formatTime(duration)})`
                                        : "Loading audio duration..."}
                                </p>
                            </div>

                            <button
                                onClick={togglePlay}
                                disabled={
                                    !audioUrl ||
                                    !duration ||
                                    success
                                }
                                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-black transition hover:scale-105 disabled:opacity-40"
                            >
                                {playing ? (
                                    <Pause size={21} fill="black" />
                                ) : (
                                    <Play size={21} fill="black" />
                                )}
                            </button>
                        </div>

                        <audio
                            ref={audioRef}
                            src={audioUrl}
                            preload="metadata"
                            onLoadedMetadata={handleMetadata}
                            onTimeUpdate={handleTimeUpdate}
                            onEnded={() => setPlaying(false)}
                            onPause={() => setPlaying(false)}
                            className="hidden"
                        />
                    </div>

                    {/* Audio Trimmer - Only for songs longer than 50 seconds */}
                    {isLongSong ? (
                        <div className="mt-7 rounded-xl border border-purple-500/20 bg-purple-500/[0.07] p-4">

                            <div className="mb-4 flex items-center gap-2">
                                <Scissors
                                    size={19}
                                    className="text-purple-400"
                                />

                                <h3 className="font-semibold">
                                    Select your favourite part
                                </h3>
                            </div>

                            <div className="mb-3 flex items-center justify-between text-sm">
                                <span className="text-gray-400">
                                    Start: <span className="font-semibold text-white">{formatTime(startTime)}</span>
                                </span>

                                <span className="text-gray-400">
                                    End: <span className="font-semibold text-white">{formatTime(endTime)}</span>
                                </span>
                            </div>

                            <input
                                type="range"
                                min="0"
                                max={maxStartTime}
                                step="0.1"
                                value={startTime}
                                onChange={handleStartChange}
                                disabled={uploading || success}
                                className="w-full cursor-pointer accent-purple-500"
                            />

                            <div className="mt-2 flex justify-between text-xs text-gray-500">
                                <span>0:00</span>
                                <span>{formatTime(duration)}</span>
                            </div>

                            <div className="mt-4 rounded-lg bg-black/30 p-3">
                                <div className="mb-2 flex items-center justify-between">
                                    <span className="text-xs text-gray-400">
                                        Selected audio
                                    </span>

                                    <span className="rounded-full bg-purple-500/20 px-2 py-1 text-xs font-semibold text-purple-300">
                                        50 seconds
                                    </span>
                                </div>

                                <div className="relative h-3 overflow-hidden rounded-full bg-white/10">
                                    <div
                                        className="absolute top-0 h-full rounded-full bg-purple-500"
                                        style={{
                                            left: `${(startTime / duration) * 100}%`,
                                            width: `${(CLIP_LENGTH / duration) * 100}%`,
                                        }}
                                    />
                                </div>

                                <p className="mt-2 text-center text-xs text-gray-400">
                                    Drag the slider to choose which 50 seconds you want
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="mt-7 rounded-xl border border-green-500/20 bg-green-500/[0.07] p-4">
                            <div className="flex items-center gap-3">
                                <Music2
                                    size={22}
                                    className="text-green-400"
                                />

                                <div>
                                    <h3 className="text-sm font-semibold text-green-300">
                                        Full song will be uploaded
                                    </h3>

                                    <p className="mt-1 text-xs text-gray-400">
                                        {duration > 0
                                            ? `Complete ${formatTime(duration)} audio. No trimming required.`
                                            : "Loading audio duration..."}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Mood Selector */}
                    <div className="mt-7">
                        <div className="mb-3 flex items-center justify-between">
                            <label className="flex items-center gap-2 text-sm font-semibold">
                                <Smile
                                    size={18}
                                    className="text-pink-400"
                                />
                                How are you feeling?
                                <span className="text-xs font-normal text-gray-500">
                                    (Optional)
                                </span>
                            </label>

                            {selectedMood && (
                                <button
                                    type="button"
                                    onClick={() => setSelectedMood(null)}
                                    disabled={uploading || success}
                                    className="text-xs text-gray-400 hover:text-white"
                                >
                                    Clear
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                            {MOODS.map((mood) => {
                                const isSelected =
                                    selectedMood?.name === mood.name;

                                return (
                                    <button
                                        key={mood.name}
                                        type="button"
                                        onClick={() => handleMoodSelect(mood)}
                                        disabled={uploading || success}
                                        className={`relative flex min-h-[82px] flex-col items-center justify-center gap-1 rounded-xl border p-2 transition duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${isSelected
                                                ? "border-purple-400 bg-purple-600/25 shadow-lg shadow-purple-900/30"
                                                : "border-white/10 bg-white/[0.03] hover:border-purple-400/50 hover:bg-white/[0.08]"
                                            }`}
                                    >
                                        <span className="text-3xl">
                                            {mood.emoji}
                                        </span>

                                        <span
                                            className={`text-[11px] font-medium ${isSelected
                                                    ? "text-purple-300"
                                                    : "text-gray-400"
                                                }`}
                                        >
                                            {mood.name}
                                        </span>

                                        {isSelected && (
                                            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-purple-400" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {selectedMood && (
                            <div className="mt-3 flex items-center gap-2 rounded-xl border border-purple-500/30 bg-purple-500/10 p-3">
                                <span className="text-2xl">
                                    {selectedMood.emoji}
                                </span>

                                <div>
                                    <p className="text-xs text-gray-400">
                                        Your selected mood
                                    </p>

                                    <p className="text-sm font-semibold text-purple-300">
                                        {selectedMood.name}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Note */}
                    <div className="mt-7">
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

                            <span
                                className={`text-xs font-medium ${wordCount >= 20
                                        ? "text-purple-400"
                                        : "text-gray-400"
                                    }`}
                            >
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

                    {/* Information */}
                    <div className="mt-5 space-y-2 text-xs text-gray-400">
                        <p>
                            • {isLongSong
                                ? "Choose any 50-second part of the song."
                                : "Your complete song will be uploaded."}
                        </p>

                        <p>
                            • Everyone can see and listen to your status.
                        </p>

                        <p>
                            • Status expires automatically after 24 hours.
                        </p>
                    </div>

                    {/* Error */}
                    {error && (
                        <p className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                            {error}
                        </p>
                    )}

                    {/* Success */}
                    {success && (
                        <p className="mt-4 rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
                            Status uploaded successfully!
                        </p>
                    )}

                    {/* Upload */}
                    <button
                        onClick={handleUpload}
                        disabled={
                            uploading ||
                            success ||
                            !audioUrl ||
                            !duration
                        }
                        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 py-3 font-semibold transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {uploading ? (
                            isLongSong
                                ? "Trimming and uploading..."
                                : "Uploading full song..."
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
