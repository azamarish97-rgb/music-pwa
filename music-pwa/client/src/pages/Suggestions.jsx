import { useEffect, useState } from "react";

import {
    ArrowLeft,
    Send,
    Trash2,
    ShieldCheck,
    Loader2,
    Lightbulb,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import API_URL from "../api/api";

function Suggestions() {
    const navigate = useNavigate();

    const [name, setName] = useState("");
    const [message, setMessage] = useState("");

    const [suggestions, setSuggestions] = useState([]);

    const [loading, setLoading] = useState(false);
    const [loadingSuggestions, setLoadingSuggestions] =
        useState(true);

    const [error, setError] = useState("");
    const [deletingId, setDeletingId] = useState(null);

    // =====================================================
    // CURRENT USER
    // =====================================================

    const getCurrentUser = () => {
        try {
            return JSON.parse(
                localStorage.getItem("user") || "null"
            );
        } catch {
            return null;
        }
    };

    const user = getCurrentUser();

    const isAdmin =
        user?.isAdmin === true ||
        user?.role === "admin";

    // =====================================================
    // FETCH SUGGESTIONS
    // =====================================================

    const fetchSuggestions = async () => {
        try {
            setLoadingSuggestions(true);
            setError("");

            const response = await fetch(
                `${API_URL}/api/suggestions`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to load suggestions"
                );
            }

            const result = Array.isArray(data)
                ? data
                : Array.isArray(data?.suggestions)
                    ? data.suggestions
                    : [];

            setSuggestions(result);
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

    useEffect(() => {
        fetchSuggestions();
    }, []);

    // =====================================================
    // SUBMIT SUGGESTION
    // =====================================================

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
                `${API_URL}/api/suggestions`,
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

            // =================================================
            // SAVE DELETE TOKEN
            // =================================================

            if (
                data.suggestion?._id &&
                data.deleteToken
            ) {
                let savedTokens = {};

                try {
                    savedTokens = JSON.parse(
                        localStorage.getItem(
                            "suggestionDeleteTokens"
                        ) || "{}"
                    );
                } catch {
                    savedTokens = {};
                }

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

    // =====================================================
    // DELETE SUGGESTION
    // =====================================================

    const handleDelete = async (suggestion) => {
        try {
            setDeletingId(suggestion._id);

            // =================================================
            // ADMIN DELETE
            // NO DELETE TOKEN REQUIRED
            // =================================================

            if (isAdmin) {
                const token =
                    localStorage.getItem("token");

                if (!token) {
                    alert(
                        "Admin session expired. Please login again."
                    );
                    return;
                }

                const adminUrl =
                    `${API_URL}/api/suggestions/admin/${suggestion._id}`;

                console.log(
                    "🛡️ ADMIN DELETE:",
                    adminUrl
                );

                const response =
                    await fetch(adminUrl, {
                        method: "DELETE",

                        headers: {
                            Authorization:
                                `Bearer ${token}`,
                        },
                    });

                const data =
                    await response.json();

                if (!response.ok) {
                    console.error(
                        "Admin delete failed:",
                        data
                    );

                    alert(
                        data.message ||
                        "Unable to delete suggestion"
                    );

                    return;
                }

                console.log(
                    "✅ Admin deleted suggestion"
                );

                setSuggestions(
                    (current) =>
                        current.filter(
                            (item) =>
                                item._id !==
                                suggestion._id
                        )
                );

                return;
            }

            // =================================================
            // NORMAL USER DELETE
            // DELETE TOKEN REQUIRED
            // =================================================

            let savedTokens = {};

            try {
                savedTokens = JSON.parse(
                    localStorage.getItem(
                        "suggestionDeleteTokens"
                    ) || "{}"
                );
            } catch {
                savedTokens = {};
            }

            const deleteToken =
                savedTokens[
                suggestion._id
                ];

            if (!deleteToken) {
                alert(
                    "You can delete only your own suggestion."
                );

                return;
            }

            const userUrl =
                `${API_URL}/api/suggestions/${suggestion._id}`;

            console.log(
                "👤 USER DELETE:",
                userUrl
            );

            const response =
                await fetch(userUrl, {
                    method: "DELETE",

                    headers: {
                        "Content-Type":
                            "application/json",
                    },

                    body: JSON.stringify({
                        deleteToken,
                    }),
                });

            const data =
                await response.json();

            if (!response.ok) {
                alert(
                    data.message ||
                    "Unable to delete suggestion"
                );

                return;
            }

            setSuggestions(
                (current) =>
                    current.filter(
                        (item) =>
                            item._id !==
                            suggestion._id
                    )
            );

            // Remove saved token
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

            alert(
                "Failed to delete suggestion."
            );
        } finally {
            setDeletingId(null);
        }
    };

    // =====================================================
    // UI
    // =====================================================

    return (
        <main className="min-h-screen bg-black px-4 py-5 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl">

                {/* =================================================
                    HEADER
                ================================================= */}

                <div className="mb-6 flex items-center gap-3">

                    <button
                        type="button"
                        onClick={() =>
                            navigate(-1)
                        }
                        className="
                            flex
                            h-10
                            w-10
                            shrink-0
                            items-center
                            justify-center
                            rounded-full
                            border
                            bg-zinc-900
                            transition
                            hover:bg-zinc-800
                            active:scale-95
                        "
                        style={{
                            borderColor:
                                "var(--theme-border)",
                        }}
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <div>
                        <p
                            className="text-sm"
                            style={{
                                color:
                                    "var(--theme-light)",
                            }}
                        >
                            Music PWA
                        </p>

                        <h1 className="text-xl font-black sm:text-2xl">
                            Suggestion Box
                        </h1>
                    </div>

                    {isAdmin && (
                        <div
                            className="
                                ml-auto
                                flex
                                items-center
                                gap-1.5
                                rounded-full
                                border
                                px-3
                                py-1.5
                                text-[11px]
                                font-semibold
                            "
                            style={{
                                color:
                                    "var(--theme-light)",

                                backgroundColor:
                                    "var(--theme-soft)",

                                borderColor:
                                    "var(--theme-border)",
                            }}
                        >
                            <ShieldCheck
                                size={14}
                            />

                            Admin
                        </div>
                    )}
                </div>

                {/* =================================================
                    FORM
                ================================================= */}

                <section
                    className="
                        rounded-3xl
                        border
                        bg-zinc-900
                        p-4
                        sm:p-6
                    "
                    style={{
                        borderColor:
                            "var(--theme-border)",

                        boxShadow:
                            "0 0 25px var(--theme-glow)",
                    }}
                >
                    <div className="flex items-start gap-3">

                        <div
                            className="
                                flex
                                h-11
                                w-11
                                shrink-0
                                items-center
                                justify-center
                                rounded-2xl
                                border
                            "
                            style={{
                                backgroundColor:
                                    "var(--theme-soft)",

                                borderColor:
                                    "var(--theme-border)",
                            }}
                        >
                            <Lightbulb
                                size={21}
                                style={{
                                    color:
                                        "var(--theme-light)",
                                }}
                            />
                        </div>

                        <div>
                            <h2 className="text-lg font-bold">
                                Have an idea?
                            </h2>

                            <p className="mt-1 text-sm text-zinc-400">
                                Suggest a song, feature or
                                improvement.
                            </p>
                        </div>
                    </div>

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
                            className="
                                h-12
                                w-full
                                rounded-xl
                                border
                                bg-black
                                px-4
                                text-white
                                outline-none
                                transition
                                placeholder:text-zinc-600
                            "
                            style={{
                                borderColor:
                                    "rgba(255,255,255,0.10)",
                            }}
                            onFocus={(event) => {
                                event.currentTarget.style.borderColor =
                                    "var(--theme-border)";
                            }}
                            onBlur={(event) => {
                                event.currentTarget.style.borderColor =
                                    "rgba(255,255,255,0.10)";
                            }}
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
                            className="
                                w-full
                                resize-none
                                rounded-xl
                                border
                                bg-black
                                p-4
                                text-white
                                outline-none
                                transition
                                placeholder:text-zinc-600
                            "
                            style={{
                                borderColor:
                                    "rgba(255,255,255,0.10)",
                            }}
                            onFocus={(event) => {
                                event.currentTarget.style.borderColor =
                                    "var(--theme-border)";
                            }}
                            onBlur={(event) => {
                                event.currentTarget.style.borderColor =
                                    "rgba(255,255,255,0.10)";
                            }}
                        />

                        {error && (
                            <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3">
                                <p className="text-sm text-red-400">
                                    {error}
                                </p>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="
                                flex
                                h-12
                                w-full
                                items-center
                                justify-center
                                gap-2
                                rounded-xl
                                font-bold
                                text-white
                                transition
                                active:scale-[0.99]
                                disabled:cursor-not-allowed
                                disabled:opacity-50
                            "
                            style={{
                                backgroundColor:
                                    "var(--theme)",

                                boxShadow:
                                    "0 0 20px var(--theme-glow)",
                            }}
                        >
                            {loading ? (
                                <Loader2
                                    size={18}
                                    className="animate-spin"
                                />
                            ) : (
                                <Send size={18} />
                            )}

                            {loading
                                ? "Sending..."
                                : "Send Suggestion"}
                        </button>
                    </form>
                </section>

                {/* =================================================
                    SUGGESTIONS
                ================================================= */}

                <section className="mt-8">

                    <div className="mb-4 flex items-center justify-between">

                        <div>
                            <h2 className="text-lg font-bold">
                                Community Suggestions
                            </h2>

                            <p className="mt-1 text-xs text-zinc-600">
                                Ideas shared by the community
                            </p>
                        </div>

                        {suggestions.length > 0 && (
                            <span
                                className="
                                    rounded-full
                                    border
                                    px-2.5
                                    py-1
                                    text-[10px]
                                    font-semibold
                                "
                                style={{
                                    color:
                                        "var(--theme-light)",

                                    backgroundColor:
                                        "var(--theme-soft)",

                                    borderColor:
                                        "var(--theme-border)",
                                }}
                            >
                                {suggestions.length}
                            </span>
                        )}
                    </div>

                    {/* LOADING */}

                    {loadingSuggestions ? (
                        <div className="py-12 text-center">

                            <Loader2
                                size={26}
                                className="mx-auto animate-spin"
                                style={{
                                    color:
                                        "var(--theme-light)",
                                }}
                            />

                            <p className="mt-3 text-sm text-zinc-500">
                                Loading suggestions...
                            </p>
                        </div>
                    ) : suggestions.length === 0 ? (

                        /* EMPTY */

                        <div
                            className="
                                rounded-2xl
                                border
                                bg-zinc-900
                                py-12
                                text-center
                                text-zinc-500
                            "
                            style={{
                                borderColor:
                                    "var(--theme-border)",
                            }}
                        >
                            <Lightbulb
                                size={28}
                                className="mx-auto mb-3"
                                style={{
                                    color:
                                        "var(--theme-light)",
                                }}
                            />

                            No suggestions yet.
                        </div>

                    ) : (

                        /* LIST */

                        <div className="space-y-3">

                            {suggestions.map(
                                (suggestion) => {

                                    let savedTokens =
                                        {};

                                    try {
                                        savedTokens =
                                            JSON.parse(
                                                localStorage.getItem(
                                                    "suggestionDeleteTokens"
                                                ) ||
                                                "{}"
                                            );
                                    } catch {
                                        savedTokens =
                                            {};
                                    }

                                    const canDelete =
                                        isAdmin ||
                                        !!savedTokens[
                                        suggestion._id
                                        ];

                                    const isDeleting =
                                        deletingId ===
                                        suggestion._id;

                                    return (
                                        <article
                                            key={
                                                suggestion._id
                                            }
                                            className="
                                                rounded-2xl
                                                border
                                                bg-zinc-900
                                                p-4
                                                transition
                                                hover:bg-zinc-900/80
                                            "
                                            style={{
                                                borderColor:
                                                    isAdmin
                                                        ? "var(--theme-border)"
                                                        : "rgba(255,255,255,0.08)",
                                            }}
                                        >
                                            <div className="flex items-start justify-between gap-3">

                                                {/* CONTENT */}

                                                <div className="min-w-0">

                                                    <div className="flex flex-wrap items-center gap-2">

                                                        <p className="font-semibold">
                                                            {
                                                                suggestion.name
                                                            }
                                                        </p>

                                                        {isAdmin && (
                                                            <span
                                                                className="
                                                                    flex
                                                                    items-center
                                                                    gap-1
                                                                    rounded-full
                                                                    border
                                                                    px-2
                                                                    py-0.5
                                                                    text-[9px]
                                                                    font-semibold
                                                                "
                                                                style={{
                                                                    color:
                                                                        "var(--theme-light)",

                                                                    backgroundColor:
                                                                        "var(--theme-soft)",

                                                                    borderColor:
                                                                        "var(--theme-border)",
                                                                }}
                                                            >
                                                                <ShieldCheck
                                                                    size={
                                                                        10
                                                                    }
                                                                />

                                                                ADMIN
                                                            </span>
                                                        )}

                                                        {!isAdmin &&
                                                            savedTokens[
                                                            suggestion._id
                                                            ] && (
                                                                <span
                                                                    className="
                                                                        rounded-full
                                                                        border
                                                                        px-2
                                                                        py-0.5
                                                                        text-[9px]
                                                                        font-semibold
                                                                    "
                                                                    style={{
                                                                        color:
                                                                            "var(--theme-light)",

                                                                        backgroundColor:
                                                                            "var(--theme-soft)",

                                                                        borderColor:
                                                                            "var(--theme-border)",
                                                                    }}
                                                                >
                                                                    YOURS
                                                                </span>
                                                            )}
                                                    </div>

                                                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
                                                        {
                                                            suggestion.message
                                                        }
                                                    </p>

                                                    {suggestion.createdAt && (
                                                        <p className="mt-3 text-[10px] text-zinc-700">
                                                            {new Date(
                                                                suggestion.createdAt
                                                            ).toLocaleString()}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* DELETE BUTTON */}

                                                {canDelete && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleDelete(
                                                                suggestion
                                                            )
                                                        }
                                                        disabled={
                                                            isDeleting
                                                        }
                                                        className="
                                                            flex
                                                            h-9
                                                            w-9
                                                            shrink-0
                                                            items-center
                                                            justify-center
                                                            rounded-lg
                                                            text-zinc-500
                                                            transition
                                                            hover:bg-red-500/10
                                                            hover:text-red-400
                                                            disabled:cursor-not-allowed
                                                            disabled:opacity-50
                                                        "
                                                        title={
                                                            isAdmin
                                                                ? "Admin: Delete suggestion"
                                                                : "Delete your suggestion"
                                                        }
                                                    >
                                                        {isDeleting ? (
                                                            <Loader2
                                                                size={
                                                                    17
                                                                }
                                                                className="animate-spin"
                                                            />
                                                        ) : (
                                                            <Trash2
                                                                size={
                                                                    17
                                                                }
                                                            />
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </article>
                                    );
                                }
                            )}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}

export default Suggestions;