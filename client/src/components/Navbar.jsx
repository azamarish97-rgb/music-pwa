import { useEffect, useState } from "react";

import {
    Home,
    Search,
    Library,
    Upload,
    LogIn,
    User,
    MessageSquarePlus,
    ShieldCheck,
    Music2,
    Palette,
    Check,
    Radio,
} from "lucide-react";

import { Link, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

function Navbar() {
    const location = useLocation();

    const { user, isLoggedIn } = useAuth();

    const isAdmin =
        isLoggedIn && user?.role === "admin";

    const [showTheme, setShowTheme] =
        useState(false);

    {/* SONG STATUS */ }

    <Link
        to="/song-status-upload"
        title="Upload Song Status"
        className="
        flex
        items-center
        gap-2
        rounded-xl
        px-3
        py-2.5
        text-sm
        font-semibold
        text-white
        transition
        hover:brightness-110
    "
        style={{
            backgroundColor: "var(--theme)",
        }}
    >
        <Radio size={17} />
        <span>Song Status</span>
    </Link>

    const themes = [
        {
            name: "Purple",
            color: "#a855f7",
            light: "#c084fc",
            dark: "#7e22ce",
            soft: "rgba(168, 85, 247, 0.12)",
            border: "rgba(168, 85, 247, 0.28)",
            glow: "rgba(168, 85, 247, 0.22)",
        },
        {
            name: "Blue",
            color: "#3b82f6",
            light: "#60a5fa",
            dark: "#1d4ed8",
            soft: "rgba(59, 130, 246, 0.12)",
            border: "rgba(59, 130, 246, 0.28)",
            glow: "rgba(59, 130, 246, 0.22)",
        },
        {
            name: "Green",
            color: "#22c55e",
            light: "#4ade80",
            dark: "#15803d",
            soft: "rgba(34, 197, 94, 0.12)",
            border: "rgba(34, 197, 94, 0.28)",
            glow: "rgba(34, 197, 94, 0.22)",
        },
        {
            name: "Red",
            color: "#ef4444",
            light: "#f87171",
            dark: "#b91c1c",
            soft: "rgba(239, 68, 68, 0.12)",
            border: "rgba(239, 68, 68, 0.28)",
            glow: "rgba(239, 68, 68, 0.22)",
        },
        {
            name: "Pink",
            color: "#ec4899",
            light: "#f472b6",
            dark: "#be185d",
            soft: "rgba(236, 72, 153, 0.12)",
            border: "rgba(236, 72, 153, 0.28)",
            glow: "rgba(236, 72, 153, 0.22)",
        },
        {
            name: "Orange",
            color: "#f97316",
            light: "#fb923c",
            dark: "#c2410c",
            soft: "rgba(249, 115, 22, 0.12)",
            border: "rgba(249, 115, 22, 0.28)",
            glow: "rgba(249, 115, 22, 0.22)",
        },
        {
            name: "Gold",
            color: "#eab308",
            light: "#facc15",
            dark: "#a16207",
            soft: "rgba(234, 179, 8, 0.12)",
            border: "rgba(234, 179, 8, 0.28)",
            glow: "rgba(234, 179, 8, 0.22)",
        },
        {
            name: "Cyan",
            color: "#06b6d4",
            light: "#22d3ee",
            dark: "#0e7490",
            soft: "rgba(6, 182, 212, 0.12)",
            border: "rgba(6, 182, 212, 0.28)",
            glow: "rgba(6, 182, 212, 0.22)",
        },
    ];

    const navItems = [
        {
            name: "Home",
            path: "/",
            icon: Home,
        },
        {
            name: "Search",
            path: "/search",
            icon: Search,
        },
        {
            name: "Library",
            path: isLoggedIn
                ? "/library"
                : "/login",
            icon: Library,
        },
        {
            name: "Upload",
            path: "/upload",
            icon: Upload,
        },
        {
            name: "Suggestions",
            path: "/suggestions",
            icon: MessageSquarePlus,
        },
    ];

    const isActive = (path) => {
        if (path === "/") {
            return location.pathname === "/";
        }

        return location.pathname.startsWith(path);
    };

    const applyTheme = (theme) => {
        const root =
            document.documentElement;

        root.style.setProperty(
            "--theme",
            theme.color
        );

        root.style.setProperty(
            "--theme-light",
            theme.light
        );

        root.style.setProperty(
            "--theme-dark",
            theme.dark
        );

        root.style.setProperty(
            "--theme-soft",
            theme.soft
        );

        root.style.setProperty(
            "--theme-border",
            theme.border
        );

        root.style.setProperty(
            "--theme-glow",
            theme.glow
        );

        localStorage.setItem(
            "arish-music-theme",
            JSON.stringify(theme)
        );

        setShowTheme(false);
    };

    useEffect(() => {
        const savedTheme =
            localStorage.getItem(
                "arish-music-theme"
            );

        if (!savedTheme) return;

        try {
            const theme =
                JSON.parse(savedTheme);

            const root =
                document.documentElement;

            root.style.setProperty(
                "--theme",
                theme.color
            );

            root.style.setProperty(
                "--theme-light",
                theme.light
            );

            root.style.setProperty(
                "--theme-dark",
                theme.dark
            );

            root.style.setProperty(
                "--theme-soft",
                theme.soft
            );

            root.style.setProperty(
                "--theme-border",
                theme.border
            );

            root.style.setProperty(
                "--theme-glow",
                theme.glow
            );
        } catch (error) {
            console.error(
                "Theme load error:",
                error
            );
        }
    }, []);

    const getCurrentTheme = () => {
        const savedTheme =
            localStorage.getItem(
                "arish-music-theme"
            );

        if (!savedTheme) {
            return themes[0].color;
        }

        try {
            return JSON.parse(savedTheme)
                .color;
        } catch {
            return themes[0].color;
        }
    };

    const currentTheme =
        getCurrentTheme();

    return (
        <>
            {/* =====================================================
                DESKTOP NAVBAR
            ====================================================== */}

            <nav
                className="
                    sticky
                    top-0
                    z-50
                    hidden
                    border-b
                    border-white/10
                    bg-black/85
                    backdrop-blur-xl
                    md:block
                "
            >
                <div
                    className="
                        mx-auto
                        flex
                        h-[68px]
                        max-w-7xl
                        items-center
                        justify-between
                        px-6
                    "
                >
                    {/* LOGO */}

                    <Link
                        to="/"
                        className="group flex items-center gap-2.5"
                    >
                        <div
                            className="
                                flex
                                h-9
                                w-9
                                items-center
                                justify-center
                                rounded-xl
                                text-white
                                shadow-lg
                                transition-transform
                                duration-200
                                group-hover:scale-105
                            "
                            style={{
                                backgroundColor:
                                    "var(--theme)",
                            }}
                        >
                            <Music2 size={20} />
                        </div>

                        <div className="leading-none">
                            <div className="text-[16px] font-bold tracking-tight text-white">
                                Arish Music
                            </div>

                            <div className="mt-1 text-[9px] font-medium uppercase tracking-[0.22em] text-zinc-500">
                                Listen & Discover
                            </div>
                        </div>
                    </Link>

                    {/* NAVIGATION */}

                    <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-zinc-950/80 p-1">
                        {navItems.map((item) => {
                            const Icon =
                                item.icon;

                            const active =
                                isActive(
                                    item.path
                                );

                            return (
                                <Link
                                    key={
                                        item.name
                                    }
                                    to={
                                        item.path
                                    }
                                    className={`
                                        flex
                                        items-center
                                        gap-2
                                        rounded-xl
                                        px-3.5
                                        py-2.5
                                        text-sm
                                        font-medium
                                        transition-all
                                        duration-200
                                        ${active
                                            ? "text-white shadow-sm"
                                            : "text-zinc-400 hover:bg-white/10 hover:text-white"
                                        }
                                    `}
                                    style={
                                        active
                                            ? {
                                                backgroundColor:
                                                    "var(--theme)",
                                            }
                                            : {}
                                    }
                                >
                                    <Icon
                                        size={
                                            17
                                        }
                                        strokeWidth={
                                            active
                                                ? 2.3
                                                : 2
                                        }
                                    />

                                    <span>
                                        {
                                            item.name
                                        }
                                    </span>
                                </Link>
                            );
                        })}
                    </div>

                    {/* RIGHT SIDE */}

                    <div className="flex items-center gap-2">
                        {/* THEME */}

                        <div className="relative">
                            <button
                                onClick={() =>
                                    setShowTheme(
                                        (prev) =>
                                            !prev
                                    )
                                }
                                title="Change theme"
                                className="
                                    flex
                                    h-10
                                    w-10
                                    items-center
                                    justify-center
                                    rounded-xl
                                    border
                                    border-white/10
                                    bg-zinc-900
                                    text-zinc-300
                                    transition
                                    hover:bg-zinc-800
                                    hover:text-white
                                "
                            >
                                <Palette
                                    size={
                                        18
                                    }
                                />
                            </button>

                            {showTheme && (
                                <div
                                    className="
                                        absolute
                                        right-0
                                        top-12
                                        z-[100]
                                        w-56
                                        rounded-2xl
                                        border
                                        border-white/10
                                        bg-zinc-950
                                        p-3
                                        shadow-2xl
                                    "
                                >
                                    <div className="mb-3">
                                        <p className="text-sm font-semibold text-white">
                                            Choose
                                            Theme
                                        </p>

                                        <p className="mt-1 text-[11px] text-zinc-500">
                                            Change
                                            your
                                            music
                                            app
                                            color
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-4 gap-3">
                                        {themes.map(
                                            (
                                                theme
                                            ) => {
                                                const selected =
                                                    currentTheme ===
                                                    theme.color;

                                                return (
                                                    <button
                                                        key={
                                                            theme.name
                                                        }
                                                        onClick={() =>
                                                            applyTheme(
                                                                theme
                                                            )
                                                        }
                                                        title={
                                                            theme.name
                                                        }
                                                        className="
                                                            relative
                                                            flex
                                                            h-10
                                                            w-10
                                                            items-center
                                                            justify-center
                                                            rounded-full
                                                            border-2
                                                            border-white/10
                                                            transition
                                                            hover:scale-110
                                                            active:scale-95
                                                        "
                                                        style={{
                                                            backgroundColor:
                                                                theme.color,
                                                        }}
                                                    >
                                                        {selected && (
                                                            <Check
                                                                size={
                                                                    18
                                                                }
                                                                className="text-white"
                                                                strokeWidth={
                                                                    3
                                                                }
                                                            />
                                                        )}
                                                    </button>
                                                );
                                            }
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* ADMIN */}

                        {isAdmin && (
                            <Link
                                to="/admin"
                                title="Admin Panel"
                                className={`
                                    flex
                                    items-center
                                    gap-2
                                    rounded-xl
                                    px-3
                                    py-2.5
                                    text-sm
                                    font-medium
                                    transition
                                    ${isActive(
                                    "/admin"
                                )
                                        ? "text-white"
                                        : "border border-red-500/20 bg-red-500/5 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                                    }
                                `}
                                style={
                                    isActive(
                                        "/admin"
                                    )
                                        ? {
                                            backgroundColor:
                                                "var(--theme)",
                                        }
                                        : {}
                                }
                            >
                                <ShieldCheck
                                    size={
                                        17
                                    }
                                />

                                <span>
                                    Admin
                                </span>
                            </Link>
                        )}

                        {/* PROFILE / LOGIN */}

                        {isLoggedIn ? (
                            <Link
                                to="/profile"
                                className={`
                                    flex
                                    max-w-40
                                    items-center
                                    gap-2
                                    rounded-xl
                                    border
                                    px-3
                                    py-2.5
                                    text-sm
                                    font-medium
                                    transition
                                    ${isActive(
                                    "/profile"
                                )
                                        ? "text-white"
                                        : "border-white/10 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                                    }
                                `}
                                style={
                                    isActive(
                                        "/profile"
                                    )
                                        ? {
                                            borderColor:
                                                "var(--theme)",
                                            backgroundColor:
                                                "var(--theme)",
                                        }
                                        : {}
                                }
                            >
                                <User
                                    size={
                                        17
                                    }
                                />

                                <span className="max-w-24 truncate">
                                    {user?.username ||
                                        "Profile"}
                                </span>
                            </Link>
                        ) : (
                            <Link
                                to="/login"
                                className="
                                    flex
                                    items-center
                                    gap-2
                                    rounded-xl
                                    px-4
                                    py-2.5
                                    text-sm
                                    font-semibold
                                    text-white
                                    transition
                                    hover:brightness-110
                                "
                                style={{
                                    backgroundColor:
                                        "var(--theme)",
                                }}
                            >
                                <LogIn
                                    size={
                                        17
                                    }
                                />

                                <span>
                                    Login
                                </span>
                            </Link>
                        )}
                    </div>
                </div>
            </nav>

            {/* =====================================================
                MOBILE TOP HEADER
            ====================================================== */}

            <header
                className="
                    sticky
                    top-0
                    z-50
                    flex
                    h-[62px]
                    items-center
                    justify-between
                    border-b
                    border-white/10
                    bg-black/90
                    px-4
                    backdrop-blur-xl
                    md:hidden
                "
            >
                {/* LOGO */}

                <Link
                    to="/"
                    className="flex items-center gap-2.5"
                >
                    <div
                        className="
                            flex
                            h-9
                            w-9
                            items-center
                            justify-center
                            rounded-xl
                            text-white
                            shadow-lg
                        "
                        style={{
                            backgroundColor:
                                "var(--theme)",
                        }}
                    >
                        <Music2 size={19} />
                    </div>

                    <div>
                        <div className="text-[15px] font-bold leading-none text-white">
                            Arish Music
                        </div>

                        <div className="mt-1 text-[8px] uppercase tracking-[0.18em] text-zinc-500">
                            Music for you
                        </div>
                    </div>
                </Link>

                {/* RIGHT */}

                <div className="flex items-center gap-2">
                    {/* THEME */}

                    <div className="relative">
                        <button
                            onClick={() =>
                                setShowTheme(
                                    (prev) =>
                                        !prev
                                )
                            }
                            title="Theme"
                            className="
                                flex
                                h-10
                                w-10
                                items-center
                                justify-center
                                rounded-full
                                border
                                border-white/10
                                bg-zinc-900
                                text-zinc-300
                            "
                        >
                            <Palette
                                size={18}
                            />
                        </button>

                        {showTheme && (
                            <div
                                className="
                                    absolute
                                    right-0
                                    top-12
                                    z-[100]
                                    w-52
                                    rounded-2xl
                                    border
                                    border-white/10
                                    bg-zinc-950
                                    p-3
                                    shadow-2xl
                                "
                            >
                                <div className="mb-3">
                                    <p className="text-sm font-semibold text-white">
                                        Theme
                                    </p>

                                    <p className="mt-1 text-[11px] text-zinc-500">
                                        Choose
                                        your
                                        color
                                    </p>
                                </div>

                                <div className="grid grid-cols-4 gap-3">
                                    {themes.map(
                                        (
                                            theme
                                        ) => {
                                            const selected =
                                                currentTheme ===
                                                theme.color;

                                            return (
                                                <button
                                                    key={
                                                        theme.name
                                                    }
                                                    onClick={() =>
                                                        applyTheme(
                                                            theme
                                                        )
                                                    }
                                                    title={
                                                        theme.name
                                                    }
                                                    className="
                                                        relative
                                                        flex
                                                        h-9
                                                        w-9
                                                        items-center
                                                        justify-center
                                                        rounded-full
                                                        border
                                                        border-white/10
                                                        transition
                                                        hover:scale-110
                                                        active:scale-95
                                                    "
                                                    style={{
                                                        backgroundColor:
                                                            theme.color,
                                                    }}
                                                >
                                                    {selected && (
                                                        <Check
                                                            size={
                                                                16
                                                            }
                                                            className="text-white"
                                                            strokeWidth={
                                                                3
                                                            }
                                                        />
                                                    )}
                                                </button>
                                            );
                                        }
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ADMIN */}

                    {isAdmin && (
                        <Link
                            to="/admin"
                            className={`
                                flex
                                h-10
                                w-10
                                items-center
                                justify-center
                                rounded-full
                                transition
                                ${isActive(
                                "/admin"
                            )
                                    ? "text-white"
                                    : "border border-red-500/20 bg-red-500/10 text-red-400"
                                }
                            `}
                            style={
                                isActive(
                                    "/admin"
                                )
                                    ? {
                                        backgroundColor:
                                            "var(--theme)",
                                    }
                                    : {}
                            }
                            title="Admin"
                        >
                            <ShieldCheck
                                size={19}
                            />
                        </Link>
                    )}

                    {/* SUGGESTIONS */}

                    <Link
                        to="/suggestions"
                        className={`
                            flex
                            h-10
                            w-10
                            items-center
                            justify-center
                            rounded-full
                            transition
                            ${isActive(
                            "/suggestions"
                        )
                                ? "text-white"
                                : "border border-white/10 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
                            }
                        `}
                        style={
                            isActive(
                                "/suggestions"
                            )
                                ? {
                                    backgroundColor:
                                        "var(--theme)",
                                }
                                : {}
                        }
                        title="Suggestions"
                    >
                        <MessageSquarePlus
                            size={19}
                        />
                    </Link>

                    {/* PROFILE / LOGIN */}

                    {isLoggedIn ? (
                        <Link
                            to="/profile"
                            className={`
                                flex
                                max-w-[135px]
                                items-center
                                gap-2
                                rounded-full
                                border
                                px-3
                                py-2
                                text-sm
                                font-medium
                                transition
                                ${isActive(
                                "/profile"
                            )
                                    ? "text-white"
                                    : "border-white/10 bg-zinc-900 text-zinc-300"
                                }
                            `}
                            style={
                                isActive(
                                    "/profile"
                                )
                                    ? {
                                        borderColor:
                                            "var(--theme)",
                                        backgroundColor:
                                            "var(--theme)",
                                    }
                                    : {}
                            }
                        >
                            <User
                                size={
                                    17
                                }
                            />

                            <span className="truncate">
                                {user?.username ||
                                    "Profile"}
                            </span>
                        </Link>
                    ) : (
                        <Link
                            to="/login"
                            className="
                                flex
                                items-center
                                gap-2
                                rounded-full
                                px-3.5
                                py-2
                                text-sm
                                font-semibold
                                text-white
                            "
                            style={{
                                backgroundColor:
                                    "var(--theme)",
                            }}
                        >
                            <LogIn
                                size={17}
                            />

                            <span>
                                Login
                            </span>
                        </Link>
                    )}
                </div>
            </header>

            {/* =====================================================
                MOBILE BOTTOM NAVBAR
            ====================================================== */}


            <nav
                className="
        fixed
        bottom-0
        left-0
        right-0
        z-50
        border-t
        border-white/10
        bg-black/95
        px-2
        pb-[env(safe-area-inset-bottom)]
        backdrop-blur-xl
        md:hidden
    "
            >
                <div className="mx-auto grid max-w-md grid-cols-5">

                    {navItems
                        .filter((item) => item.name !== "Suggestions")
                        .map((item) => {
                            const Icon = item.icon;
                            const active = isActive(item.path);

                            return (
                                <Link
                                    key={item.name}
                                    to={item.path}
                                    className="
                            flex
                            min-h-[64px]
                            flex-col
                            items-center
                            justify-center
                        "
                                >
                                    <div
                                        className={`
                                flex
                                h-9
                                min-w-[48px]
                                items-center
                                justify-center
                                rounded-xl
                                transition-all
                                duration-200
                                ${active
                                                ? "text-white shadow-lg"
                                                : "text-zinc-500"
                                            }
                            `}
                                        style={
                                            active
                                                ? { backgroundColor: "var(--theme)" }
                                                : {}
                                        }
                                    >
                                        <Icon
                                            size={20}
                                            strokeWidth={active ? 2.3 : 1.8}
                                        />
                                    </div>

                                    <span
                                        className={`
                                mt-1
                                text-[10px]
                                font-medium
                                ${active
                                                ? "text-white"
                                                : "text-zinc-500"
                                            }
                            `}
                                        style={
                                            active
                                                ? { color: "var(--theme-light)" }
                                                : {}
                                        }
                                    >
                                        {item.name}
                                    </span>
                                </Link>
                            );
                        })}

                    {/* SONG STATUS */}

                    <Link
                        to="/song-status-upload"
                        className="
                flex
                min-h-[64px]
                flex-col
                items-center
                justify-center
            "
                    >
                        <div
                            className="
                    flex
                    h-9
                    min-w-[48px]
                    items-center
                    justify-center
                    rounded-xl
                    text-white
                "
                            style={{
                                backgroundColor:
                                    location.pathname === "/song-status-upload"
                                        ? "var(--theme)"
                                        : "transparent",
                            }}
                        >
                            <Radio size={20} />
                        </div>

                        <span
                            className="mt-1 text-[10px] font-medium"
                            style={{
                                color:
                                    location.pathname === "/song-status-upload"
                                        ? "var(--theme-light)"
                                        : "#71717a",
                            }}
                        >
                            Status
                        </span>
                    </Link>

                </div>
            </nav>
        </>
    );
}

export default Navbar;
