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
    const { user, authFetch } = useAuth();

    const [currentSong, setCurrentSong] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);

    const [queue, setQueue] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(-1);

    const [repeatMode, setRepeatMode] = useState("off");
    const [shuffle, setShuffle] = useState(false);

    const audioRef = useRef(null);

    const queueRef = useRef([]);
    const currentIndexRef = useRef(-1);
    const currentSongRef = useRef(null);

    const repeatModeRef = useRef("off");
    const shuffleRef = useRef(false);

    // ======================================================
    // KEEP REFS UPDATED
    // ======================================================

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

    // ======================================================
    // GET TOKEN
    // ======================================================

    const getToken = () => {
        return localStorage.getItem("token");
    };

    // ======================================================
    // AUDIO SETUP
    // ======================================================

    useEffect(() => {
        const audio = new Audio();

        audioRef.current = audio;

        audio.preload = "auto";

        // --------------------------------------------------
        // TIME UPDATE
        // --------------------------------------------------

        const handleTimeUpdate = () => {
            setCurrentTime(audio.currentTime);
        };

        // --------------------------------------------------
        // LOADED METADATA
        // --------------------------------------------------

        const handleLoadedMetadata = () => {
            setDuration(audio.duration || 0);
        };

        // --------------------------------------------------
        // PLAY
        // --------------------------------------------------

        const handlePlay = () => {
            setIsPlaying(true);
        };

        // --------------------------------------------------
        // PAUSE
        // --------------------------------------------------

        const handlePause = () => {
            setIsPlaying(false);
        };

        // --------------------------------------------------
        // SONG ENDED
        // --------------------------------------------------

        const handleEnded = () => {
            const songs = queueRef.current;

            if (!songs.length) {
                setIsPlaying(false);
                return;
            }

            const currentIdx =
                currentIndexRef.current;

            const repeat =
                repeatModeRef.current;

            const isShuffle =
                shuffleRef.current;

            // ----------------------------------------------
            // REPEAT ONE
            // ----------------------------------------------

            if (repeat === "one") {
                audio.currentTime = 0;

                audio.play().catch((error) => {
                    console.error(
                        "Repeat play error:",
                        error
                    );
                });

                return;
            }

            // ----------------------------------------------
            // SHUFFLE
            // ----------------------------------------------

            if (isShuffle && songs.length > 1) {
                let randomIndex;

                do {
                    randomIndex =
                        Math.floor(
                            Math.random() *
                            songs.length
                        );
                } while (
                    randomIndex === currentIdx
                );

                playSong(songs[randomIndex]);

                return;
            }

            // ----------------------------------------------
            // NEXT SONG
            // ----------------------------------------------

            const nextIndex =
                currentIdx + 1;

            if (nextIndex < songs.length) {
                playSong(songs[nextIndex]);

                return;
            }

            // ----------------------------------------------
            // REPEAT ALL
            // ----------------------------------------------

            if (repeat === "all") {
                playSong(songs[0]);

                return;
            }

            // ----------------------------------------------
            // QUEUE FINISHED
            // ----------------------------------------------

            setIsPlaying(false);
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

        // --------------------------------------------------
        // CLEANUP
        // --------------------------------------------------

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

            audio.src = "";

            audioRef.current = null;
        };
    }, []);

    // ======================================================
    // STOP MUSIC WHEN USER LOGS OUT / ACCOUNT DEACTIVATED
    // ======================================================

    useEffect(() => {
        if (!user) {
            const audio = audioRef.current;

            if (audio) {
                audio.pause();

                audio.currentTime = 0;

                audio.removeAttribute("src");

                audio.load();
            }

            setCurrentSong(null);
            currentSongRef.current = null;

            setIsPlaying(false);

            setCurrentTime(0);

            setDuration(0);

            setQueue([]);
            queueRef.current = [];

            setCurrentIndex(-1);
            currentIndexRef.current = -1;

            if ("mediaSession" in navigator) {
                try {
                    navigator.mediaSession.metadata =
                        null;
                } catch (error) {
                    console.error(
                        "Media session clear error:",
                        error
                    );
                }
            }
        }
    }, [user]);

    // ======================================================
    // LOAD SAVED QUEUE
    // ======================================================

    useEffect(() => {
        const loadQueue = async () => {
            if (!user) {
                return;
            }

            const token = getToken();

            if (!token) {
                return;
            }

            try {
                const response = await authFetch(
                    `${API_URL}/api/queue`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                if (!response.ok) {
                    return;
                }

                const data =
                    await response.json();

                if (
                    Array.isArray(data?.songs)
                ) {
                    const savedSongs =
                        data.songs;

                    const savedIndex =
                        typeof data.currentIndex ===
                            "number"
                            ? data.currentIndex
                            : -1;

                    setQueue(savedSongs);

                    queueRef.current =
                        savedSongs;

                    setCurrentIndex(
                        savedIndex
                    );

                    currentIndexRef.current =
                        savedIndex;

                    if (data.repeatMode) {
                        setRepeatMode(
                            data.repeatMode
                        );

                        repeatModeRef.current =
                            data.repeatMode;
                    }

                    if (
                        typeof data.shuffle ===
                        "boolean"
                    ) {
                        setShuffle(
                            data.shuffle
                        );

                        shuffleRef.current =
                            data.shuffle;
                    }
                }
            } catch (error) {
                console.error(
                    "Load queue error:",
                    error
                );
            }
        };

        loadQueue();
    }, [user]);

    // ======================================================
    // SAVE QUEUE
    // ======================================================

    const saveQueue = async (
        songs,
        index,
        repeat = repeatModeRef.current,
        shuffleValue = shuffleRef.current
    ) => {
        const token = getToken();

        if (!token || !user) {
            return;
        }

        try {
            await authFetch(
                `${API_URL}/api/queue`,
                {
                    method: "PUT",

                    body: JSON.stringify({
                        songs,
                        currentIndex: index,
                        repeatMode: repeat,
                        shuffle: shuffleValue,
                    }),
                }
            );
        } catch (error) {
            console.error(
                "Save queue error:",
                error
            );
        }
    };

    // ======================================================
    // PLAY SONG
    // ======================================================

    const playSong = async (song) => {
        if (!song) {
            return;
        }

        if (!user) {
            return;
        }

        const audio = audioRef.current;

        if (!audio) {
            return;
        }

        // --------------------------------------------------
        // SAME SONG
        // --------------------------------------------------

        if (
            currentSongRef.current?._id ===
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

        // --------------------------------------------------
        // SONG URL
        // --------------------------------------------------

        const songUrl =
            song.audioUrl ||
            song.audio ||
            song.audioFile ||
            song.url;

        if (!songUrl) {
            console.error(
                "Song audio URL not found:",
                song
            );

            return;
        }

        // --------------------------------------------------
        // STOP PREVIOUS SONG
        // --------------------------------------------------

        audio.pause();

        audio.currentTime = 0;

        // --------------------------------------------------
        // SET NEW SOURCE
        // --------------------------------------------------

        audio.src = songUrl;

        audio.currentTime = 0;

        setCurrentSong(song);

        currentSongRef.current = song;

        setCurrentTime(0);

        setDuration(0);

        // --------------------------------------------------
        // FIND SONG INDEX
        // --------------------------------------------------

        const songs = queueRef.current;

        const foundIndex =
            songs.findIndex(
                (item) =>
                    item?._id === song?._id
            );

        if (foundIndex !== -1) {
            setCurrentIndex(
                foundIndex
            );

            currentIndexRef.current =
                foundIndex;
        }

        // --------------------------------------------------
        // PLAY AUDIO FIRST
        // --------------------------------------------------

        try {
            await audio.play();
        } catch (error) {
            console.error(
                "Audio play error:",
                error
            );

            setIsPlaying(false);

            return;
        }

        // --------------------------------------------------
        // SAVE QUEUE
        // --------------------------------------------------

        const newIndex =
            foundIndex !== -1
                ? foundIndex
                : currentIndexRef.current;

        saveQueue(
            queueRef.current,
            newIndex,
            repeatModeRef.current,
            shuffleRef.current
        ).catch((error) => {
            console.error(
                "Background queue save error:",
                error
            );
        });

        // --------------------------------------------------
        // PLAY COUNT
        // --------------------------------------------------

        if (song._id) {
            authFetch(
                `${API_URL}/api/songs/${song._id}/play`,
                {
                    method: "POST",
                }
            ).catch((error) => {
                console.error(
                    "Play count error:",
                    error
                );
            });
        }

        // --------------------------------------------------
        // RECENTLY PLAYED
        // --------------------------------------------------

        if (song._id) {
            authFetch(
                `${API_URL}/api/recently-played`,
                {
                    method: "POST",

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
    };

    // ======================================================
    // PLAY PLAYLIST
    // ======================================================

    const playPlaylist = async (
        songs,
        startIndex = 0
    ) => {
        if (!user) {
            return;
        }

        if (
            !Array.isArray(songs) ||
            songs.length === 0
        ) {
            return;
        }

        const safeIndex =
            Math.max(
                0,
                Math.min(
                    startIndex,
                    songs.length - 1
                )
            );

        setQueue(songs);

        queueRef.current = songs;

        setCurrentIndex(safeIndex);

        currentIndexRef.current =
            safeIndex;

        await playSong(
            songs[safeIndex]
        );

        saveQueue(
            songs,
            safeIndex,
            repeatModeRef.current,
            shuffleRef.current
        );
    };

    // ======================================================
    // PAUSE
    // ======================================================

    const pauseSong = () => {
        const audio =
            audioRef.current;

        if (!audio) {
            return;
        }

        audio.pause();
    };

    // ======================================================
    // TOGGLE PLAY
    // ======================================================

    const togglePlay = async () => {
        const audio =
            audioRef.current;

        if (!audio) {
            return;
        }

        if (!currentSongRef.current) {
            return;
        }

        if (audio.paused) {
            try {
                await audio.play();
            } catch (error) {
                console.error(
                    "Toggle play error:",
                    error
                );
            }
        } else {
            audio.pause();
        }
    };

    // ======================================================
    // SEEK
    // ======================================================

    const seek = (time) => {
        const audio =
            audioRef.current;

        if (!audio) {
            return;
        }

        if (
            Number.isNaN(time) ||
            !Number.isFinite(time)
        ) {
            return;
        }

        audio.currentTime = Math.max(
            0,
            Math.min(
                time,
                audio.duration || time
            )
        );

        setCurrentTime(
            audio.currentTime
        );
    };

    // ======================================================
    // PREVIOUS SONG
    // ======================================================

    const previousSong = async () => {
        const songs =
            queueRef.current;

        if (!songs.length) {
            return;
        }

        const currentIdx =
            currentIndexRef.current;

        // If song is more than 3 seconds in,
        // restart current song first.
        const audio =
            audioRef.current;

        if (
            audio &&
            audio.currentTime > 3
        ) {
            audio.currentTime = 0;
            return;
        }

        let previousIndex =
            currentIdx - 1;

        if (previousIndex < 0) {
            if (
                repeatModeRef.current ===
                "all"
            ) {
                previousIndex =
                    songs.length - 1;
            } else {
                previousIndex = 0;
            }
        }

        setCurrentIndex(
            previousIndex
        );

        currentIndexRef.current =
            previousIndex;

        await playSong(
            songs[previousIndex]
        );

        saveQueue(
            songs,
            previousIndex,
            repeatModeRef.current,
            shuffleRef.current
        );
    };

    // ======================================================
    // NEXT SONG
    // ======================================================

    const nextSong = async () => {
        const songs =
            queueRef.current;

        if (!songs.length) {
            return;
        }

        const currentIdx =
            currentIndexRef.current;

        // --------------------------------------------------
        // SHUFFLE
        // --------------------------------------------------

        if (
            shuffleRef.current &&
            songs.length > 1
        ) {
            let randomIndex;

            do {
                randomIndex =
                    Math.floor(
                        Math.random() *
                        songs.length
                    );
            } while (
                randomIndex === currentIdx
            );

            setCurrentIndex(
                randomIndex
            );

            currentIndexRef.current =
                randomIndex;

            await playSong(
                songs[randomIndex]
            );

            saveQueue(
                songs,
                randomIndex,
                repeatModeRef.current,
                shuffleRef.current
            );

            return;
        }

        // --------------------------------------------------
        // NORMAL NEXT
        // --------------------------------------------------

        let nextIndex =
            currentIdx + 1;

        if (nextIndex >= songs.length) {
            if (
                repeatModeRef.current ===
                "all"
            ) {
                nextIndex = 0;
            } else {
                setIsPlaying(false);
                return;
            }
        }

        setCurrentIndex(
            nextIndex
        );

        currentIndexRef.current =
            nextIndex;

        await playSong(
            songs[nextIndex]
        );

        saveQueue(
            songs,
            nextIndex,
            repeatModeRef.current,
            shuffleRef.current
        );
    };

    // ======================================================
    // ADD TO QUEUE
    // ======================================================

    const addToQueue = (song) => {
        if (!song) {
            return;
        }

        setQueue((previous) => {
            const exists =
                previous.some(
                    (item) =>
                        item?._id ===
                        song?._id
                );

            if (exists) {
                return previous;
            }

            const updated = [
                ...previous,
                song,
            ];

            queueRef.current =
                updated;

            saveQueue(
                updated,
                currentIndexRef.current,
                repeatModeRef.current,
                shuffleRef.current
            );

            return updated;
        });
    };

    // ======================================================
    // REMOVE FROM QUEUE
    // ======================================================

    const removeFromQueue = (index) => {
        setQueue((previous) => {
            if (
                index < 0 ||
                index >= previous.length
            ) {
                return previous;
            }

            const updated =
                previous.filter(
                    (_, i) =>
                        i !== index
                );

            queueRef.current =
                updated;

            let newCurrentIndex =
                currentIndexRef.current;

            if (index < newCurrentIndex) {
                newCurrentIndex -= 1;
            }

            if (
                newCurrentIndex >=
                updated.length
            ) {
                newCurrentIndex =
                    updated.length - 1;
            }

            if (
                updated.length === 0
            ) {
                newCurrentIndex = -1;
            }

            setCurrentIndex(
                newCurrentIndex
            );

            currentIndexRef.current =
                newCurrentIndex;

            saveQueue(
                updated,
                newCurrentIndex,
                repeatModeRef.current,
                shuffleRef.current
            );

            return updated;
        });
    };

    // ======================================================
    // CLEAR QUEUE
    // ======================================================

    const clearQueue = () => {
        setQueue([]);

        queueRef.current = [];

        setCurrentIndex(-1);

        currentIndexRef.current = -1;

        saveQueue(
            [],
            -1,
            repeatModeRef.current,
            shuffleRef.current
        );
    };

    // ======================================================
    // TOGGLE SHUFFLE
    // ======================================================

    const toggleShuffle = () => {
        setShuffle((previous) => {
            const updated =
                !previous;

            shuffleRef.current =
                updated;

            saveQueue(
                queueRef.current,
                currentIndexRef.current,
                repeatModeRef.current,
                updated
            );

            return updated;
        });
    };

    // ======================================================
    // TOGGLE REPEAT
    // ======================================================

    const toggleRepeat = () => {
        setRepeatMode((previous) => {
            let nextMode = "off";

            if (previous === "off") {
                nextMode = "all";
            } else if (
                previous === "all"
            ) {
                nextMode = "one";
            } else {
                nextMode = "off";
            }

            repeatModeRef.current =
                nextMode;

            saveQueue(
                queueRef.current,
                currentIndexRef.current,
                nextMode,
                shuffleRef.current
            );

            return nextMode;
        });
    };

    // ======================================================
    // VOLUME
    // ======================================================

    const setVolume = (value) => {
        const audio =
            audioRef.current;

        if (!audio) {
            return;
        }

        const volume = Math.max(
            0,
            Math.min(1, Number(value))
        );

        audio.volume = volume;
    };

    // ======================================================
    // MEDIA SESSION
    // ======================================================

    // ======================================================
    // MEDIA SESSION
    // ======================================================

    useEffect(() => {
        if (!("mediaSession" in navigator)) {
            return;
        }

        if (!currentSong) {
            navigator.mediaSession.metadata = null;
            return;
        }

        try {
            let artworkUrl = currentSong.coverUrl || "";

            // Relative image URL ko full backend URL banao
            if (
                artworkUrl &&
                !artworkUrl.startsWith("http://") &&
                !artworkUrl.startsWith("https://")
            ) {
                artworkUrl = `${API_URL}${artworkUrl}`;
            }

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
                        "Music PWA",

                    artwork: artworkUrl
                        ? [
                            {
                                src: artworkUrl,
                                sizes: "512x512",
                            },
                            {
                                src: artworkUrl,
                                sizes: "256x256",
                            },
                            {
                                src: artworkUrl,
                                sizes: "128x128",
                            },
                        ]
                        : [],
                });

            console.log(
                "🎵 Media Session Artwork:",
                artworkUrl
            );
        } catch (error) {
            console.error(
                "Media metadata error:",
                error
            );
        }
    }, [currentSong]);
    // ======================================================
    // MEDIA SESSION ACTIONS
    // ======================================================

    useEffect(() => {
        if (
            !("mediaSession" in navigator)
        ) {
            return;
        }

        try {
            navigator.mediaSession.setActionHandler(
                "play",
                () => {
                    togglePlay();
                }
            );

            navigator.mediaSession.setActionHandler(
                "pause",
                () => {
                    pauseSong();
                }
            );

            navigator.mediaSession.setActionHandler(
                "previoustrack",
                () => {
                    previousSong();
                }
            );

            navigator.mediaSession.setActionHandler(
                "nexttrack",
                () => {
                    nextSong();
                }
            );

            navigator.mediaSession.setActionHandler(
                "seekto",
                (details) => {
                    if (
                        typeof details.seekTime ===
                        "number"
                    ) {
                        seek(
                            details.seekTime
                        );
                    }
                }
            );
        } catch (error) {
            console.error(
                "Media session action error:",
                error
            );
        }

        return () => {
            try {
                navigator.mediaSession.setActionHandler(
                    "play",
                    null
                );

                navigator.mediaSession.setActionHandler(
                    "pause",
                    null
                );

                navigator.mediaSession.setActionHandler(
                    "previoustrack",
                    null
                );

                navigator.mediaSession.setActionHandler(
                    "nexttrack",
                    null
                );

                navigator.mediaSession.setActionHandler(
                    "seekto",
                    null
                );
            } catch {
                // Ignore cleanup errors
            }
        };
    }, []);

    // ======================================================
    // CONTEXT VALUE
    // ======================================================

    return (
        <MusicContext.Provider
            value={{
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

                previousSong,
                nextSong,

                addToQueue,
                removeFromQueue,
                clearQueue,

                toggleShuffle,
                toggleRepeat,

                setVolume,
            }}
        >
            {children}
        </MusicContext.Provider>
    );
}

// ==========================================================
// USE MUSIC
// ==========================================================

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