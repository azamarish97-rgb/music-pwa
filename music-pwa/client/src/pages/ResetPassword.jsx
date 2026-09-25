import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Eye,
    EyeOff,
    LockKeyhole,
    Music2,
} from "lucide-react";

function ResetPassword() {
    const { token } = useParams();

    const navigate = useNavigate();

    const [password, setPassword] =
        useState("");

    const [confirmPassword, setConfirmPassword] =
        useState("");

    const [showPassword, setShowPassword] =
        useState(false);

    const [showConfirmPassword, setShowConfirmPassword] =
        useState(false);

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

        if (!token) {
            setError(
                "Invalid password reset link"
            );
            return;
        }

        if (!password) {
            setError(
                "Please enter a new password"
            );
            return;
        }

        if (password.length < 6) {
            setError(
                "Password must be at least 6 characters"
            );
            return;
        }

        if (
            password !==
            confirmPassword
        ) {
            setError(
                "Passwords do not match"
            );
            return;
        }

        try {
            setLoading(true);

            const response =
                await fetch(
                    `${API_URL}/api/auth/reset-password/${token}`,
                    {
                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json",
                        },

                        body: JSON.stringify({
                            password,
                        }),
                    }
                );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to reset password"
                );
            }

            setMessage(
                "Password reset successfully. You can now login."
            );

            setPassword("");
            setConfirmPassword("");

            setTimeout(() => {
                navigate("/login");
            }, 2000);
        } catch (error) {
            console.error(
                "Reset password error:",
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
                            Reset Password
                        </h1>

                        <p className="mt-2 text-sm text-zinc-500">
                            Create a new password
                            for your account.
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

                            {/* NEW PASSWORD */}

                            <div>
                                <label className="mb-2 block text-sm font-medium text-zinc-300">
                                    New Password
                                </label>

                                <div className="relative">
                                    <LockKeyhole
                                        size={18}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                                    />

                                    <input
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        value={
                                            password
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            setPassword(
                                                event
                                                    .target
                                                    .value
                                            )
                                        }
                                        placeholder="Enter new password"
                                        autoComplete="new-password"
                                        className="w-full rounded-xl border border-white/10 bg-black py-3 pl-10 pr-12 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-white/30"
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword(
                                                (
                                                    value
                                                ) =>
                                                    !value
                                            )
                                        }
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition hover:text-white"
                                    >
                                        {showPassword ? (
                                            <EyeOff
                                                size={
                                                    18
                                                }
                                            />
                                        ) : (
                                            <Eye
                                                size={
                                                    18
                                                }
                                            />
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* CONFIRM PASSWORD */}

                            <div>
                                <label className="mb-2 block text-sm font-medium text-zinc-300">
                                    Confirm Password
                                </label>

                                <div className="relative">
                                    <LockKeyhole
                                        size={18}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                                    />

                                    <input
                                        type={
                                            showConfirmPassword
                                                ? "text"
                                                : "password"
                                        }
                                        value={
                                            confirmPassword
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            setConfirmPassword(
                                                event
                                                    .target
                                                    .value
                                            )
                                        }
                                        placeholder="Confirm new password"
                                        autoComplete="new-password"
                                        className="w-full rounded-xl border border-white/10 bg-black py-3 pl-10 pr-12 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-white/30"
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowConfirmPassword(
                                                (
                                                    value
                                                ) =>
                                                    !value
                                            )
                                        }
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition hover:text-white"
                                    >
                                        {showConfirmPassword ? (
                                            <EyeOff
                                                size={
                                                    18
                                                }
                                            />
                                        ) : (
                                            <Eye
                                                size={
                                                    18
                                                }
                                            />
                                        )}
                                    </button>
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
                                    loading ||
                                    Boolean(
                                        message
                                    )
                                }
                                className="w-full rounded-xl bg-white px-4 py-3 text-sm font-bold text-black transition hover:bg-zinc-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading
                                    ? "Resetting..."
                                    : "Reset Password"}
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

export default ResetPassword;
