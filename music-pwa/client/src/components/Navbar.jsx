
import { useEffect, useState } from "react";

import {
    Home,
    Search,
    Library,
    Upload,
    LogIn,
    LogOut,
    User,
    MessageSquarePlus,
    ShieldCheck,
    Music2,
    Palette,
    Check,
    Radio,
    Menu,
    X,
    Clapperboard,
    Video,
} from "lucide-react";

import { Link, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useMusicDice } from "../context/MusicDiceContext";

function Navbar() {
    const location = useLocation();

    const { user, isLoggedIn } = useAuth();
    const { room, leaveRoom } = useMusicDice();

    const isAdmin = isLoggedIn && user?.role === "admin";

    const [showTheme, setShowTheme] = useState(false);
    const [showMobileMenu, setShowMobileMenu] = useState(false);
    const [currentTheme, setCurrentTheme] = useState("#a855f7");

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
        { name: "Home", path: "/", icon: Home },
        { name: "Search", path: "/search", icon: Search },
        {
            name: "Library",
            path: isLoggedIn ? "/library" : "/login",
            icon: Library,
        },
        { name: "Upload", path: "/upload", icon: Upload },
        {
            name: "Suggestions",
            path: "/suggestions",
            icon: MessageSquarePlus,
        },
    ];

    const mobileItems = [
        { name: "Home", path: "/", icon: Home },
        { name: "Search", path: "/search", icon: Search },
        { name: "Reel", path: "/reel", icon: Clapperboard },
        {
            name: "Upload Reel",
            path: "/reel-upload",
            icon: Upload,
        },
    ];
    const isActive = (path) => {
        if (path === "/") {
            return location.pathname === "/";
        }

        return location.pathname.startsWith(path);
    };

    const applyTheme = (theme) => {
        const root = document.documentElement;

        root.style.setProperty("--theme", theme.color);
        root.style.setProperty("--theme-light", theme.light);
        root.style.setProperty("--theme-dark", theme.dark);
        root.style.setProperty("--theme-soft", theme.soft);
        root.style.setProperty("--theme-border", theme.border);
        root.style.setProperty("--theme-glow", theme.glow);

        localStorage.setItem(
            "arish-music-theme",
            JSON.stringify(theme)
        );

        setCurrentTheme(theme.color);
        setShowTheme(false);
    };

    useEffect(() => {
        const savedTheme = localStorage.getItem("arish-music-theme");

        if (!savedTheme) return;

        try {
            const theme = JSON.parse(savedTheme);
            const root = document.documentElement;

            root.style.setProperty("--theme", theme.color);
            root.style.setProperty("--theme-light", theme.light);
            root.style.setProperty("--theme-dark", theme.dark);
            root.style.setProperty("--theme-soft", theme.soft);
            root.style.setProperty("--theme-border", theme.border);
            root.style.setProperty("--theme-glow", theme.glow);

            setCurrentTheme(theme.color);
        } catch (error) {
            console.error("Theme load error:", error);
        }
    }, []);

    // Close mobile menu after navigation
    useEffect(() => {
        setShowMobileMenu(false);
        setShowTheme(false);
    }, [location.pathname]);

    const handleLeaveRoom = async () => {
        if (!room) return;

        await leaveRoom();
        setShowMobileMenu(false);
    };

    const renderThemePicker = () => (
        <div className="relative">
            <button
                onClick={() => setShowTheme((prev) => !prev)}
                title="Change theme"
                className="
                    flex h-10 w-10 items-center justify-center
                    rounded-xl border border-white/10
                    bg-zinc-900 text-zinc-300
                    transition hover:bg-zinc-800 hover:text-white
                "
            >
                <Palette size={18} />
            </button>

            {showTheme && (
                <div className="
                    absolute right-0 top-12 z-[100]
                    w-56 rounded-2xl border border-white/10
                    bg-zinc-950 p-3 shadow-2xl
                ">
                    <p className="text-sm font-semibold text-white">
                        Choose Theme
                    </p>

                    <p className="mb-3 mt-1 text-[11px] text-zinc-500">
                        Choose your music app color
                    </p>

                    <div className="grid grid-cols-4 gap-3">
                        {themes.map((theme) => (
                            <button
                                key={theme.name}
                                onClick={() => applyTheme(theme)}
                                title={theme.name}
                                className="
                                    flex h-10 w-10 items-center
                                    justify-center rounded-full
                                    border border-white/10
                                    transition hover:scale-110
                                "
                                style={{
                                    backgroundColor: theme.color,
                                }}
                            >
                                {currentTheme === theme.color && (
                                    <Check
                                        size={18}
                                        className="text-white"
                                        strokeWidth={3}
                                    />
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );

    const renderDesktopLeaveRoom = () => {
        if (!room) return null;

        return (
            <button
                onClick={handleLeaveRoom}
                className="
                    flex items-center gap-2 rounded-xl
                    border border-red-500/30 bg-red-500/10
                    px-3 py-2.5 text-sm font-semibold
                    text-red-400 transition hover:bg-red-500/20
                "
            >
                <LogOut size={17} />
                Leave Room
            </button>
        );
    };

    const menuLinkClass = (path) => `
        flex items-center gap-3 rounded-xl px-3 py-3
        text-sm font-medium transition
        ${isActive(path)
            ? "text-white"
            : "text-zinc-300 hover:bg-white/10 hover:text-white"
        }
    `;

    return (
        <>
            {/* DESKTOP NAVBAR */}

            <nav className="
                sticky top-0 z-50 hidden
                border-b border-white/10
                bg-black/85 backdrop-blur-xl md:block
            ">
                <div className="
                    mx-auto flex h-[68px] max-w-7xl
                    items-center justify-between px-6
                ">
                    <Link to="/" className="group flex items-center gap-2.5">
                        <div
                            className="
                                flex h-10 w-10 items-center
                                justify-center rounded-xl
                                text-white shadow-lg
                                transition group-hover:scale-105
                            "
                            style={{ backgroundColor: "var(--theme)" }}
                        >
                            <Music2 size={21} />
                        </div>

                        <div className="leading-none">
                            <div className="text-[16px] font-bold text-white">
                                Arish Music
                            </div>

                            <div className="
                                mt-1 text-[9px] font-medium
                                uppercase tracking-[0.22em] text-zinc-500
                            ">
                                Listen & Discover
                            </div>
                        </div>
                    </Link>

                    {/* DESKTOP LINKS */}

                    <div className="
                        flex items-center gap-1 rounded-2xl
                        border border-white/10 bg-zinc-950/80 p-1
                    ">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const active = isActive(item.path);

                            return (
                                <Link
                                    key={item.name}
                                    to={item.path}
                                    className={`
                                        flex items-center gap-2
                                        rounded-xl px-3.5 py-2.5
                                        text-sm font-medium transition-all
                                        ${active
                                            ? "text-white shadow-md"
                                            : "text-zinc-400 hover:bg-white/10 hover:text-white"
                                        }
                                    `}
                                    style={active ? {
                                        backgroundColor: "var(--theme)",
                                    } : {}}
                                >
                                    <Icon size={17} />
                                    {item.name}
                                </Link>
                            );
                        })}
                    </div>

                    {/* DESKTOP RIGHT */}

                    <div className="flex items-center gap-2">
                        {renderDesktopLeaveRoom()}
                        {renderThemePicker()}

                        {isAdmin && (
                            <Link
                                to="/admin"
                                className={`
                                    flex items-center gap-2 rounded-xl
                                    px-3 py-2.5 text-sm font-medium
                                    transition
                                    ${isActive("/admin")
                                        ? "text-white"
                                        : "border border-red-500/20 bg-red-500/5 text-red-400 hover:bg-red-500/10"
                                    }
                                `}
                                style={isActive("/admin") ? {
                                    backgroundColor: "var(--theme)",
                                } : {}}
                            >
                                <ShieldCheck size={17} />
                                Admin
                            </Link>
                        )}

                        {isLoggedIn ? (
                            <Link
                                to="/profile"
                                className={`
                                    flex max-w-40 items-center gap-2
                                    rounded-xl border px-3 py-2.5
                                    text-sm font-medium transition
                                    ${isActive("/profile")
                                        ? "text-white"
                                        : "border-white/10 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
                                    }
                                `}
                                style={isActive("/profile") ? {
                                    borderColor: "var(--theme)",
                                    backgroundColor: "var(--theme)",
                                } : {}}
                            >
                                <User size={17} />
                                <span className="max-w-24 truncate">
                                    {user?.username || "Profile"}
                                </span>
                            </Link>
                        ) : (
                            <Link
                                to="/login"
                                className="
                                    flex items-center gap-2 rounded-xl
                                    px-4 py-2.5 text-sm font-semibold
                                    text-white transition hover:brightness-110
                                "
                                style={{ backgroundColor: "var(--theme)" }}
                            >
                                <LogIn size={17} />
                                Login
                            </Link>
                        )}
                    </div>
                </div>
            </nav>

            {/* MOBILE HEADER */}

            <header className="
                sticky top-0 z-50 flex h-[62px]
                items-center justify-between
                border-b border-white/10
                bg-black/90 px-4 backdrop-blur-xl md:hidden
            ">
                <Link to="/" className="flex items-center gap-2.5">
                    <div
                        className="
                            flex h-9 w-9 items-center
                            justify-center rounded-xl text-white shadow-lg
                        "
                        style={{ backgroundColor: "var(--theme)" }}
                    >
                        <Music2 size={19} />
                    </div>

                    <div>
                        <div className="text-[15px] font-bold text-white">
                            Arish Music
                        </div>

                        <div className="
                            mt-0.5 text-[8px] uppercase
                            tracking-[0.18em] text-zinc-500
                        ">
                            Music for you
                        </div>
                    </div>
                </Link>

                <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                    Listen & Discover
                </div>
            </header>

            {/* MOBILE HAMBURGER MENU PANEL */}

            {showMobileMenu && (
                <>
                    <div
                        className="
                            fixed inset-0 z-[65]
                            bg-black/50 backdrop-blur-[2px]
                            md:hidden
                        "
                        onClick={() => setShowMobileMenu(false)}
                    />

                    <div className="
                        fixed bottom-[92px] right-4 z-[70]
                        max-h-[75vh] w-[min(310px,calc(100%-32px))]
                        overflow-y-auto rounded-3xl
                        border border-white/10
                        bg-[#151515]/95 p-4
                        shadow-[0_12px_45px_rgba(0,0,0,0.7)]
                        backdrop-blur-2xl
                        md:hidden
                    ">
                        {/* MENU HEADER */}

                        <div className="
                            mb-3 flex items-center
                            justify-between border-b border-white/10 pb-3
                        ">
                            <div>
                                <p className="font-bold text-white">
                                    More Options
                                </p>
                                <p className="mt-1 text-[10px] text-zinc-500">
                                    Manage your MusicHub
                                </p>
                            </div>

                            <button
                                onClick={() => setShowMobileMenu(false)}
                                className="
                                    flex h-8 w-8 items-center
                                    justify-center rounded-full
                                    bg-white/10 text-zinc-300
                                "
                            >
                                <X size={17} />
                            </button>
                        </div>

                        {/* UPLOAD */}

                        <Link
                            to="/upload"
                            className={menuLinkClass("/upload")}
                        >
                            <Upload size={19} />
                            Upload Music
                            {isActive("/upload") && (
                                <Check size={16} className="ml-auto" />
                            )}
                        </Link>

                        {/* LIBRARY */}

                        <Link
                            to={isLoggedIn ? "/library" : "/login"}
                            className={menuLinkClass("/library")}
                        >
                            <Library size={19} />
                            Library
                        </Link>

                        {/* SONG STATUS */}

                        <Link
                            to="/song-status-upload"
                            className={menuLinkClass("/song-status-upload")}
                        >
                            <Radio size={19} />
                            Song Status
                            {isActive("/song-status-upload") && (
                                <Check size={16} className="ml-auto" />
                            )}
                        </Link>

                        {/* SUGGESTIONS */}

                        <Link
                            to="/suggestions"
                            className={menuLinkClass("/suggestions")}
                        >
                            <MessageSquarePlus size={19} />
                            Suggestions
                        </Link>

                        {/* ADMIN */}

                        {isAdmin && (
                            <Link
                                to="/admin"
                                className={menuLinkClass("/admin")}
                            >
                                <ShieldCheck size={19} />
                                Admin Panel
                            </Link>
                        )}

                        {/* PROFILE / LOGIN */}

                        {isLoggedIn ? (
                            <Link
                                to="/profile"
                                className={menuLinkClass("/profile")}
                            >
                                <User size={19} />
                                {user?.username || "Profile"}
                            </Link>
                        ) : (
                            <Link
                                to="/login"
                                className={menuLinkClass("/login")}
                            >
                                <LogIn size={19} />
                                Login
                            </Link>
                        )}

                        {/* LEAVE ROOM */}

                        {room && (
                            <button
                                onClick={handleLeaveRoom}
                                className="
                                    flex w-full items-center gap-3
                                    rounded-xl px-3 py-3 text-sm
                                    font-semibold text-red-400
                                    transition hover:bg-red-500/10
                                "
                            >
                                <LogOut size={19} />
                                Leave Music Dice Room
                            </button>
                        )}

                        {/* THEME SELECTOR */}

                        <div className="
                            mt-3 border-t border-white/10 pt-3
                        ">
                            <div className="
                                mb-3 flex items-center gap-2
                                text-sm font-semibold text-white
                            ">
                                <Palette size={18} />
                                Change Theme
                            </div>

                            <div className="grid grid-cols-8 gap-2">
                                {themes.map((theme) => (
                                    <button
                                        key={theme.name}
                                        onClick={() => applyTheme(theme)}
                                        title={theme.name}
                                        className="
                                            flex aspect-square
                                            items-center justify-center
                                            rounded-full border border-white/10
                                            transition hover:scale-110
                                        "
                                        style={{
                                            backgroundColor: theme.color,
                                        }}
                                    >
                                        {currentTheme === theme.color && (
                                            <Check
                                                size={15}
                                                className="text-white"
                                                strokeWidth={3}
                                            />
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* MOBILE FLOATING BOTTOM NAVBAR */}

            <nav className="
                fixed bottom-3 left-1/2 z-[80]
                w-[calc(100%-28px)] max-w-[390px]
                -translate-x-1/2
                rounded-full border border-white/10
                bg-[#111111]/95 p-2
                shadow-[0_8px_35px_rgba(0,0,0,0.65)]
                backdrop-blur-2xl md:hidden
            ">
                <div className="grid grid-cols-5 items-center gap-1">

                    {mobileItems.map((item) => {
                        const Icon = item.icon;
                        const active = isActive(item.path);

                        return (
                            <Link
                                key={item.name}
                                to={item.path}
                                title={item.name}
                                className="
                                    relative flex min-w-0
                                    flex-col items-center
                                    justify-center gap-1
                                    rounded-full py-2
                                    transition-all duration-300
                                    active:scale-90
                                "
                            >
                                <div
                                    className="
                                        flex h-10 w-12
                                        items-center justify-center
                                        rounded-full transition-all
                                        duration-300
                                    "
                                    style={active ? {
                                        backgroundColor: "var(--theme)",
                                        boxShadow: "0 0 18px var(--theme-glow)",
                                    } : {}}
                                >
                                    <Icon
                                        size={21}
                                        strokeWidth={active ? 2.5 : 1.8}
                                        className={
                                            active
                                                ? "text-white"
                                                : "text-zinc-400"
                                        }
                                    />
                                </div>

                                <span className={`
                                    text-[9px] font-semibold
                                    ${active
                                        ? "text-white"
                                        : "text-zinc-500"
                                    }
                                `}>
                                    {item.name}
                                </span>

                                {active && (
                                    <span
                                        className="
                                            absolute bottom-0
                                            h-[3px] w-3 rounded-full
                                        "
                                        style={{
                                            backgroundColor: "var(--theme-light)",
                                        }}
                                    />
                                )}
                            </Link>
                        );
                    })}

                    {/* MORE / HAMBURGER */}

                    <button
                        onClick={() => {
                            setShowMobileMenu((prev) => !prev);
                            setShowTheme(false);
                        }}
                        title="More Options"
                        className="
                            relative flex min-w-0 flex-col
                            items-center justify-center gap-1
                            rounded-full py-2
                            transition-all duration-300
                            active:scale-90
                        "
                    >
                        <div
                            className="
                                flex h-10 w-12 items-center
                                justify-center rounded-full
                                transition-all duration-300
                            "
                            style={showMobileMenu ? {
                                backgroundColor: "var(--theme)",
                                boxShadow: "0 0 18px var(--theme-glow)",
                            } : {}}
                        >
                            {showMobileMenu ? (
                                <X
                                    size={22}
                                    className="text-white"
                                />
                            ) : (
                                <Menu
                                    size={22}
                                    className="text-zinc-400"
                                />
                            )}
                        </div>

                        <span className={`
                            text-[9px] font-semibold
                            ${showMobileMenu
                                ? "text-white"
                                : "text-zinc-500"
                            }
                        `}>
                            More
                        </span>
                    </button>
                </div>
            </nav>
        </>
    );
}

export default Navbar;
