const ACCESS_TOKEN_KEY = "uni_access_token";
const REFRESH_TOKEN_KEY = "uni_refresh_token";
const LEGACY_TOKEN_KEY = "uni_token";
const USER_KEY = "uni_user";
export const AUTH_CHANGED_EVENT = "uni:auth-changed";

const notifyAuthChanged = () => {
    if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
    }
};

const safeJsonParse = (value) => {
    try {
        return JSON.parse(value);
    } catch {
        return null;
    }
};

export const getAccessToken = () =>
    localStorage.getItem(ACCESS_TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY);

export const setAccessToken = (token) => {
    if (token) {
        localStorage.setItem(ACCESS_TOKEN_KEY, token);
        // Keep legacy key temporarily for old code paths.
        localStorage.setItem(LEGACY_TOKEN_KEY, token);
        notifyAuthChanged();
        return;
    }
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    notifyAuthChanged();
};

export const getRefreshToken = () => localStorage.getItem(REFRESH_TOKEN_KEY);

export const setRefreshToken = (token) => {
    if (token) {
        localStorage.setItem(REFRESH_TOKEN_KEY, token);
        notifyAuthChanged();
        return;
    }
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    notifyAuthChanged();
};

export const getUser = () => safeJsonParse(localStorage.getItem(USER_KEY));

export const setUser = (user) => {
    if (!user) {
        localStorage.removeItem(USER_KEY);
        notifyAuthChanged();
        return;
    }
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    notifyAuthChanged();
};

export const clearAuth = () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    notifyAuthChanged();
};

/** Backward compatibility helpers */
export const getToken = getAccessToken;
export const setToken = setAccessToken;

export const authHdr = () => {
    const token = getAccessToken();
    return {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
};
