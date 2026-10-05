import {
    createContext,
    useContext,
    useState,
} from "react";

import { useNavigate } from "react-router-dom";

const AuthContext =
    createContext(null);


export function AuthProvider({
    children,
}) {
    const navigate = useNavigate();


    // ===============================
    // USER
    // ===============================

    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(
                localStorage.getItem("user")
            );
        } catch {
            return null;
        }
    });


    // ===============================
    // TOKEN
    // ===============================

    const [token, setToken] = useState(
        () =>
            localStorage.getItem(
                "token"
            )
    );


    // ===============================
    // LOGIN
    // ===============================

    const login = (data) => {
        localStorage.setItem(
            "token",
            data.token
        );

        localStorage.setItem(
            "user",
            JSON.stringify(data.user)
        );

        setToken(data.token);
        setUser(data.user);
    };


    // ===============================
    // LOGOUT
    // ===============================

    const logout = (
        message = null
    ) => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setToken(null);
        setUser(null);

        if (message) {
            sessionStorage.setItem(
                "logoutMessage",
                message
            );
        }

        navigate("/login", {
            replace: true,
        });
    };


    // ===============================
    // HANDLE DEACTIVATED ACCOUNT
    // ===============================

    const handleAccountDeactivated = () => {
        logout(
            "Your account has been deactivated by the administrator."
        );
    };


    // ===============================
    // AUTHENTICATED FETCH
    // ===============================

    const authFetch = async (
        url,
        options = {}
    ) => {
        const currentToken =
            localStorage.getItem("token");

        const headers = {
            ...(options.headers || {}),
        };


        // Don't overwrite existing
        // Content-Type for FormData

        if (
            !(options.body instanceof FormData)
        ) {
            headers[
                "Content-Type"
            ] = "application/json";
        }


        if (currentToken) {
            headers[
                "Authorization"
            ] = `Bearer ${currentToken}`;
        }


        const response =
            await fetch(url, {
                ...options,
                headers,
            });


        // ===============================
        // ACCOUNT DEACTIVATED
        // ===============================

        if (response.status === 403) {
            try {
                const data =
                    await response.clone().json();

                if (
                    data.accountDeactivated ===
                    true
                ) {
                    handleAccountDeactivated();
                }
            } catch {
                // Ignore JSON parsing error
            }
        }


        return response;
    };


    // ===============================
    // LOGIN STATUS
    // ===============================

    const isLoggedIn = !!token;


    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                isLoggedIn,

                login,
                logout,

                authFetch,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}


// ===============================
// USE AUTH
// ===============================

export function useAuth() {
    const context =
        useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider"
        );
    }

    return context;
}