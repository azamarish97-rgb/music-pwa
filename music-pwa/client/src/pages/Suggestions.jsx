import { useEffect, useState } from "react";
import {
    ArrowLeft,
    Send,
    Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

function Suggestions() {
    const navigate = useNavigate();

    const [name, setName] = useState("");
    const [message, setMessage] = useState("");

    const [suggestions, setSuggestions] =
        useState([]);

    const [loading, setLoading] = useState(false);
    const [loadingSuggestions, setLoadingSuggestions] =
        useState(true);

    const [error, setError] = useState("");

    useEffect(() => {
        fetchSuggestions();
    }, []);

    const fetchSuggestions = async () => {
        try {
            setLoadingSuggestions(true);

            const response = await fetch(
                "https://music-pwa-production.up.railway.app/api/suggestions"
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to load suggestions"
                );
            }

            setSuggestions(data);
        } catch (error) {
            console.error(
                "Suggestion loading error:",
                error
            );

            setError(
                "Failed to load suggestions"
            );
        } finally {
            setLoadingSuggestions(false);
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!message.trim()) {
            setError(
                "Please enter your suggestion."
            );
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                "https://music-pwa-production.up.railway.app/api/suggestions",
                {
                    method: "POST",
                    headers: {
                        "Content-Type":
                            "application/json",
                    },
                    body: JSON.stringify({
                        name:
                            name.trim() ||
                            "Anonymous",
                        message:
                            message.trim(),
                    }),
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to submit suggestion"
                );
            }

            /*
                Save delete token locally.

                Format:
                {
                    suggestionId: deleteToken
                }
            */
            if (
                data.suggestion?._id &&
                data.deleteToken
            ) {
                const savedTokens =
                    JSON.parse(
                        localStorage.getItem(
                            "suggestionDeleteTokens"
                        ) || "{}"
                    );

                savedTokens[
                    data.suggestion._id
                ] = data.deleteToken;

                localStorage.setItem(
                    "suggestionDeleteTokens",
                    JSON.stringify(
                        savedTokens
                    )
                );
            }

            setName("");
            setMessage("");

            await fetchSuggestions();
        } catch (error) {
            console.error(
                "Suggestion submit error:",
                error
            );

            setError(
                error.message ||
                "Failed to submit suggestion"
            );
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (
        suggestion
    ) => {
        try {
            const savedTokens =
                JSON.parse(
                    localStorage.getItem(
                        "suggestionDeleteTokens"
                    ) || "{}"
                );

            const deleteToken =
                savedTokens[
                suggestion._id
                ];

            if (!deleteToken) {
                alert(
                    "You can delete only suggestions created from this browser."
                );

                return;
            }

            const response = await fetch(
                `https://music-pwa-production.up.railway.app/api/suggestions/${suggestion._id}`,
                {
                    method: "DELETE",
                    headers: {
                        "Content-Type":
                            "application/json",
                    },
                    body: JSON.stringify({
                        deleteToken,
                    }),
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                alert(
                    data.message ||
                    "Unable to delete suggestion"
                );

                return;
            }

            setSuggestions((current) =>
                current.filter(
                    (item) =>
                        item._id !==
                        suggestion._id
                )
            );

            delete savedTokens[
                suggestion._id
            ];

            localStorage.setItem(
                "suggestionDeleteTokens",
                JSON.stringify(
                    savedTokens
                )
            );
        } catch (error) {
            console.error(
                "Delete suggestion error:",
                error
            );
        }
    };

    return (
        <div className="min-h-screen bg-black px-4 py-5 text-white sm:px-6 lg:px-8">
            {/* Header */}
            <div className="mb-6 flex items-center gap-3">
                <button
                    onClick={() => navigate(-1)}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 transition hover:bg-zinc-800"
                >
                    <ArrowLeft size={20} />
                </button>

                <div>
                    <p className="text-sm text-zinc-400">
                        Music PWA
                    </p>

                    <h1 className="text-xl font-bold sm:text-2xl">
                        Suggestion Box
                    </h1>
                </div>
            </div>

            {/* Form */}
            <div className="rounded-2xl border border-white/10 bg-zinc-900 p-4 sm:p-6">
                <h2 className="text-lg font-semibold">
                    Have an idea?
                </h2>

                <p className="mt-1 text-sm text-zinc-400">
                    Suggest a song, feature or improvement.
                </p>

                <form
                    onSubmit={handleSubmit}
                    className="mt-5 space-y-4"
                >
                    <input
                        type="text"
                        value={name}
                        onChange={(event) =>
                            setName(
                                event.target.value
                            )
                        }
                        placeholder="Your name (optional)"
                        maxLength={50}
                        className="h-12 w-full rounded-xl border border-white/10 bg-black px-4 text-white outline-none placeholder:text-zinc-600 focus:border-white/30"
                    />

                    <textarea
                        value={message}
                        onChange={(event) =>
                            setMessage(
                                event.target.value
                            )
                        }
                        placeholder="Write your suggestion..."
                        maxLength={500}
                        rows={5}
                        className="w-full resize-none rounded-xl border border-white/10 bg-black p-4 text-white outline-none placeholder:text-zinc-600 focus:border-white/30"
                    />

                    {error && (
                        <p className="text-sm text-red-400">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50"
                    >
                        <Send size={18} />

                        {loading
                            ? "Sending..."
                            : "Send Suggestion"}
                    </button>
                </form>
            </div>

            {/* Suggestions */}
            <div className="mt-6">
                <h2 className="mb-3 text-lg font-semibold">
                    Community Suggestions
                </h2>

                {loadingSuggestions ? (
                    <div className="py-10 text-center text-zinc-500">
                        Loading suggestions...
                    </div>
                ) : suggestions.length ===
                    0 ? (
                    <div className="rounded-2xl bg-zinc-900 py-10 text-center text-zinc-500">
                        No suggestions yet.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {suggestions.map(
                            (suggestion) => {
                                const savedTokens =
                                    JSON.parse(
                                        localStorage.getItem(
                                            "suggestionDeleteTokens"
                                        ) ||
                                        "{}"
                                    );

                                const canDelete =
                                    !!savedTokens[
                                    suggestion._id
                                    ];

                                return (
                                    <div
                                        key={
                                            suggestion._id
                                        }
                                        className="rounded-2xl border border-white/10 bg-zinc-900 p-4"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="font-medium">
                                                    {
                                                        suggestion.name
                                                    }
                                                </p>

                                                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
                                                    {
                                                        suggestion.message
                                                    }
                                                </p>
                                            </div>

                                            {canDelete && (
                                                <button
                                                    onClick={() =>
                                                        handleDelete(
                                                            suggestion
                                                        )
                                                    }
                                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400"
                                                    title="Delete your suggestion"
                                                >
                                                    <Trash2
                                                        size={
                                                            17
                                                        }
                                                    />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            }
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default Suggestions;