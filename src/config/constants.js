/** Backend API runtime config (Vite env) */
const FALLBACK_API_BASE_URL = "http://localhost:8080/api";
const FALLBACK_BACKEND_BASE_URL = "http://localhost:8080";
const FALLBACK_WS_URL = "ws://localhost:8080/ws";

const env = import.meta.env || {};

const trimTrailingSlash = (value) => value.replace(/\/+$/, "");

const parseBool = (value, fallback = false) => {
    if (typeof value === "boolean") return value;
    if (typeof value !== "string") return fallback;
    return value.trim().toLowerCase() === "true";
};

export const API_BASE_URL = trimTrailingSlash(env.VITE_API_BASE_URL?.trim() || FALLBACK_API_BASE_URL);
const derivedBackendBase = API_BASE_URL.replace(/\/api\/?$/i, "") || FALLBACK_BACKEND_BASE_URL;
export const BACKEND_BASE_URL = trimTrailingSlash(env.VITE_BACKEND_BASE_URL?.trim() || derivedBackendBase);
export const WS_URL = env.VITE_WS_URL?.trim() || FALLBACK_WS_URL;
/** Mock mode defaults to false unless explicitly set to true in env */
export const USE_MOCK = parseBool(env.VITE_USE_MOCK, false);
