import { useEffect, useState } from "react";
import { GLOBAL_APP_CSS } from "./styles/globalAppStyles.js";
import { AUTH_CHANGED_EVENT, getAccessToken, getUser, clearAuth } from "./lib/authStorage.js";
import { isAdmin } from "./lib/roles.js";
import { AuthPage } from "./components/auth/AuthPage.jsx";
import { MainApp } from "./pages/MainApp.jsx";
import { AdminPanel } from "./components/admin/AdminPanel.jsx";

function readSessionFromStorage() {
    try {
        const user = getUser();
        const token = getAccessToken();
        if (user && token) {
            return {
                page: isAdmin(user, token) ? "admin" : "main",
                name: user.name,
                uid: user.userId,
                avatar: user.avatar || "👤",
                email: user.email || "",
            };
        }
    } catch {
        /* ignore */
    }
    return { page: "auth", name: "", uid: null, avatar: "👤", email: "" };
}

export default function App() {
    const [session, setSession] = useState(readSessionFromStorage);
    const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");
    const { page, name, uid, avatar, email } = session;

    useEffect(() => {
        const syncSessionFromStorage = () => setSession(readSessionFromStorage());
        window.addEventListener(AUTH_CHANGED_EVENT, syncSessionFromStorage);
        window.addEventListener("storage", syncSessionFromStorage);
        return () => {
            window.removeEventListener(AUTH_CHANGED_EVENT, syncSessionFromStorage);
            window.removeEventListener("storage", syncSessionFromStorage);
        };
    }, []);

    const toggleTheme = () => {
        const newTheme = theme === "dark" ? "light" : "dark";
        setTheme(newTheme);
        localStorage.setItem("theme", newTheme);
    };

    const handleLogin = () => {
        setSession(readSessionFromStorage());
    };

    const handleLogout = () => {
        clearAuth();
        setSession({ page: "auth", name: "", uid: null, avatar: "👤", email: "" });
    };

    const handleProfileUpdate = ({ name: newName, avatar: newAvatar }) => {
        setSession((prev) => ({
            ...prev,
            name: newName ?? prev.name,
            avatar: newAvatar ?? prev.avatar,
        }));
    };

    return (
        <div className={theme === "light" ? "light-theme" : ""}>
            <style>{GLOBAL_APP_CSS}</style>
            {page === "auth" && <AuthPage onLogin={handleLogin} />}
            {page === "main" && (
                <MainApp
                    userName={name}
                    userId={uid}
                    userAvatar={avatar}
                    userEmail={email}
                    onLogout={handleLogout}
                    onProfileUpdate={handleProfileUpdate}
                    theme={theme}
                    toggleTheme={toggleTheme}
                />
            )}
            {page === "admin" && <AdminPanel onLogout={handleLogout} theme={theme} toggleTheme={toggleTheme} />}
        </div>
    );
}
