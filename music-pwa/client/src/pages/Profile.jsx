import { useEffect, useRef, useState } from "react";

import {
    ArrowLeft,
    Camera,
    Check,
    LogOut,
    Music,
    Pencil,
    User,
    X,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import API_URL from "../api/api";

function Profile() {
    const navigate = useNavigate();

    const {
        user,
        token,
        login,
        logout,
    } = useAuth();

    const fileInputRef = useRef(null);

    const [username, setUsername] = useState("");
    const [profilePicture, setProfilePicture] =
        useState("");

    const [selectedImage, setSelectedImage] =
        useState(null);

    const [preview, setPreview] = useState("");

    const [editing, setEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    // ======================================================
    // LOAD PROFILE
    // ======================================================

    useEffect(() => {
        if (!token) {
            navigate("/login");
            return;
        }

        fetchProfile();
    }, [token]);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_URL}/api/user/profile`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to load profile"
                );
            }

            setUsername(data.username || "");

            setProfilePicture(
                data.profilePicture || ""
            );
        } catch (error) {
            console.error(
                "Profile loading error:",
                error
            );

            setError(
                error.message ||
                "Failed to load profile"
            );
        } finally {
            setLoading(false);
        }
    };

    // ======================================================
    // IMAGE URL
    // ======================================================

    const getImageUrl = (imageUrl) => {
        if (!imageUrl) {
            return "";
        }

        // Cloudinary / any full URL
        if (
            imageUrl.startsWith("http://") ||
            imageUrl.startsWith("https://")
        ) {
            return imageUrl;
        }

        // Backend relative URL
        return `${API_URL}${imageUrl}`;
    };

    // ======================================================
    // IMAGE SELECT
    // ======================================================

    const handleImageChange = (event) => {
        const file =
            event.target.files?.[0];

        if (!file) {
            return;
        }

        if (!file.type.startsWith("image/")) {
            alert(
                "Please select an image file."
            );
            return;
        }

        if (
            file.size >
            5 * 1024 * 1024
        ) {
            alert(
                "Profile picture must be less than 5MB."
            );
            return;
        }

        setSelectedImage(file);

        setPreview(
            URL.createObjectURL(file)
        );

        setEditing(true);
    };

    // ======================================================
    // CANCEL EDITING
    // ======================================================

    const cancelEditing = () => {
        setEditing(false);

        setSelectedImage(null);

        setPreview("");

        setUsername(
            user?.username || ""
        );

        // Reset file input
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    // ======================================================
    // SAVE PROFILE
    // ======================================================

    const saveProfile = async () => {
        if (!username.trim()) {
            alert(
                "Username cannot be empty."
            );
            return;
        }

        try {
            setSaving(true);
            setError("");

            const formData = new FormData();

            formData.append(
                "username",
                username.trim()
            );

            if (selectedImage) {
                formData.append(
                    "profilePicture",
                    selectedImage
                );
            }

            const response = await fetch(
                `${API_URL}/api/user/profile`,
                {
                    method: "PUT",

                    headers: {
                        Authorization: `Bearer ${token}`,
                    },

                    body: formData,
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Failed to update profile"
                );
            }

            const updatedUser =
                data.user || data;

            const storedUser = {
                ...user,

                username:
                    updatedUser.username ||
                    username.trim(),

                profilePicture:
                    updatedUser.profilePicture ||
                    profilePicture,
            };

            // Update AuthContext + localStorage
            login({
                token,
                user: storedUser,
            });

            setUsername(
                storedUser.username
            );

            setProfilePicture(
                storedUser.profilePicture ||
                ""
            );

            setSelectedImage(null);
            setPreview("");
            setEditing(false);

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }

            alert(
                "Profile updated successfully ✅"
            );
        } catch (error) {
            console.error(
                "Profile update error:",
                error
            );

            setError(
                error.message ||
                "Failed to update profile"
            );
        } finally {
            setSaving(false);
        }
    };

    // ======================================================
    // LOGOUT
    // ======================================================

    const handleLogout = () => {
        logout();

        navigate("/login", {
            replace: true,
        });
    };

    // ======================================================
    // LOADING
    // ======================================================

    if (loading) {
        return (
            <div className="min-h-screen bg-black px-4 py-8 text-white">
                <div className="mx-auto max-w-xl">
                    <div className="mx-auto h-28 w-28 animate-pulse rounded-full bg-zinc-900" />

                    <div className="mx-auto mt-5 h-6 w-40 animate-pulse rounded bg-zinc-900" />

                    <div className="mx-auto mt-2 h-4 w-56 animate-pulse rounded bg-zinc-900" />

                    <div className="mt-8 h-48 animate-pulse rounded-2xl bg-zinc-900" />
                </div>
            </div>
        );
    }

    // ======================================================
    // PROFILE UI
    // ======================================================

    return (
        <div className="min-h-screen bg-black px-4 py-5 pb-28 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-xl">

                {/* HEADER */}

                <div className="mb-7 flex items-center gap-3">
                    <button
                        onClick={() =>
                            navigate(-1)
                        }
                        className="
                            flex
                            h-10
                            w-10
                            items-center
                            justify-center
                            rounded-xl
                            bg-zinc-900
                            transition
                            hover:bg-zinc-800
                        "
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <h1 className="text-xl font-bold">
                        Profile
                    </h1>
                </div>

                {/* ERROR */}

                {error && (
                    <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                        {error}
                    </div>
                )}

                {/* PROFILE HEADER */}

                <div className="text-center">

                    {/* AVATAR */}

                    <div className="relative mx-auto h-28 w-28">

                        <div className="h-28 w-28 overflow-hidden rounded-full border border-white/10 bg-zinc-900">

                            {preview ||
                                profilePicture ? (
                                <img
                                    src={
                                        preview ||
                                        getImageUrl(
                                            profilePicture
                                        )
                                    }
                                    alt={
                                        username ||
                                        "Profile"
                                    }
                                    className="h-full w-full object-cover"
                                    onError={(event) => {
                                        event.currentTarget.style.display =
                                            "none";
                                    }}
                                />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                    <User
                                        size={42}
                                        className="text-zinc-600"
                                    />
                                </div>
                            )}

                        </div>

                        {/* CAMERA */}

                        {editing && (
                            <button
                                onClick={() =>
                                    fileInputRef.current?.click()
                                }
                                className="
                                    absolute
                                    bottom-0
                                    right-0
                                    flex
                                    h-9
                                    w-9
                                    items-center
                                    justify-center
                                    rounded-full
                                    bg-white
                                    text-black
                                    shadow-lg
                                "
                            >
                                <Camera size={17} />
                            </button>
                        )}
                    </div>

                    {/* FILE INPUT */}

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={
                            handleImageChange
                        }
                        className="hidden"
                    />

                    {/* USERNAME */}

                    {!editing ? (
                        <h2 className="mt-4 text-2xl font-bold">
                            {username}
                        </h2>
                    ) : (
                        <div className="mx-auto mt-4 max-w-xs">
                            <input
                                type="text"
                                value={username}
                                onChange={(event) =>
                                    setUsername(
                                        event.target.value
                                    )
                                }
                                maxLength={30}
                                className="
                                    w-full
                                    rounded-xl
                                    border
                                    border-white/10
                                    bg-zinc-900
                                    px-4
                                    py-3
                                    text-center
                                    font-semibold
                                    outline-none
                                    focus:border-white/30
                                "
                                placeholder="Username"
                            />
                        </div>
                    )}

                    <p className="mt-1 text-sm text-zinc-500">
                        {user?.email}
                    </p>

                    <span className="mt-3 inline-block rounded-full bg-zinc-900 px-3 py-1 text-xs text-zinc-400">
                        {user?.role || "user"}
                    </span>
                </div>

                {/* EDIT / SAVE */}

                <div className="mt-7 flex gap-2">
                    {!editing ? (
                        <button
                            onClick={() =>
                                setEditing(true)
                            }
                            className="
                                flex
                                flex-1
                                items-center
                                justify-center
                                gap-2
                                rounded-xl
                                bg-white
                                px-4
                                py-3
                                text-sm
                                font-semibold
                                text-black
                                transition
                                hover:bg-zinc-200
                            "
                        >
                            <Pencil size={17} />
                            Edit Profile
                        </button>
                    ) : (
                        <>
                            <button
                                onClick={
                                    cancelEditing
                                }
                                disabled={saving}
                                className="
                                    flex
                                    flex-1
                                    items-center
                                    justify-center
                                    gap-2
                                    rounded-xl
                                    bg-zinc-900
                                    px-4
                                    py-3
                                    text-sm
                                    font-semibold
                                    text-white
                                    transition
                                    hover:bg-zinc-800
                                "
                            >
                                <X size={17} />
                                Cancel
                            </button>

                            <button
                                onClick={saveProfile}
                                disabled={saving}
                                className="
                                    flex
                                    flex-1
                                    items-center
                                    justify-center
                                    gap-2
                                    rounded-xl
                                    bg-white
                                    px-4
                                    py-3
                                    text-sm
                                    font-semibold
                                    text-black
                                    disabled:opacity-50
                                "
                            >
                                {saving ? (
                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
                                ) : (
                                    <Check size={17} />
                                )}

                                {saving
                                    ? "Saving..."
                                    : "Save Changes"}
                            </button>
                        </>
                    )}
                </div>

                {/* ACCOUNT INFO */}

                <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-zinc-950">

                    <div className="border-b border-white/10 p-4">
                        <p className="text-xs text-zinc-500">
                            Username
                        </p>

                        <p className="mt-1 text-sm font-medium">
                            {username}
                        </p>
                    </div>

                    <div className="border-b border-white/10 p-4">
                        <p className="text-xs text-zinc-500">
                            Email
                        </p>

                        <p className="mt-1 break-all text-sm font-medium">
                            {user?.email}
                        </p>
                    </div>

                    <div className="p-4">
                        <p className="text-xs text-zinc-500">
                            Account Type
                        </p>

                        <p className="mt-1 text-sm font-medium capitalize">
                            {user?.role}
                        </p>
                    </div>

                </div>

                {/* MY SONGS */}

                <button
                    onClick={() =>
                        navigate("/my-songs")
                    }
                    className="
                        mt-4
                        flex
                        w-full
                        items-center
                        gap-3
                        rounded-2xl
                        border
                        border-white/10
                        bg-zinc-950
                        p-4
                        text-left
                        transition
                        hover:bg-zinc-900
                    "
                >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-900">
                        <Music size={20} />
                    </div>

                    <div className="flex-1">
                        <p className="font-semibold">
                            My Uploaded Songs
                        </p>

                        <p className="mt-1 text-xs text-zinc-500">
                            Manage your uploaded music
                        </p>
                    </div>
                </button>

                {/* LOGOUT */}

                <button
                    onClick={handleLogout}
                    className="
                        mt-3
                        flex
                        w-full
                        items-center
                        justify-center
                        gap-2
                        rounded-2xl
                        border
                        border-red-500/20
                        bg-red-500/10
                        p-4
                        text-sm
                        font-semibold
                        text-red-400
                        transition
                        hover:bg-red-500/20
                    "
                >
                    <LogOut size={18} />
                    Logout
                </button>

            </div>
        </div>
    );
}

export default Profile;