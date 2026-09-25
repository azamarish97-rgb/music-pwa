import { useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowLeft,
    Mail,
    Music2,
    Send,
} from "lucide-react";

function ForgotPassword() {
    const [email, setEmail] =
        useState("");

    const [loading, setLoading] =
        useState(false);

    const [message, setMessage] =
        useState("");

    const [error, setError] =
        useState("");

    const API_URL =
        "https://music-pwa-production.up.railway.app";

    const handleSubmit = async (
        event
    ) => {
        event.preventDefault();

        setMessage("");
        setError("");

        if (!email.trim()) {
            setError(
                "Please enter your email"
            );
            return;
        }

        try {
            setLoading(true);

            const response =
                await fetch(
                    `${API_URL}/api/auth/forgot-password`,
                    {
                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json",
                        },

                        body: JSON.stringify({
                            email: email
                                .trim()
                                .toLowerCase(),
                        }),
                    }
                );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Something went wrong"
                );
            }

            setMessage(
                "If an account exists with this email, a password reset link has been sent."
            );
        } catch (error) {
            console.error(
                "Forgot password error:",
                error
            );

            setError(
                error.message ||
                "Something went wrong"
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-black px-4 py-8 text-white">
            <div className="mx-auto flex min-h-[90vh] max-w-md items-center justify-center">
                <div className="w-full">

                    {/* LOGO */}

                    <div className="mb-8 text-center">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-black shadow-xl">
                            <Music2
                                size={32}
                            />
                        </div>

                        <h1 className="text-2xl font-bold">
                            Forgot Password?
                        </h1>

                        <p className="mt-2 text-sm text-zinc-500">
                            Enter your email and
                            we'll help you reset
                            your password.
                        </p>
                    </div>

                    {/* CARD */}

                    <div className="rounded-2xl border border-white/10 bg-zinc-900 p-5 shadow-2xl sm:p-6">

                        <form
                            onSubmit={
                                handleSubmit
                            }
                            className="space-y-5"
                        >

                            {/* EMAIL */}

                            <div>
                                <label className="mb-2 block text-sm font-medium text-zinc-300">
                                    Email
                                </label>

                                <div className="relative">
                                    <Mail
                                        size={18}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                                    />

                                    <input
                                        type="email"
                                        value={
                                            email
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            setEmail(
                                                event
                                                    .target
                                                    .value
                                            )
                                        }
                                        placeholder="Enter your email"
                                        autoComplete="email"
                                        className="w-full rounded-xl border border-white/10 bg-black py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-white/30"
                                    />
                                </div>
                            </div>

                            {/* ERROR */}

                            {error && (
                                <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                                    {error}
                                </div>
                            )}

                            {/* SUCCESS */}

                            {message && (
                                <div className="rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm leading-5 text-green-400">
                                    {message}
                                </div>
                            )}

                            {/* BUTTON */}

                            <button
                                type="submit"
                                disabled={
                                    loading
                                }
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-black transition hover:bg-zinc-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Send
                                    size={17}
                                />

                                {loading
                                    ? "Sending..."
                                    : "Send Reset Link"}
                            </button>
                        </form>

                        {/* BACK TO LOGIN */}

                        <Link
                            to="/login"
                            className="mt-5 flex items-center justify-center gap-2 text-sm text-zinc-400 transition hover:text-white"
                        >
                            <ArrowLeft
                                size={16}
                            />

                            Back to Login
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ForgotPassword;