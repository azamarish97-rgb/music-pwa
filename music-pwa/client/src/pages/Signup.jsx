import { useState } from "react";

import {
    Eye,
    EyeOff,
    UserPlus,
} from "lucide-react";

import {
    Link,
    useNavigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

function Signup() {
    const navigate = useNavigate();

    const { login } = useAuth();

    const [username, setUsername] =
        useState("");

    const [email, setEmail] =
        useState("");

    const [password, setPassword] =
        useState("");

    const [showPassword, setShowPassword] =
        useState(false);

    const [loading, setLoading] =
        useState(false);

    const [message, setMessage] =
        useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        setLoading(true);
        setMessage("");

        try {
            const response =
                await fetch(
                    "https://music-pwa-production.up.railway.app/api/auth/signup",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json",
                        },

                        body: JSON.stringify({
                            username,
                            email,
                            password,
                        }),
                    }
                );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Signup failed"
                );
            }

            // AuthContext handles
            // localStorage + user state
            login(data);

            navigate("/");

        } catch (error) {
            console.error(
                "Signup error:",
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
        <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-8">

            <div className="w-full max-w-md">

                {/* Header */}

                <div className="mb-8 text-center">

                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white text-2xl text-black">
                        🎵
                    </div>

                    <h1 className="text-3xl font-bold">
                        Create Account
                    </h1>

                    <p className="mt-2 text-sm text-gray-400">
                        Join Music PWA and start listening.
                    </p>

                </div>

                {/* Form */}

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5 rounded-2xl border border-white/10 bg-zinc-950 p-5 md:p-6"
                >

                    {/* Username */}

                    <div>

                        <label className="mb-2 block text-sm font-medium">
                            Username
                        </label>

                        <input
                            type="text"
                            value={username}
                            onChange={(e) =>
                                setUsername(
                                    e.target.value
                                )
                            }
                            placeholder="Your username"
                            required
                            minLength={3}
                            autoComplete="username"
                            className="h-12 w-full rounded-xl border border-white/10 bg-zinc-900 px-4 text-white outline-none placeholder:text-gray-500 focus:border-white/30"
                        />

                    </div>

                    {/* Email */}

                    <div>

                        <label className="mb-2 block text-sm font-medium">
                            Email
                        </label>

                        <input
                            type="email"
                            value={email}
                            onChange={(e) =>
                                setEmail(
                                    e.target.value
                                )
                            }
                            placeholder="you@example.com"
                            required
                            autoComplete="email"
                            className="h-12 w-full rounded-xl border border-white/10 bg-zinc-900 px-4 text-white outline-none placeholder:text-gray-500 focus:border-white/30"
                        />

                    </div>

                    {/* Password */}

                    <div>

                        <label className="mb-2 block text-sm font-medium">
                            Password
                        </label>

                        <div className="relative">

                            <input
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                value={password}
                                onChange={(e) =>
                                    setPassword(
                                        e.target.value
                                    )
                                }
                                placeholder="Minimum 6 characters"
                                required
                                minLength={6}
                                autoComplete="new-password"
                                className="h-12 w-full rounded-xl border border-white/10 bg-zinc-900 px-4 pr-12 text-white outline-none placeholder:text-gray-500 focus:border-white/30"
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    setShowPassword(
                                        !showPassword
                                    )
                                }
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                            >
                                {showPassword ? (
                                    <EyeOff size={20} />
                                ) : (
                                    <Eye size={20} />
                                )}
                            </button>

                        </div>

                    </div>

                    {/* Message */}

                    {message && (
                        <div className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-sm text-gray-300">
                            {message}
                        </div>
                    )}

                    {/* Signup */}

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white font-semibold text-black transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <UserPlus size={19} />

                        {loading
                            ? "Creating account..."
                            : "Create Account"}
                    </button>

                    {/* Login */}

                    <p className="text-center text-sm text-gray-400">

                        Already have an account?{" "}

                        <Link
                            to="/login"
                            className="font-medium text-white hover:underline"
                        >
                            Login
                        </Link>

                    </p>

                </form>

            </div>

        </div>
    );
}

export default Signup;