import {
    createContext,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";

import { useAuth } from "./AuthContext";

const MusicContext = createContext(null);

const API_URL = "http://localhost:5000";

function MusicProvider({ children }) {
    const audioRef = useRef(null);

    const [currentSong, setCurrentSong] =
        useState(null);

    const [isPlaying, setIsPlaying] =
        useState(false);

    const [currentTime, setCurrentTime] =
        useState(0);

    const [duration, setDuration] =
        useState(0);

    const [queue, setQueue] =
        useState([]);

    const [currentIndex, setCurrentIndex] =
        useState(-1);

    const [repeatMode, setRepeatMode] =
        useState("off");

    const [shuffle, setShuffle] =
        useState(false);

    const { token } = useAuth();

    // ===============================
    // LOAD QUEUE
    // ===============================

    useEffect(() => {
        const loadQueue = async () => {
            if (!token) {
                setQueue([]);
                setCurrentIndex(-1);
                setRepeatMode("off");
                setShuffle(false);
                return;
            }

            try {
                const response = await fetch(
                    `${API_URL}/api/queue`,
                    {
                        headers: {
                            Authorization:
                                `Bearer ${token}`,
                        },
                    }
                );

                const data =
                    await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        "Failed to load queue"
                    );
                }

                const songs =
                    data.songs || [];

                setQueue(songs);

                setCurrentIndex(
                    data.currentIndex ?? -1
                );

                setRepeatMode(
                    data.repeatMode || "off"
                );

                setShuffle(
                    Boolean(data.shuffle)
                );
            } catch (error) {
                console.error(
                    "Queue load error:",
                    error
                );
            }
        };

        loadQueue();
    }, [token]);

    // ===============================
    // SAVE QUEUE
    // ===============================

    const saveQueue = async (
        songs,
        index,
        repeat = repeatMode,
        shuffleValue = shuffle
    ) => {
        if (!token) {
            return;
        }

        try {
            await fetch(
                `${API_URL}/api/queue`,
                {
                    method: "PUT",

                    headers: {
                        "Content-Type":
                            "application/json",

                        Authorization:
                            `Bearer ${token}`,
                    },

                    body: JSON.stringify({
                        songs: songs.map(
                            (song) =>
                                song._id
                        ),

                        currentIndex:
                            index,

                        repeatMode:
                            repeat,

                        shuffle:
                            shuffleValue,
                    }),
                }
            );
        } catch (error) {
            console.error(
                "Queue save error:",
                error
            );
        }
    };

    // ===============================
    // ADD TO QUEUE
    // ===============================

    const addToQueue = async (song) => {
        if (!token || !song?._id) {
            return;
        }

        const alreadyExists =
            queue.some(
                (item) =>
                    item._id ===
                    song._id
            );

        if (alreadyExists) {
            return;
        }

        const newQueue = [
            ...queue,
            song,
        ];

        setQueue(newQueue);

        let newIndex =
            currentIndex;

        if (currentIndex === -1) {
            newIndex = 0;
            setCurrentIndex(0);
        }

        await saveQueue(
            newQueue,
            newIndex
        );
    };

    // ===============================
    // REMOVE FROM QUEUE
    // ===============================

    const removeFromQueue = async (
        songId
    ) => {
        const index =
            queue.findIndex(
                (song) =>
                    song._id === songId
            );

        if (index === -1) {
            return;
        }

        const newQueue =
            queue.filter(
                (song) =>
                    song._id !== songId
            );

        let newIndex =
            currentIndex;

        if (index < currentIndex) {
            newIndex =
                currentIndex - 1;
        } else if (
            index === currentIndex
        ) {
            newIndex =
                Math.min(
                    currentIndex,
                    newQueue.length - 1
                );
        }

        if (newQueue.length === 0) {
            newIndex = -1;
        }

        setQueue(newQueue);
        setCurrentIndex(newIndex);

        await saveQueue(
            newQueue,
            newIndex
        );
    };

    // ===============================
    // CLEAR QUEUE
    // ===============================

    const clearQueue = async () => {
        setQueue([]);
        setCurrentIndex(-1);

        if (!token) {
            return;
        }

        try {
            await fetch(
                `${API_URL}/api/queue`,
                {
                    method: "DELETE",

                    headers: {
                        Authorization:
                            `Bearer ${token}`,
                    },
                }
            );
        } catch (error) {
            console.error(
                "Clear queue error:",
                error
            );
        }
    };

    // ===============================
    // AUDIO SETUP
    // ===============================

    useEffect(() => {
        const audio = new Audio();

        audio.volume = 0.8;

        audioRef.current = audio;

        const handleTimeUpdate = () => {
            setCurrentTime(
                audio.currentTime
            );
        };

        const handleLoadedMetadata = () => {
            setDuration(
                audio.duration || 0
            );
        };

        const handlePlay = () => {
            setIsPlaying(true);
        };

        const handlePause = () => {
            setIsPlaying(false);
        };

        const handleEnded = () => {
            setCurrentTime(0);

            if (queue.length === 0) {
                setIsPlaying(false);
                return;
            }

            nextSong();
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

    // ===============================
    // PLAY SONG
    // ===============================

    const playSong = async (song) => {
        if (!audioRef.current || !song) {
            return;
        }

        const audio = audioRef.current;

        const isSameSong =
            currentSong?._id === song?._id;

      

      

        // ===============================
        // SAME SONG = TOGGLE PLAY / PAUSE
        // ===============================

        if (isSameSong) {
            if (audio.paused) {
                try {
                    await audio.play();
                    setIsPlaying(true);
                } catch (error) {
                    console.error(
                        "Audio play error:",
                        error
                    );
                }
            } else {
                audio.pause();
                setIsPlaying(false);
            }

            return;
        }

        // ===============================
        // NEW SONG
        // ===============================

        const audioUrl =
            song.audioUrl.startsWith("http")
                ? song.audioUrl
                : `${API_URL}${song.audioUrl}`;

        console.log(
            "AUDIO URL:",
            audioUrl
        );

        audio.src = audioUrl;

        setCurrentSong(song);
        setCurrentTime(0);
        setDuration(0);

        // ===============================
        // QUEUE INDEX
        // ===============================

        const index =
            queue.findIndex(
                (item) =>
                    item._id === song._id
            );

        if (index !== -1) {
            setCurrentIndex(index);

            await saveQueue(
                queue,
                index
            );
        }

        // ===============================
        // PLAY COUNT
        // ===============================

        fetch(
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

        // ===============================
        // RECENTLY PLAYED
        // ===============================

        if (token) {
            fetch(
                `${API_URL}/api/songs/${song._id}/recently-played`,
                {
                    method: "POST",
                    headers: {
                        Authorization:
                            `Bearer ${token}`,
                    },
                }
            ).catch((error) => {
                console.error(
                    "Recently played error:",
                    error
                );
            });
        }

        // ===============================
        // PLAY
        // ===============================

        try {
            await audio.play();
            setIsPlaying(true);
        } catch (error) {
            console.error(
                "Audio play error:",
                error
            );
        }
    };

  
    // ===============================
    // PAUSE
    // ===============================

    const pauseSong = () => {
        if (!audioRef.current) {
            return;
        }

        audioRef.current.pause();

        setIsPlaying(false);
    };

    // ===============================
    // TOGGLE PLAY
    // ===============================

    // ===============================
    // TOGGLE PLAY
    // ===============================

    const togglePlay = async () => {
        if (
            !audioRef.current ||
            !currentSong
        ) {
            return;
        }

        const audio = audioRef.current;

        if (audio.paused) {
            try {
                await audio.play();
                setIsPlaying(true);
            } catch (error) {
                console.error(
                    "Audio play error:",
                    error
                );
            }
        } else {
            audio.pause();
            setIsPlaying(false);
        }
    };

    // ===============================
    // SEEK
    // ===============================

    const seek = (time) => {
        if (!audioRef.current) {
            return;
        }

        audioRef.current.currentTime =
            time;

        setCurrentTime(time);
    };

    // ===============================
    // PREVIOUS SONG
    // ===============================

    const previousSong = async () => {
        if (queue.length === 0) {
            return;
        }

        if (
            audioRef.current &&
            audioRef.current.currentTime >
            3
        ) {
            audioRef.current.currentTime =
                0;

            setCurrentTime(0);

            return;
        }

        let newIndex;

        if (
            shuffle &&
            queue.length > 1
        ) {
            const availableIndexes =
                queue
                    .map(
                        (_, index) =>
                            index
                    )
                    .filter(
                        (index) =>
                            index !==
                            currentIndex
                    );

            const randomPosition =
                Math.floor(
                    Math.random() *
                    availableIndexes.length
                );

            newIndex =
                availableIndexes[
                randomPosition
                ];
        } else {
            if (currentIndex <= 0) {
                if (
                    repeatMode ===
                    "all"
                ) {
                    newIndex =
                        queue.length - 1;
                } else {
                    newIndex = 0;
                }
            } else {
                newIndex =
                    currentIndex - 1;
            }
        }

        const song =
            queue[newIndex];

        setCurrentIndex(
            newIndex
        );

        await saveQueue(
            queue,
            newIndex,
            repeatMode,
            shuffle
        );

        await playSong(song);
    };

    // ===============================
    // NEXT SONG
    // ===============================

    const nextSong = async () => {
        if (queue.length === 0) {
            return;
        }

        // ===============================
        // REPEAT ONE
        // ===============================

        if (repeatMode === "one") {
            if (currentSong) {
                const audio =
                    audioRef.current;

                if (audio) {
                    audio.currentTime = 0;
                }

                await playSong(
                    currentSong
                );
            }

            return;
        }

        let newIndex;

        // ===============================
        // SHUFFLE
        // ===============================

        if (
            shuffle &&
            queue.length > 1
        ) {
            const availableIndexes =
                queue
                    .map(
                        (_, index) =>
                            index
                    )
                    .filter(
                        (index) =>
                            index !==
                            currentIndex
                    );

            const randomPosition =
                Math.floor(
                    Math.random() *
                    availableIndexes.length
                );

            newIndex =
                availableIndexes[
                randomPosition
                ];
        } else {
            // ===============================
            // NORMAL NEXT
            // ===============================

            if (
                currentIndex === -1 ||
                currentIndex >=
                queue.length - 1
            ) {
                if (
                    repeatMode ===
                    "all"
                ) {
                    newIndex = 0;
                } else {
                    setIsPlaying(false);
                    return;
                }
            } else {
                newIndex =
                    currentIndex + 1;
            }
        }

        const song =
            queue[newIndex];

        setCurrentIndex(
            newIndex
        );

        await saveQueue(
            queue,
            newIndex,
            repeatMode,
            shuffle
        );

        await playSong(song);
    };

    // ===============================
    // SHUFFLE
    // ===============================

    const toggleShuffle = async () => {
        const newShuffle =
            !shuffle;

        setShuffle(
            newShuffle
        );

        await saveQueue(
            queue,
            currentIndex,
            repeatMode,
            newShuffle
        );
    };

    // ===============================
    // REPEAT
    // ===============================

    const toggleRepeat = async () => {
        let newMode;

        if (
            repeatMode === "off"
        ) {
            newMode = "one";
        } else if (
            repeatMode === "one"
        ) {
            newMode = "all";
        } else {
            newMode = "off";
        }

        setRepeatMode(
            newMode
        );

        await saveQueue(
            queue,
            currentIndex,
            newMode,
            shuffle
        );
    };

    // ===============================
    // VOLUME
    // ===============================

    const setVolume = (volume) => {
        if (!audioRef.current) {
            return;
        }

        audioRef.current.volume =
            volume;
    };

    // ===============================
    // MEDIA SESSION
    // ===============================

    useEffect(() => {
        if (
            !("mediaSession" in navigator)
        ) {
            return;
        }

        if (!currentSong) {
            return;
        }

        const getCoverUrl = () => {
            if (!currentSong.coverUrl) {
                return "";
            }

            if (
                currentSong.coverUrl.startsWith(
                    "http://"
                ) ||
                currentSong.coverUrl.startsWith(
                    "https://"
                )
            ) {
                return currentSong.coverUrl;
            }

            return `${API_URL}${currentSong.coverUrl}`;
        };

        const artworkUrl =
            getCoverUrl();

        try {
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

                    artwork:
                        artworkUrl
                            ? [
                                {
                                    src: artworkUrl,
                                    sizes:
                                        "512x512",
                                    type:
                                        "image/png",
                                },
                            ]
                            : [],
                });
        } catch (error) {
            console.error(
                "Media metadata error:",
                error
            );
        }

        const handlePlay =
            () => {
                playSong(currentSong);
            };

        const handlePause =
            () => {
                pauseSong();
            };

        const handlePrevious =
            () => {
                previousSong();
            };

        const handleNext =
            () => {
                nextSong();
            };

        const handleSeekBackward =
            (details) => {
                const skip =
                    details.seekOffset ||
                    10;

                const audio =
                    audioRef.current;

                if (!audio) {
                    return;
                }

                audio.currentTime =
                    Math.max(
                        0,
                        audio.currentTime -
                        skip
                    );
            };

        const handleSeekForward =
            (details) => {
                const skip =
                    details.seekOffset ||
                    10;

                const audio =
                    audioRef.current;

                if (!audio) {
                    return;
                }

                audio.currentTime =
                    Math.min(
                        audio.duration ||
                        Infinity,
                        audio.currentTime +
                        skip
                    );
            };

        navigator.mediaSession.setActionHandler(
            "play",
            handlePlay
        );

        navigator.mediaSession.setActionHandler(
            "pause",
            handlePause
        );

        navigator.mediaSession.setActionHandler(
            "previoustrack",
            handlePrevious
        );

        navigator.mediaSession.setActionHandler(
            "nexttrack",
            handleNext
        );

        navigator.mediaSession.setActionHandler(
            "seekbackward",
            handleSeekBackward
        );

        navigator.mediaSession.setActionHandler(
            "seekforward",
            handleSeekForward
        );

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
                    "seekbackward",
                    null
                );

                navigator.mediaSession.setActionHandler(
                    "seekforward",
                    null
                );
            } catch {
                // Ignore unsupported action cleanup
            }
        };
    }, [currentSong]);

    // ===============================
    // MEDIA SESSION PLAYBACK STATE
    // ===============================

    useEffect(() => {
        if (
            !("mediaSession" in navigator)
        ) {
            return;
        }

        navigator.mediaSession.playbackState =
            isPlaying
                ? "playing"
                : "paused";
    }, [isPlaying]);

    // ===============================
    // MEDIA SESSION POSITION
    // ===============================

    useEffect(() => {
        if (
            !("mediaSession" in navigator)
        ) {
            return;
        }

        if (
            !currentSong ||
            !duration ||
            !Number.isFinite(duration)
        ) {
            return;
        }

        if (
            !Number.isFinite(
                currentTime
            )
        ) {
            return;
        }

        try {
            navigator.mediaSession.setPositionState(
                {
                    duration:
                        Math.max(
                            duration,
                            0.1
                        ),

                    playbackRate:
                        audioRef.current
                            ?.playbackRate ||
                        1,

                    position:
                        Math.min(
                            currentTime,
                            duration
                        ),
                }
            );
        } catch {
            // Ignore unsupported position state
        }
    }, [
        currentSong,
        currentTime,
        duration,
    ]);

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
            }}
        >
            {children}
        </MusicContext.Provider>
    );
}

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

export { MusicProvider };

