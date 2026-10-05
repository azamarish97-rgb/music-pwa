import { useEffect, useState } from "react";

import {
    ArrowLeft,
    Search,
    Trash2,
    ShieldCheck,
    User,
    Ban,
    CheckCircle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import API_URL from "../api/api";


function AdminUsers() {
    const navigate = useNavigate();

    const {
        user,
        token,
    } = useAuth();


    const [users, setUsers] =
        useState([]);

    const [search, setSearch] =
        useState("");

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [actionUser, setActionUser] =
        useState(null);


    // ======================================================
    // ADMIN CHECK + LOAD USERS
    // ======================================================

    useEffect(() => {
        if (user?.role !== "admin") {
            navigate("/", {
                replace: true,
            });

            return;
        }

        fetchUsers();
    }, [user]);


    // ======================================================
    // FETCH USERS
    // ======================================================

    const fetchUsers = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_URL}/api/admin/users`,
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`,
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


    // ======================================================
    // IMAGE URL
    // ======================================================

    const getImageUrl = (
        imageUrl
    ) => {
        if (!imageUrl) {
            return "";
        }

        if (
            imageUrl.startsWith(
                "http://"
            ) ||
            imageUrl.startsWith(
                "https://"
            )
        ) {
            return imageUrl;
        }

        return `${API_URL}${imageUrl}`;
    };


    // ======================================================
    // DEACTIVATE USER
    // ======================================================

    const deactivateUser = async (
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
                "Admin account cannot be deactivated."
            );

            return;
        }


        const confirmed =
            window.confirm(
                `Deactivate "${selectedUser.username}"?\n\nThis user will no longer be able to use the account until you activate it again.`
            );

        if (!confirmed) {
            return;
        }


        try {
            setActionUser(userId);

            const response =
                await fetch(
                    `${API_URL}/api/admin/users/${userId}/deactivate`,
                    {
                        method: "PUT",

                        headers: {
                            Authorization:
                                `Bearer ${token}`,
                        },
                    }
                );


            const data =
                await response.json();


            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to deactivate user"
                );
            }


            setUsers(
                (currentUsers) =>
                    currentUsers.map(
                        (item) =>
                            item._id ===
                                userId
                                ? {
                                    ...item,
                                    isActive:
                                        false,
                                }
                                : item
                    )
            );


        } catch (error) {
            console.error(
                "Deactivate user error:",
                error
            );

            alert(
                error.message ||
                "Failed to deactivate user"
            );

        } finally {
            setActionUser(null);
        }
    };


    // ======================================================
    // ACTIVATE USER
    // ======================================================

    const activateUser = async (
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


        const confirmed =
            window.confirm(
                `Activate "${selectedUser.username}"?`
            );

        if (!confirmed) {
            return;
        }


        try {
            setActionUser(userId);

            const response =
                await fetch(
                    `${API_URL}/api/admin/users/${userId}/activate`,
                    {
                        method: "PUT",

                        headers: {
                            Authorization:
                                `Bearer ${token}`,
                        },
                    }
                );


            const data =
                await response.json();


            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to activate user"
                );
            }


            setUsers(
                (currentUsers) =>
                    currentUsers.map(
                        (item) =>
                            item._id ===
                                userId
                                ? {
                                    ...item,
                                    isActive:
                                        true,
                                }
                                : item
                    )
            );


        } catch (error) {
            console.error(
                "Activate user error:",
                error
            );

            alert(
                error.message ||
                "Failed to activate user"
            );

        } finally {
            setActionUser(null);
        }
    };


    // ======================================================
    // DELETE USER
    // ======================================================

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
                `Delete user "${selectedUser.username}"?\n\nThis action cannot be undone.`
            );

        if (!confirmed) {
            return;
        }


        try {
            setActionUser(userId);

            const response =
                await fetch(
                    `${API_URL}/api/admin/users/${userId}`,
                    {
                        method: "DELETE",

                        headers: {
                            Authorization:
                                `Bearer ${token}`,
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


            setUsers(
                (currentUsers) =>
                    currentUsers.filter(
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
            setActionUser(null);
        }
    };


    // ======================================================
    // SEARCH
    // ======================================================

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


    // ======================================================
    // NOT ADMIN
    // ======================================================

    if (user?.role !== "admin") {
        return null;
    }


    // ======================================================
    // UI
    // ======================================================

    return (
        <div className="min-h-screen bg-black px-4 py-5 pb-28 text-white sm:px-6 lg:px-8">

            <div className="mx-auto max-w-6xl">


                {/* ==================================================
                    HEADER
                ================================================== */}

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


                {/* ==================================================
                    SEARCH
                ================================================== */}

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
                                    event.target.value
                                )
                            }
                            placeholder="Search username or email..."
                            className="w-full rounded-2xl border border-white/10 bg-zinc-900 py-3.5 pl-11 pr-4 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-white/20"
                        />

                    </div>

                </div>


                {/* ==================================================
                    LOADING
                ================================================== */}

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
                                    className="h-28 animate-pulse rounded-2xl bg-zinc-900"
                                />
                            )
                        )}

                    </div>
                )}


                {/* ==================================================
                    ERROR
                ================================================== */}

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


                {/* ==================================================
                    USER LIST
                ================================================== */}

                {!loading &&
                    !error && (

                        <>

                            {filteredUsers.length ===
                                0 ? (

                                <div className="rounded-2xl border border-white/10 bg-zinc-950 p-10 text-center">

                                    <User
                                        size={35}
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
                                        ) => {

                                            const isAdmin =
                                                item.role ===
                                                "admin";

                                            // Old users without
                                            // isActive are treated
                                            // as active.
                                            const isActive =
                                                item.isActive !==
                                                false;

                                            const isLoading =
                                                actionUser ===
                                                item._id;


                                            return (

                                                <div
                                                    key={
                                                        item._id
                                                    }
                                                    className={`rounded-2xl border p-4 transition ${isActive
                                                            ? "border-white/10 bg-zinc-950"
                                                            : "border-red-500/20 bg-red-950/10"
                                                        }`}
                                                >

                                                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center">


                                                        {/* =========================================
                                                            USER
                                                        ========================================= */}

                                                        <div className="flex min-w-0 flex-1 items-center gap-3">


                                                            {/* AVATAR */}

                                                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-zinc-900">

                                                                {item.profilePicture ? (

                                                                    <img
                                                                        src={getImageUrl(
                                                                            item.profilePicture
                                                                        )}
                                                                        alt={
                                                                            item.username
                                                                        }
                                                                        className={`h-full w-full object-cover ${!isActive
                                                                                ? "opacity-50 grayscale"
                                                                                : ""
                                                                            }`}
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


                                                            {/* INFO */}

                                                            <div className="min-w-0 flex-1">

                                                                <div className="flex items-center gap-2">

                                                                    <h2 className="truncate font-semibold">

                                                                        {
                                                                            item.username
                                                                        }

                                                                    </h2>


                                                                    {isAdmin && (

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

                                                        </div>


                                                        {/* =========================================
                                                            RIGHT SIDE
                                                        ========================================= */}

                                                        <div className="flex flex-wrap items-center gap-2 lg:justify-end">


                                                            {/* ROLE */}

                                                            <span
                                                                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase ${isAdmin
                                                                        ? "bg-yellow-400/10 text-yellow-400"
                                                                        : "bg-zinc-900 text-zinc-400"
                                                                    }`}
                                                            >
                                                                {
                                                                    item.role
                                                                }
                                                            </span>


                                                            {/* STATUS */}

                                                            <span
                                                                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${isActive
                                                                        ? "bg-green-500/10 text-green-400"
                                                                        : "bg-red-500/10 text-red-400"
                                                                    }`}
                                                            >

                                                                {isActive ? (

                                                                    <CheckCircle
                                                                        size={
                                                                            12
                                                                        }
                                                                    />

                                                                ) : (

                                                                    <Ban
                                                                        size={
                                                                            12
                                                                        }
                                                                    />

                                                                )}

                                                                {isActive
                                                                    ? "Active"
                                                                    : "Deactivated"}

                                                            </span>


                                                            {/* =====================================
                                                                NORMAL USER ACTIONS
                                                            ===================================== */}

                                                            {!isAdmin && (

                                                                <>

                                                                    {/* DEACTIVATE */}

                                                                    {isActive ? (

                                                                        <button
                                                                            onClick={() =>
                                                                                deactivateUser(
                                                                                    item._id
                                                                                )
                                                                            }
                                                                            disabled={
                                                                                isLoading
                                                                            }
                                                                            className="flex h-9 items-center gap-2 rounded-xl bg-orange-500/10 px-3 text-xs font-semibold text-orange-400 transition hover:bg-orange-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                                                        >

                                                                            {isLoading ? (

                                                                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-orange-400 border-t-transparent" />

                                                                            ) : (

                                                                                <Ban
                                                                                    size={
                                                                                        16
                                                                                    }
                                                                                />

                                                                            )}

                                                                            <span>
                                                                                Deactivate
                                                                            </span>

                                                                        </button>

                                                                    ) : (

                                                                        /* ACTIVATE */

                                                                        <button
                                                                            onClick={() =>
                                                                                activateUser(
                                                                                    item._id
                                                                                )
                                                                            }
                                                                            disabled={
                                                                                isLoading
                                                                            }
                                                                            className="flex h-9 items-center gap-2 rounded-xl bg-green-500/10 px-3 text-xs font-semibold text-green-400 transition hover:bg-green-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                                                        >

                                                                            {isLoading ? (

                                                                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-green-400 border-t-transparent" />

                                                                            ) : (

                                                                                <CheckCircle
                                                                                    size={
                                                                                        16
                                                                                    }
                                                                                />

                                                                            )}

                                                                            <span>
                                                                                Activate
                                                                            </span>

                                                                        </button>

                                                                    )}


                                                                    {/* DELETE */}

                                                                    <button
                                                                        onClick={() =>
                                                                            deleteUser(
                                                                                item._id
                                                                            )
                                                                        }
                                                                        disabled={
                                                                            isLoading
                                                                        }
                                                                        title="Delete user"
                                                                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/10 text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                                                    >

                                                                        {isLoading ? (

                                                                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-400 border-t-transparent" />

                                                                        ) : (

                                                                            <Trash2
                                                                                size={
                                                                                    17
                                                                                }
                                                                            />

                                                                        )}

                                                                    </button>

                                                                </>

                                                            )}

                                                        </div>

                                                    </div>

                                                </div>

                                            );
                                        }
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