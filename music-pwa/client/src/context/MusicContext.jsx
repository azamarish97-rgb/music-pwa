import {
    createContext,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";

import API_URL from "../api/api";
import { useAuth } from "./AuthContext";

const MusicContext = createContext();

export function MusicProvider({ children }) {
    const { user } = useAuth();

    const [currentSong, setCurrentSong] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [queue, setQueue] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(-1);
    const [repeatMode, setRepeatMode] = useState("off");
    const [shuffle, setShuffle] = useState(false);

    const audioRef = useRef(null);

    // Refs keep latest values available to audio events
    const queueRef = useRef([]);
    const currentIndexRef = useRef(-1);
    const currentSongRef = useRef(null);
    const repeatModeRef = useRef("off");
    const shuffleRef = useRef(false);

    // --------------------------------------------------
    // Keep refs synced with state
    // --------------------------------------------------

    useEffect(() => {
        queueRef.current = queue;
    }, [queue]);

    useEffect(() => {
        currentIndexRef.current = currentIndex;
    }, [currentIndex]);

    useEffect(() => {
        currentSongRef.current = currentSong;
    }, [currentSong]);

    useEffect(() => {
        repeatModeRef.current = repeatMode;
    }, [repeatMode]);

    useEffect(() => {
        shuffleRef.current = shuffle;
    }, [shuffle]);

    // --------------------------------------------------
    // Get token
    // --------------------------------------------------

    const getToken = () => {
        return localStorage.getItem("token");
    };

    // --------------------------------------------------
    // Save queue to backend
    // --------------------------------------------------

    const saveQueue = async (
        songs,
        index,
        repeat = repeatModeRef.current,
        shuffleValue = shuffleRef.current
    ) => {
        const token = getToken();

        if (!token) return;

        try {
            await fetch(`${API_URL}/api/queue`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    songs,
                    currentIndex: index,
                    repeatMode: repeat,
                    shuffle: shuffleValue,
                }),
            });
        } catch (error) {
            console.error("Save queue error:", error);
        }
    };

    // --------------------------------------------------
    // Load saved queue
    // --------------------------------------------------

    useEffect(() => {
        const loadQueue = async () => {
            const token = getToken();

            if (!token) return;

            try {
                const response = await fetch(
                    `${API_URL}/api/queue`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                if (!response.ok) return;

                const data = await response.json();

                if (Array.isArray(data?.songs)) {
                    const savedSongs = data.songs;

                    const savedIndex =
                        typeof data.currentIndex === "number"
                            ? data.currentIndex
                            : -1;

                    setQueue(savedSongs);
                    queueRef.current = savedSongs;

                    setCurrentIndex(savedIndex);
                    currentIndexRef.current = savedIndex;

                    if (data.repeatMode) {
                        setRepeatMode(data.repeatMode);
                        repeatModeRef.current =
                            data.repeatMode;
                    }

                    if (typeof data.shuffle === "boolean") {
                        setShuffle(data.shuffle);
                        shuffleRef.current = data.shuffle;
                    }
                }
            } catch (error) {
                console.error("Load queue error:", error);
            }
        };

        loadQueue();
    }, [user]);

    // --------------------------------------------------
    // Audio setup
    // --------------------------------------------------

    useEffect(() => {
        const audio = new Audio();

        audioRef.current = audio;

        // Browser can start loading the audio as soon as src is set
        audio.preload = "auto";

        const handleTimeUpdate = () => {
            setCurrentTime(audio.currentTime);
        };

        const handleLoadedMetadata = () => {
            setDuration(audio.duration || 0);
        };

        const handlePlay = () => {
            setIsPlaying(true);
        };

        const handlePause = () => {
            setIsPlaying(false);
        };

        const handleEnded = async () => {
            const currentQueue = queueRef.current;
            const currentIdx = currentIndexRef.current;
            const current = currentSongRef.current;

            if (!current) return;

            // ------------------------------------------
            // Repeat One
            // ------------------------------------------

            if (repeatModeRef.current === "one") {
                audio.currentTime = 0;

                try {
                    await audio.play();
                } catch (error) {
                    console.error(
                        "Repeat play error:",
                        error
                    );
                }

                return;
            }

            // ------------------------------------------
            // No queue
            // Replay current song
            // ------------------------------------------

            if (
                !currentQueue ||
                currentQueue.length === 0
            ) {
                audio.currentTime = 0;

                try {
                    await audio.play();
                } catch (error) {
                    console.error(
                        "Replay error:",
                        error
                    );
                }

                return;
            }

            // ------------------------------------------
            // Shuffle
            // ------------------------------------------

            if (
                shuffleRef.current &&
                currentQueue.length > 1
            ) {
                let randomIndex = Math.floor(
                    Math.random() *
                    currentQueue.length
                );

                while (
                    randomIndex === currentIdx &&
                    currentQueue.length > 1
                ) {
                    randomIndex = Math.floor(
                        Math.random() *
                        currentQueue.length
                    );
                }

                const nextSong =
                    currentQueue[randomIndex];

                setCurrentIndex(randomIndex);
                currentIndexRef.current =
                    randomIndex;

                await playSong(nextSong);

                return;
            }

            // ------------------------------------------
            // Normal next song
            // ------------------------------------------

            const nextIndex = currentIdx + 1;

            if (
                nextIndex <
                currentQueue.length
            ) {
                const nextSong =
                    currentQueue[nextIndex];

                setCurrentIndex(nextIndex);
                currentIndexRef.current =
                    nextIndex;

                await playSong(nextSong);

                return;
            }

            // ------------------------------------------
            // Last song
            // Replay current song
            // ------------------------------------------

            audio.currentTime = 0;

            try {
                await audio.play();
            } catch (error) {
                console.error(
                    "Last song replay error:",
                    error
                );
            }
        };

        audio.addEventListener(
            "timeupdate",
            handleTimeUpdate
        );

        audio.addEventListener(
            "loadedmetadata",
            handleLoadedMetadata
        );

        audio.addEventListener(
            "play",
            handlePlay
        );

        audio.addEventListener(
            "pause",
            handlePause
        );

        audio.addEventListener(
            "ended",
            handleEnded
        );

        return () => {
            audio.pause();

            audio.removeEventListener(
                "timeupdate",
                handleTimeUpdate
            );

            audio.removeEventListener(
                "loadedmetadata",
                handleLoadedMetadata
            );

            audio.removeEventListener(
                "play",
                handlePlay
            );

            audio.removeEventListener(
                "pause",
                handlePause
            );

            audio.removeEventListener(
                "ended",
                handleEnded
            );

            audioRef.current = null;
        };
    }, []);

    // --------------------------------------------------
    // Play song
    // --------------------------------------------------

    const playSong = async (song) => {
        if (!song) return;

        const audio = audioRef.current;

        if (!audio) return;

        // Same song -> toggle play/pause
        if (
            currentSongRef.current &&
            currentSongRef.current._id ===
            song._id
        ) {
            if (audio.paused) {
                try {
                    await audio.play();
                } catch (error) {
                    console.error(
                        "Play error:",
                        error
                    );
                }
            } else {
                audio.pause();
            }

            return;
        }

        try {
            // ------------------------------------------
            // Get song URL
            // ------------------------------------------

            const songUrl =
                song.audioUrl ||
                song.audio ||
                song.audioFile ||
                song.url;

            if (!songUrl) {
                console.error(
                    "Audio URL not found:",
                    song
                );

                return;
            }

            // ------------------------------------------
            // Stop previous audio
            // ------------------------------------------

            audio.pause();

            // ------------------------------------------
            // Set new audio
            // ------------------------------------------

            audio.src = songUrl;
            audio.currentTime = 0;

            setCurrentSong(song);
            currentSongRef.current = song;

            setCurrentTime(0);
            setDuration(0);

            // ------------------------------------------
            // Find song in queue
            // ------------------------------------------

            const currentQueue =
                queueRef.current;

            const index =
                currentQueue.findIndex(
                    (item) =>
                        item?._id ===
                        song?._id
                );

            if (index !== -1) {
                setCurrentIndex(index);

                currentIndexRef.current =
                    index;
            }

            // ==========================================
            // PLAY FIRST
            // ==========================================

            await audio.play();

            // ==========================================
            // BACKGROUND API TASKS
            // These no longer block playback
            // ==========================================

            const token = getToken();

            if (token) {
                // --------------------------------------
                // Save queue
                // --------------------------------------

                if (index !== -1) {
                    saveQueue(
                        currentQueue,
                        index,
                        repeatModeRef.current,
                        shuffleRef.current
                    ).catch((error) => {
                        console.error(
                            "Save queue error:",
                            error
                        );
                    });
                }

                // --------------------------------------
                // Play count
                // --------------------------------------

                fetch(
                    `${API_URL}/api/songs/${song._id}/play`,
                    {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                ).catch((error) => {
                    console.error(
                        "Play count error:",
                        error
                    );
                });

                // --------------------------------------
                // Recently played
                // --------------------------------------

                fetch(
                    `${API_URL}/api/recently-played`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type":
                                "application/json",
                            Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                            songId: song._id,
                        }),
                    }
                ).catch((error) => {
                    console.error(
                        "Recently played error:",
                        error
                    );
                });
            }
        } catch (error) {
            console.error(
                "Play song error:",
                error
            );
        }
    };

    // --------------------------------------------------
    // Play entire playlist
    // --------------------------------------------------

    const playPlaylist = async (
        songs,
        startIndex = 0
    ) => {
        if (
            !Array.isArray(songs) ||
            songs.length === 0
        ) {
            return;
        }

        const safeIndex = Math.max(
            0,
            Math.min(
                startIndex,
                songs.length - 1
            )
        );

        const selectedSong =
            songs[safeIndex];

        if (!selectedSong) return;

        // Update queue immediately
        setQueue(songs);
        queueRef.current = songs;

        setCurrentIndex(safeIndex);
        currentIndexRef.current =
            safeIndex;

        // Play immediately
        await playSong(selectedSong);
    };

    // --------------------------------------------------
    // Pause
    // --------------------------------------------------

    const pauseSong = () => {
        const audio = audioRef.current;

        if (!audio) return;

        audio.pause();
    };

    // --------------------------------------------------
    // Toggle play
    // --------------------------------------------------

    const togglePlay = async () => {
        const audio = audioRef.current;

        if (
            !audio ||
            !currentSongRef.current
        ) {
            return;
        }

        try {
            if (audio.paused) {
                await audio.play();
            } else {
                audio.pause();
            }
        } catch (error) {
            console.error(
                "Toggle play error:",
                error
            );
        }
    };

    // --------------------------------------------------
    // Seek
    // --------------------------------------------------

    const seek = (time) => {
        const audio = audioRef.current;

        if (!audio) return;

        audio.currentTime = time;

        setCurrentTime(time);
    };

    // --------------------------------------------------
    // Previous song
    // --------------------------------------------------

    const previousSong = async () => {
        const currentQueue =
            queueRef.current;

        const currentIdx =
            currentIndexRef.current;

        if (!currentQueue.length) return;

        // If current song played more than 3 sec,
        // restart current song.
        if (
            audioRef.current &&
            audioRef.current.currentTime > 3
        ) {
            audioRef.current.currentTime = 0;
            return;
        }

        let previousIndex =
            currentIdx - 1;

        // If first song, go to last song
        if (previousIndex < 0) {
            previousIndex =
                currentQueue.length - 1;
        }

        const previous =
            currentQueue[previousIndex];

        if (!previous) return;

        setCurrentIndex(previousIndex);

        currentIndexRef.current =
            previousIndex;

        await playSong(previous);
    };

    // --------------------------------------------------
    // Next song
    // --------------------------------------------------

    const nextSong = async () => {
        const currentQueue =
            queueRef.current;

        const currentIdx =
            currentIndexRef.current;

        if (!currentQueue.length) {
            if (currentSongRef.current) {
                await playSong(
                    currentSongRef.current
                );
            }

            return;
        }

        // ------------------------------------------
        // Shuffle
        // ------------------------------------------

        if (
            shuffleRef.current &&
            currentQueue.length > 1
        ) {
            let randomIndex =
                Math.floor(
                    Math.random() *
                    currentQueue.length
                );

            while (
                randomIndex === currentIdx &&
                currentQueue.length > 1
            ) {
                randomIndex =
                    Math.floor(
                        Math.random() *
                        currentQueue.length
                    );
            }

            const nextSongItem =
                currentQueue[randomIndex];

            setCurrentIndex(randomIndex);

            currentIndexRef.current =
                randomIndex;

            await playSong(
                nextSongItem
            );

            return;
        }

        // ------------------------------------------
        // Normal next
        // ------------------------------------------

        const nextIndex =
            currentIdx + 1;

        if (
            nextIndex <
            currentQueue.length
        ) {
            const nextSongItem =
                currentQueue[nextIndex];

            setCurrentIndex(nextIndex);

            currentIndexRef.current =
                nextIndex;

            await playSong(
                nextSongItem
            );

            return;
        }

        // ------------------------------------------
        // Last song -> replay current
        // ------------------------------------------

        if (currentSongRef.current) {
            const audio =
                audioRef.current;

            if (audio) {
                audio.currentTime = 0;

                try {
                    await audio.play();
                } catch (error) {
                    console.error(
                        "Last song replay error:",
                        error
                    );
                }
            }
        }
    };

    // --------------------------------------------------
    // Add to queue
    // --------------------------------------------------

    const addToQueue = async (song) => {
        if (!song) return;

        const currentQueue = [
            ...queueRef.current,
        ];

        const alreadyExists =
            currentQueue.some(
                (item) =>
                    item?._id === song?._id
            );

        if (alreadyExists) return;

        const newQueue = [
            ...currentQueue,
            song,
        ];

        let newIndex =
            currentIndexRef.current;

        if (
            newIndex < 0 &&
            currentSongRef.current
        ) {
            newIndex =
                newQueue.findIndex(
                    (item) =>
                        item?._id ===
                        currentSongRef.current?._id
                );
        }

        setQueue(newQueue);
        queueRef.current = newQueue;

        setCurrentIndex(newIndex);
        currentIndexRef.current =
            newIndex;

        await saveQueue(
            newQueue,
            newIndex,
            repeatModeRef.current,
            shuffleRef.current
        );
    };

    // --------------------------------------------------
    // Remove from queue
    // --------------------------------------------------

    const removeFromQueue = async (
        songId
    ) => {
        const currentQueue = [
            ...queueRef.current,
        ];

        const removeIndex =
            currentQueue.findIndex(
                (item) =>
                    item?._id === songId
            );

        if (removeIndex === -1) return;

        const newQueue =
            currentQueue.filter(
                (item) =>
                    item?._id !== songId
            );

        let newIndex =
            currentIndexRef.current;

        if (removeIndex < newIndex) {
            newIndex -= 1;
        }

        if (newQueue.length === 0) {
            newIndex = -1;
        } else if (
            newIndex >= newQueue.length
        ) {
            newIndex =
                newQueue.length - 1;
        }

        setQueue(newQueue);
        queueRef.current = newQueue;

        setCurrentIndex(newIndex);
        currentIndexRef.current =
            newIndex;

        await saveQueue(
            newQueue,
            newIndex,
            repeatModeRef.current,
            shuffleRef.current
        );
    };

    // --------------------------------------------------
    // Clear queue
    // --------------------------------------------------

    const clearQueue = async () => {
        setQueue([]);
        queueRef.current = [];

        setCurrentIndex(-1);
        currentIndexRef.current = -1;

        await saveQueue(
            [],
            -1,
            repeatModeRef.current,
            shuffleRef.current
        );
    };

    // --------------------------------------------------
    // Shuffle
    // --------------------------------------------------

    const toggleShuffle = async () => {
        const newValue =
            !shuffleRef.current;

        setShuffle(newValue);
        shuffleRef.current =
            newValue;

        await saveQueue(
            queueRef.current,
            currentIndexRef.current,
            repeatModeRef.current,
            newValue
        );
    };

    // --------------------------------------------------
    // Repeat
    // --------------------------------------------------

    const toggleRepeat = async () => {
        let newMode = "off";

        if (
            repeatModeRef.current ===
            "off"
        ) {
            newMode = "all";
        } else if (
            repeatModeRef.current ===
            "all"
        ) {
            newMode = "one";
        } else {
            newMode = "off";
        }

        setRepeatMode(newMode);

        repeatModeRef.current =
            newMode;

        await saveQueue(
            queueRef.current,
            currentIndexRef.current,
            newMode,
            shuffleRef.current
        );
    };

    // --------------------------------------------------
    // Volume
    // --------------------------------------------------

    const setVolume = (value) => {
        const audio = audioRef.current;

        if (!audio) return;

        audio.volume = Math.max(
            0,
            Math.min(1, value)
        );
    };

    // --------------------------------------------------
    // Media Session Metadata
    // --------------------------------------------------

    useEffect(() => {
        if (
            !("mediaSession" in navigator) ||
            !currentSong
        ) {
            return;
        }

        try {
            // ------------------------------------------
            // Get cover URL
            // ------------------------------------------

            const coverUrl =
                currentSong.cover ||
                currentSong.coverUrl ||
                currentSong.thumbnail ||
                currentSong.image;

            let artworkUrl = "";

            if (coverUrl) {
                if (
                    coverUrl.startsWith(
                        "http://"
                    ) ||
                    coverUrl.startsWith(
                        "https://"
                    )
                ) {
                    artworkUrl = coverUrl;
                } else {
                    artworkUrl =
                        `${API_URL}${coverUrl}`;
                }
            }

            // ------------------------------------------
            // Artwork sizes
            // ------------------------------------------

            const artwork = artworkUrl
                ? [
                    {
                        src: artworkUrl,
                        sizes: "96x96",
                        type: "image/jpeg",
                    },
                    {
                        src: artworkUrl,
                        sizes: "128x128",
                        type: "image/jpeg",
                    },
                    {
                        src: artworkUrl,
                        sizes: "192x192",
                        type: "image/jpeg",
                    },
                    {
                        src: artworkUrl,
                        sizes: "256x256",
                        type: "image/jpeg",
                    },
                    {
                        src: artworkUrl,
                        sizes: "384x384",
                        type: "image/jpeg",
                    },
                    {
                        src: artworkUrl,
                        sizes: "512x512",
                        type: "image/jpeg",
                    },
                ]
                : [];

            navigator.mediaSession.metadata =
                new MediaMetadata({
                    title:
                        currentSong.title ||
                        "Unknown Song",

                    artist:
                        currentSong.artist ||
                        "Unknown Artist",

                    album:
                        currentSong.album ||
                        "Music",

                    artwork,
                });
        } catch (error) {
            console.error(
                "Media metadata error:",
                error
            );
        }
    }, [currentSong]);

    // --------------------------------------------------
    // Media Session Controls
    // --------------------------------------------------

    useEffect(() => {
        if (
            !("mediaSession" in navigator)
        ) {
            return;
        }

        const handlers = {
            play: () => togglePlay(),

            pause: () => pauseSong(),

            previoustrack: () =>
                previousSong(),

            nexttrack: () =>
                nextSong(),
        };

        Object.entries(handlers).forEach(
            ([action, handler]) => {
                try {
                    navigator.mediaSession.setActionHandler(
                        action,
                        handler
                    );
                } catch {
                    // Some browsers do not support every action
                }
            }
        );

        return () => {
            Object.keys(handlers).forEach(
                (action) => {
                    try {
                        navigator.mediaSession.setActionHandler(
                            action,
                            null
                        );
                    } catch {
                        // Ignore unsupported actions
                    }
                }
            );
        };
    }, []);

    // --------------------------------------------------
    // Context
    // --------------------------------------------------

    const value = {
        currentSong,
        isPlaying,
        currentTime,
        duration,
        queue,
        currentIndex,
        repeatMode,
        shuffle,

        playSong,
        playPlaylist,

        pauseSong,
        togglePlay,

        seek,
        setVolume,

        previousSong,
        nextSong,

        toggleShuffle,
        toggleRepeat,

        addToQueue,
        removeFromQueue,
        clearQueue,
    };

    return (
        <MusicContext.Provider
            value={value}
        >
            {children}
        </MusicContext.Provider>
    );
}

// --------------------------------------------------
// useMusic hook
// --------------------------------------------------

export function useMusic() {
    const context =
        useContext(MusicContext);

    if (!context) {
        throw new Error(
            "useMusic must be used inside MusicProvider"
        );
    }

    return context;
}
