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
} from "lucide-react";

import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
    const location = useLocation();

    const { user, isLoggedIn } = useAuth();

    const isAdmin = isLoggedIn && user?.role === "admin";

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
            path: isLoggedIn ? "/library" : "/login",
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

    return (
        <>
            {/* ================= DESKTOP NAVBAR ================= */}
            <nav className="sticky top-0 z-50 hidden border-b border-white/10 bg-black/85 backdrop-blur-xl md:block">
                <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-6">
                    {/* Logo */}
                    <Link
                        to="/"
                        className="group flex items-center gap-2.5"
                    >
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-black transition-transform duration-200 group-hover:scale-105">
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

                    {/* Navigation */}
                    <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-zinc-950/80 p-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const active = isActive(item.path);

                            return (
                                <Link
                                    key={item.name}
                                    to={item.path}
                                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${active
                                            ? "bg-white text-black shadow-sm"
                                            : "text-zinc-400 hover:bg-white/10 hover:text-white"
                                        }`}
                                >
                                    <Icon size={17} strokeWidth={2} />

                                    <span>{item.name}</span>
                                </Link>
                            );
                        })}
                    </div>

                    {/* Right Side */}
                    <div className="flex items-center gap-2">
                        {/* Admin */}
                        {isAdmin && (
                            <Link
                                to="/admin"
                                title="Admin Panel"
                                className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive("/admin")
                                        ? "bg-white text-black"
                                        : "border border-red-500/20 bg-red-500/5 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                                    }`}
                            >
                                <ShieldCheck size={17} />

                                <span>Admin</span>
                            </Link>
                        )}

                        {/* Profile / Login */}
                        {isLoggedIn ? (
                            <Link
                                to="/profile"
                                className={`flex max-w-40 items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${isActive("/profile")
                                        ? "border-white bg-white text-black"
                                        : "border-white/10 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                                    }`}
                            >
                                <User size={17} />

                                <span className="max-w-24 truncate">
                                    {user?.username || "Profile"}
                                </span>
                            </Link>
                        ) : (
                            <Link
                                to="/login"
                                className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200"
                            >
                                <LogIn size={17} />

                                <span>Login</span>
                            </Link>
                        )}
                    </div>
                </div>
            </nav>

            {/* ================= MOBILE TOP HEADER ================= */}
            <header className="sticky top-0 z-50 flex h-[62px] items-center justify-between border-b border-white/10 bg-black/90 px-4 backdrop-blur-xl md:hidden">
                {/* Logo */}
                <Link
                    to="/"
                    className="flex items-center gap-2.5"
                >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-black">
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

                {/* Right */}
                <div className="flex items-center gap-2">
                    {/* Admin */}
                    {isAdmin && (
                        <Link
                            to="/admin"
                            className={`flex h-10 w-10 items-center justify-center rounded-full transition ${isActive("/admin")
                                    ? "bg-white text-black"
                                    : "border border-red-500/20 bg-red-500/10 text-red-400"
                                }`}
                            title="Admin"
                        >
                            <ShieldCheck size={19} />
                        </Link>
                    )}

                    {/* Suggestions */}
                    <Link
                        to="/suggestions"
                        className={`flex h-10 w-10 items-center justify-center rounded-full transition ${isActive("/suggestions")
                                ? "bg-white text-black"
                                : "border border-white/10 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
                            }`}
                        title="Suggestions"
                    >
                        <MessageSquarePlus size={19} />
                    </Link>

                    {/* Profile / Login */}
                    {isLoggedIn ? (
                        <Link
                            to="/profile"
                            className={`flex max-w-[135px] items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition ${isActive("/profile")
                                    ? "border-white bg-white text-black"
                                    : "border-white/10 bg-zinc-900 text-zinc-300"
                                }`}
                        >
                            <User size={17} />

                            <span className="truncate">
                                {user?.username || "Profile"}
                            </span>
                        </Link>
                    ) : (
                        <Link
                            to="/login"
                            className="flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-black"
                        >
                            <LogIn size={17} />

                            <span>Login</span>
                        </Link>
                    )}
                </div>
            </header>

            {/* ================= MOBILE BOTTOM NAVBAR ================= */}
            <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-black/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
                <div className="mx-auto grid max-w-md grid-cols-4">
                    {navItems
                        .filter(
                            (item) =>
                                item.name !== "Suggestions"
                        )
                        .map((item) => {
                            const Icon = item.icon;
                            const active = isActive(item.path);

                            return (
                                <Link
                                    key={item.name}
                                    to={item.path}
                                    className="flex min-h-[64px] flex-col items-center justify-center"
                                >
                                    <div
                                        className={`flex h-9 min-w-[58px] items-center justify-center rounded-xl transition-all duration-200 ${active
                                                ? "bg-white text-black"
                                                : "text-zinc-500"
                                            }`}
                                    >
                                        <Icon
                                            size={20}
                                            strokeWidth={
                                                active ? 2.3 : 1.8
                                            }
                                        />
                                    </div>

                                    <span
                                        className={`mt-1 text-[10px] font-medium ${active
                                                ? "text-white"
                                                : "text-zinc-500"
                                            }`}
                                    >
                                        {item.name}
                                    </span>
                                </Link>
                            );
                        })}
                </div>
            </nav>
        </>
    );
}

export default Navbar;