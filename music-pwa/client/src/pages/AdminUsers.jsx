import { useEffect, useState } from "react";
import {
    ArrowLeft,
    Search,
    Trash2,
    ShieldCheck,
    User,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function AdminUsers() {
    const navigate = useNavigate();

    const { user, token } = useAuth();

    const [users, setUsers] = useState([]);
    const [search, setSearch] = useState("");

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [deletingUser, setDeletingUser] =
        useState(null);

    useEffect(() => {
        if (user?.role !== "admin") {
            navigate("/", {
                replace: true,
            });

            return;
        }

        fetchUsers();
    }, [user]);

    const fetchUsers = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                "https://music-pwa-production.up.railway.app/api/admin/users",
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to load users"
                );
            }

            setUsers(data);
        } catch (error) {
            console.error(
                "Admin users error:",
                error
            );

            setError(
                error.message ||
                "Failed to load users"
            );
        } finally {
            setLoading(false);
        }
    };

    const deleteUser = async (
        userId
    ) => {
        const selectedUser =
            users.find(
                (item) =>
                    item._id === userId
            );

        if (!selectedUser) {
            return;
        }

        if (
            selectedUser.role ===
            "admin"
        ) {
            alert(
                "Admin account cannot be deleted."
            );

            return;
        }

        const confirmed =
            window.confirm(
                `Delete user "${selectedUser.username}"?`
            );

        if (!confirmed) {
            return;
        }

        try {
            setDeletingUser(userId);

            const response = await fetch(
                `https://music-pwa-production.up.railway.app/api/admin/users/${userId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to delete user"
                );
            }

            setUsers((current) =>
                current.filter(
                    (item) =>
                        item._id !==
                        userId
                )
            );
        } catch (error) {
            console.error(
                "Delete user error:",
                error
            );

            alert(
                error.message ||
                "Failed to delete user"
            );
        } finally {
            setDeletingUser(null);
        }
    };

    const filteredUsers =
        users.filter((item) => {
            const value =
                search
                    .trim()
                    .toLowerCase();

            if (!value) {
                return true;
            }

            return (
                item.username
                    ?.toLowerCase()
                    .includes(value) ||
                item.email
                    ?.toLowerCase()
                    .includes(value)
            );
        });

    if (user?.role !== "admin") {
        return null;
    }

    return (
        <div className="min-h-screen bg-black px-4 py-5 pb-28 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">

                {/* Header */}
                <div className="mb-6 flex items-center gap-3">
                    <button
                        onClick={() =>
                            navigate(
                                "/admin"
                            )
                        }
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 transition hover:bg-zinc-800"
                    >
                        <ArrowLeft
                            size={20}
                        />
                    </button>

                    <div>
                        <h1 className="text-2xl font-bold sm:text-3xl">
                            Manage Users
                        </h1>

                        <p className="mt-1 text-sm text-zinc-500">
                            {users.length}{" "}
                            total users
                        </p>
                    </div>
                </div>


                {/* Search */}
                <div className="mb-6">
                    <div className="relative">
                        <Search
                            size={19}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(event) =>
                                setSearch(
                                    event
                                        .target
                                        .value
                                )
                            }
                            placeholder="Search username or email..."
                            className="w-full rounded-2xl border border-white/10 bg-zinc-900 py-3.5 pl-11 pr-4 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-white/20"
                        />
                    </div>
                </div>


                {/* Loading */}
                {loading && (
                    <div className="space-y-3">
                        {Array.from({
                            length: 5,
                        }).map(
                            (_, index) => (
                                <div
                                    key={
                                        index
                                    }
                                    className="h-24 animate-pulse rounded-2xl bg-zinc-900"
                                />
                            )
                        )}
                    </div>
                )}


                {/* Error */}
                {!loading &&
                    error && (
                        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-5 text-center">
                            <p className="text-sm text-red-400">
                                {error}
                            </p>

                            <button
                                onClick={
                                    fetchUsers
                                }
                                className="mt-4 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black"
                            >
                                Try Again
                            </button>
                        </div>
                    )}


                {/* Users */}
                {!loading &&
                    !error && (
                        <>
                            {filteredUsers.length ===
                                0 ? (
                                <div className="rounded-2xl border border-white/10 bg-zinc-950 p-10 text-center">
                                    <User
                                        size={
                                            35
                                        }
                                        className="mx-auto text-zinc-600"
                                    />

                                    <h2 className="mt-4 font-semibold">
                                        No users found
                                    </h2>

                                    <p className="mt-1 text-sm text-zinc-500">
                                        Try another
                                        search.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {filteredUsers.map(
                                        (
                                            item
                                        ) => (
                                            <div
                                                key={
                                                    item._id
                                                }
                                                className="rounded-2xl border border-white/10 bg-zinc-950 p-4"
                                            >
                                                <div className="flex items-center gap-3">

                                                    {/* Avatar */}
                                                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-zinc-900">
                                                        {item.profilePicture ? (
                                                            <img
                                                                src={
                                                                    item.profilePicture.startsWith(
                                                                        "http"
                                                                    )
                                                                        ? item.profilePicture
                                                                        : `https://music-pwa-production.up.railway.app${item.profilePicture}`
                                                                }
                                                                alt={
                                                                    item.username
                                                                }
                                                                className="h-full w-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center text-zinc-500">
                                                                <User
                                                                    size={
                                                                        20
                                                                    }
                                                                />
                                                            </div>
                                                        )}
                                                    </div>


                                                    {/* User Info */}
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center gap-2">
                                                            <h2 className="truncate font-semibold">
                                                                {
                                                                    item.username
                                                                }
                                                            </h2>

                                                            {item.role ===
                                                                "admin" && (
                                                                    <ShieldCheck
                                                                        size={
                                                                            16
                                                                        }
                                                                        className="shrink-0 text-yellow-400"
                                                                    />
                                                                )}
                                                        </div>

                                                        <p className="mt-1 truncate text-sm text-zinc-500">
                                                            {
                                                                item.email
                                                            }
                                                        </p>

                                                        <p className="mt-1 text-xs text-zinc-600">
                                                            Joined{" "}
                                                            {item.createdAt
                                                                ? new Date(
                                                                    item.createdAt
                                                                ).toLocaleDateString()
                                                                : "Unknown"}
                                                        </p>
                                                    </div>


                                                    {/* Role / Delete */}
                                                    <div className="flex shrink-0 flex-col items-end gap-2">
                                                        <span
                                                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase ${item.role ===
                                                                    "admin"
                                                                    ? "bg-yellow-400/10 text-yellow-400"
                                                                    : "bg-zinc-900 text-zinc-400"
                                                                }`}
                                                        >
                                                            {
                                                                item.role
                                                            }
                                                        </span>

                                                        {item.role !==
                                                            "admin" && (
                                                                <button
                                                                    onClick={() =>
                                                                        deleteUser(
                                                                            item._id
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        deletingUser ===
                                                                        item._id
                                                                    }
                                                                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/10 text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                                                >
                                                                    {deletingUser ===
                                                                        item._id ? (
                                                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-400 border-t-transparent" />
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

                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>
                            )}
                        </>
                    )}
            </div>
        </div>
    );
}

export default AdminUsers;

