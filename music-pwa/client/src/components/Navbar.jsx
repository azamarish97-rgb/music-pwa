import {
    Home,
    Search,
    Library,
    Upload,
    LogIn,
    User,
    MessageSquarePlus,
    ShieldCheck,
} from "lucide-react";

import {
    Link,
    useLocation,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

function Navbar() {
    const location = useLocation();

    const {
        user,
        isLoggedIn,
    } = useAuth();

    const isAdmin =
        isLoggedIn &&
        user?.role === "admin";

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

    return (
        <>
            {/* Desktop Navbar */}
            <nav className="sticky top-0 z-40 hidden border-b border-white/10 bg-black/90 backdrop-blur md:block">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">

                    {/* Logo */}
                    <Link
                        to="/"
                        className="text-xl font-bold"
                    >
                        🎵 Arish Music
                    </Link>

                    {/* Navigation */}
                    <div className="flex items-center gap-1">

                        {navItems.map((item) => {
                            const Icon = item.icon;

                            return (
                                <Link
                                    key={item.name}
                                    to={item.path}
                                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition ${isActive(item.path)
                                            ? "bg-white text-black"
                                            : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                                        }`}
                                >
                                    <Icon size={17} />

                                    <span>
                                        {item.name}
                                    </span>
                                </Link>
                            );
                        })}

                        {/* Admin */}
                        {isAdmin && (
                            <Link
                                to="/admin"
                                className={`ml-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${isActive("/admin")
                                        ? "bg-white text-black"
                                        : "text-red-400 hover:bg-red-500/10 hover:text-red-300"
                                    }`}
                            >
                                <ShieldCheck size={17} />

                                <span>
                                    Admin
                                </span>
                            </Link>
                        )}

                        {/* Profile / Login */}
                        {isLoggedIn ? (
                            <Link
                                to="/profile"
                                className={`ml-2 flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition ${isActive("/profile")
                                        ? "bg-white text-black"
                                        : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                                    }`}
                            >
                                <User size={17} />

                                <span className="max-w-28 truncate">
                                    {user?.username}
                                </span>
                            </Link>
                        ) : (
                            <Link
                                to="/login"
                                className="ml-2 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-medium text-black transition hover:bg-zinc-200"
                            >
                                <LogIn size={17} />

                                Login
                            </Link>
                        )}
                    </div>
                </div>
            </nav>

            {/* Mobile Top Header */}
            {/* Mobile Top Header */}
            <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-black/90 px-4 py-3 backdrop-blur md:hidden">
                <Link
                    to="/"
                    className="text-lg font-bold"
                >
                    🎵 Arish Music
                </Link>

                <div className="flex items-center gap-2">
                    {/* Profile / Login */}
                    {isLoggedIn ? (
                        <Link
                            to="/profile"
                            className={`flex max-w-32 items-center gap-2 rounded-full px-3 py-2 text-sm transition ${isActive("/profile")
                                    ? "bg-white text-black"
                                    : "bg-zinc-900 text-zinc-300"
                                }`}
                        >
                            <User size={18} />
                            <span className="truncate">
                                {user?.username}
                            </span>
                        </Link>
                    ) : (
                        <Link
                            to="/login"
                            className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm font-medium text-black"
                        >
                            <LogIn size={18} />
                            Login
                        </Link>
                    )}

                    {/* Mobile Admin */}
                    {isAdmin && (
                        <Link
                            to="/admin"
                            className={`flex h-10 w-10 items-center justify-center rounded-full transition ${isActive("/admin")
                                    ? "bg-white text-black"
                                    : "bg-red-500/10 text-red-400"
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
                                : "bg-zinc-900 text-zinc-300"
                            }`}
                        title="Suggestions"
                    >
                        <MessageSquarePlus size={19} />
                    </Link>
                </div>
            </header>

            {/* Mobile Bottom Navbar */}
            <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-black/95 backdrop-blur md:hidden">
                <div className="grid grid-cols-4">

                    {navItems
                        .filter(
                            (item) =>
                                item.name !==
                                "Suggestions"
                        )
                        .map((item) => {
                            const Icon =
                                item.icon;

                            return (
                                <Link
                                    key={item.name}
                                    to={item.path}
                                    className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs transition ${isActive(item.path)
                                            ? "text-white"
                                            : "text-zinc-500"
                                        }`}
                                >
                                    <Icon size={20} />

                                    <span>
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