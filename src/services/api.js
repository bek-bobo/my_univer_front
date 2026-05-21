import { API_BASE_URL, BACKEND_BASE_URL, USE_MOCK } from "../config/constants.js";
import {
    clearAuth,
    getAccessToken,
    getRefreshToken,
    getUser,
    setAccessToken,
    setRefreshToken,
    setUser,
} from "../lib/authStorage.js";
import { ZONES } from "../data/zones.js";
import { normalizePlacesPage } from "./placeAdapter.js";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const REFRESH_ENDPOINT_PATHS = ["/auth/refresh", "/auth/refresh-token"];
let refreshPromise = null;

const DEFAULT_ERROR_MESSAGES = {
    400: "Validation failed.",
    401: "Unauthorized. Please login again.",
    403: "Forbidden.",
    404: "Resource not found.",
    409: "Conflict detected.",
    413: "Uploaded file is too large.",
    429: "Too many attempts. Please try again later.",
    500: "Server error. Please try again later.",
};

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isApiEnvelope = (payload) => isObject(payload) && typeof payload.success === "boolean";
const hasNonEmptyValue = (value) =>
    value !== undefined && value !== null && !(typeof value === "string" && value.trim() === "");

const buildUrl = (path) => {
    if (/^https?:\/\//i.test(path)) return path;
    const normalizedBase = API_BASE_URL.replace(/\/+$/, "");
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    return `${normalizedBase}${normalizedPath}`;
};

const buildBackendUrl = (path) => {
    if (/^https?:\/\//i.test(path)) return path;
    const normalizedBase = BACKEND_BASE_URL.replace(/\/+$/, "");
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    return `${normalizedBase}${normalizedPath}`;
};

const parseBodySafely = async (response) => {
    const text = await response.text();
    if (!text) return null;
    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
};

const toEnvelope = (payload, response) => {
    if (isApiEnvelope(payload)) return payload;
    return {
        success: response.ok,
        message: response.ok ? "OK" : DEFAULT_ERROR_MESSAGES[response.status] || "Request failed.",
        data: payload,
        timestamp: new Date().toISOString(),
        ...(isObject(payload) && payload.errorCode ? { errorCode: payload.errorCode } : {}),
        ...(isObject(payload) && payload.path ? { path: payload.path } : {}),
    };
};

const statusMessage = (status) => DEFAULT_ERROR_MESSAGES[status] || "Request failed.";
const normalizeRole = (role) => (typeof role === "string" ? role.toLowerCase() : role);
const toNumber = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
};

export class ApiError extends Error {
    constructor({ status, message, errorCode, path, raw }) {
        super(message || statusMessage(status));
        this.name = "ApiError";
        this.status = status;
        this.errorCode = errorCode || null;
        this.path = path || null;
        this.raw = raw ?? null;
    }
}

const createApiError = ({ status, envelope, raw }) => {
    const message =
        (typeof envelope?.message === "string" && envelope.message.trim()) ||
        (typeof raw === "string" && raw.trim()) ||
        statusMessage(status);
    const errorCode =
        (typeof envelope?.errorCode === "string" && envelope.errorCode) ||
        (isObject(raw) && typeof raw.errorCode === "string" ? raw.errorCode : null);
    const path =
        (typeof envelope?.path === "string" && envelope.path) ||
        (isObject(raw) && typeof raw.path === "string" ? raw.path : null);
    return new ApiError({ status, message, errorCode, path, raw });
};

const buildAuthFailureError = (reason) => {
    const base = reason instanceof ApiError ? reason : null;
    return new ApiError({
        status: 401,
        message: base?.message || statusMessage(401),
        errorCode: base?.errorCode || null,
        path: base?.path || null,
        raw: base?.raw ?? reason,
    });
};

const triggerAuthFailure = (reason) => {
    clearAuth();
    return buildAuthFailureError(reason);
};

const performHttpRequest = async (path, options = {}) => {
    const { method = "GET", headers = {}, body, skipAuth = false } = options;
    const token = getAccessToken();

    const reqHeaders = {
        Accept: "application/json",
        ...headers,
    };

    const isFormDataBody = typeof FormData !== "undefined" && body instanceof FormData;
    let requestBody = body;
    if (body !== undefined && body !== null && !isFormDataBody && typeof body !== "string") {
        if (!("Content-Type" in reqHeaders)) reqHeaders["Content-Type"] = "application/json";
        requestBody = JSON.stringify(body);
    }

    if (!skipAuth && token) {
        reqHeaders.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(buildUrl(path), {
        method,
        headers: reqHeaders,
        body: body === undefined ? undefined : requestBody,
    });
    const raw = await parseBodySafely(response);
    const envelope = toEnvelope(raw, response);
    return { response, raw, envelope };
};

const normalizeAuthPayload = (payload, fallbackEmail = "") => {
    const sourceUser = isObject(payload?.user) ? payload.user : null;
    const accessToken =
        payload?.accessToken ??
        payload?.token ??
        payload?.access_token ??
        sourceUser?.accessToken ??
        null;
    const refreshToken =
        payload?.refreshToken ??
        payload?.refresh_token ??
        sourceUser?.refreshToken ??
        null;

    const userId = payload?.userId ?? payload?.id ?? sourceUser?.id ?? sourceUser?.userId ?? null;
    const name =
        payload?.name ??
        payload?.fullName ??
        sourceUser?.name ??
        sourceUser?.fullName ??
        (fallbackEmail ? fallbackEmail.split("@")[0] : null);
    const email = (payload?.email ?? sourceUser?.email ?? fallbackEmail) || null;
    const roleCandidate = payload?.role ?? sourceUser?.role ?? (fallbackEmail ? "student" : null);
    const role = normalizeRole(roleCandidate);

    const hasTopLevelUserData = ["userId", "id", "name", "fullName", "email", "role", "avatar"].some((key) =>
        hasNonEmptyValue(payload?.[key])
    );
    const shouldIncludeUser = Boolean(sourceUser) || hasTopLevelUserData;

    const normalizedUser = shouldIncludeUser
        ? {
              ...(sourceUser ? sourceUser : {}),
              ...(hasNonEmptyValue(userId) ? { userId } : {}),
              ...(hasNonEmptyValue(name) ? { name } : {}),
              ...(hasNonEmptyValue(email) ? { email } : {}),
              ...(hasNonEmptyValue(role) ? { role } : {}),
          }
        : null;

    return {
        accessToken,
        refreshToken,
        token: accessToken, // temporary compatibility for legacy callers
        role: role || "student",
        name: name || "",
        userId,
        email: email || "",
        user: normalizedUser,
    };
};

const createMockEnvelope = (data, message = "Mock response") => ({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
});

const normalizeVideoDto = (payload) => {
    const src = isObject(payload?.video) ? payload.video : payload;
    return {
        id: src?.id ?? src?.videoId ?? "",
        originalFileName: src?.originalFileName ?? src?.fileName ?? "",
        contentType: src?.contentType ?? "",
        sizeBytes: toNumber(src?.sizeBytes ?? src?.size) ?? 0,
        publicAccess: typeof src?.publicAccess === "boolean" ? src.publicAccess : true,
        createdAt: src?.createdAt ?? src?.uploadedAt ?? "",
    };
};

const flattenMockPlaceDtos = () =>
    Object.entries(ZONES).flatMap(([zoneId, zoneData], zoneIdx) =>
        zoneData.places.map((place, placeIdx) => ({
            id: place.id ?? `mock-${zoneId}-${placeIdx + 1}`,
            name: place.name,
            number: place.number ?? `${placeIdx + 1}`,
            zoneName: zoneData.label,
            zoneId: Number(zoneId),
            groupName: place.group,
            capacity: place.capacity,
            coordinates: { x: place.x, y: place.y },
            marker: place.marker ?? "poi",
            face: place.face ?? "n",
            sortOrder: zoneIdx * 1000 + placeIdx,
        }))
    );

const buildPlacePayload = (payload = {}) => {
    const next = {};
    if (payload.name !== undefined) next.name = payload.name;
    if (payload.number !== undefined) next.number = payload.number;
    if (payload.zoneName !== undefined) next.zoneName = payload.zoneName;

    const capacity = toNumber(payload.capacity);
    if (capacity !== null) next.capacity = capacity;

    if (payload.coordinates !== undefined) {
        next.coordinates = payload.coordinates;
    } else {
        const x = toNumber(payload?.x ?? payload?.coordinateX);
        const y = toNumber(payload?.y ?? payload?.coordinateY);
        if (x !== null && y !== null) next.coordinates = { x, y };
    }

    return next;
};

const persistRefreshedSession = (normalized) => {
    if (!normalized.accessToken || !normalized.refreshToken) {
        throw new ApiError({
            status: 401,
            message: "Refresh response is missing required tokens.",
            raw: normalized,
        });
    }

    setAccessToken(normalized.accessToken);
    setRefreshToken(normalized.refreshToken);

    if (normalized.user) {
        const currentUser = getUser() || {};
        setUser({ ...currentUser, ...normalized.user });
    }
};

const callRefreshEndpoint = async (refreshToken) => {
    let lastNotFoundError = null;

    for (const endpoint of REFRESH_ENDPOINT_PATHS) {
        try {
            return await requestData(endpoint, {
                method: "POST",
                skipAuth: true,
                skipAuthRefresh: true,
                retryOnUnauthorized: false,
                body: { refreshToken },
            });
        } catch (error) {
            if (error instanceof ApiError && error.status === 404) {
                lastNotFoundError = error;
                continue;
            }
            throw error;
        }
    }

    throw (
        lastNotFoundError ||
        new ApiError({
            status: 404,
            message: "Refresh endpoint not found.",
        })
    );
};

const refreshAccessToken = async () => {
    const storedRefreshToken = getRefreshToken();
    if (!storedRefreshToken) {
        throw new ApiError({
            status: 401,
            message: "Missing refresh token.",
        });
    }

    if (USE_MOCK) {
        await delay(120);
        const currentUser = getUser() || {};
        const normalized = normalizeAuthPayload({
            accessToken: `mock-access-${Date.now()}`,
            refreshToken: `mock-refresh-${Date.now()}`,
            user: currentUser,
        });
        persistRefreshedSession(normalized);
        return normalized;
    }

    const data = await callRefreshEndpoint(storedRefreshToken);
    const normalized = normalizeAuthPayload(data);
    persistRefreshedSession(normalized);
    return normalized;
};

const waitForRefresh = async () => {
    if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
            refreshPromise = null;
        });
    }
    return refreshPromise;
};

export async function request(path, options = {}) {
    const {
        skipAuth = false,
        skipAuthRefresh = false,
        retryOnUnauthorized = true,
        alreadyRetried = false,
    } = options;

    let response;
    let raw;
    let envelope;

    try {
        ({ response, raw, envelope } = await performHttpRequest(path, options));
    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError({
            status: 0,
            message: "Network error. Could not reach backend.",
            raw: error,
        });
    }

    if (response.ok && envelope.success !== false) {
        return envelope;
    }

    const apiError = createApiError({
        status: response.status || 500,
        envelope,
        raw,
    });

    const shouldTryRefresh =
        apiError.status === 401 &&
        !skipAuth &&
        !skipAuthRefresh &&
        retryOnUnauthorized &&
        !alreadyRetried;

    if (shouldTryRefresh) {
        if (!getRefreshToken()) {
            throw triggerAuthFailure(apiError);
        }

        try {
            await waitForRefresh();
        } catch (refreshError) {
            throw triggerAuthFailure(refreshError);
        }

        return request(path, {
            ...options,
            alreadyRetried: true,
            retryOnUnauthorized: false,
        });
    }

    if (apiError.status === 401 && !skipAuth && (alreadyRetried || !retryOnUnauthorized || !getRefreshToken())) {
        throw triggerAuthFailure(apiError);
    }

    throw apiError;
}

export async function requestData(path, options = {}) {
    const envelope = await request(path, options);
    return envelope.data;
}

export const api = {
    login: async (email, password) => {
        if (USE_MOCK) {
            await delay(900);
            if (!email || !password) {
                throw new ApiError({ status: 400, message: "Email va parol kiritilmagan" });
            }
            const mockPayload = {
                accessToken: "mock-access-" + Date.now(),
                refreshToken: "mock-refresh-" + Date.now(),
                role: email === "admin@uni.uz" ? "admin" : "student",
                name: email.split("@")[0],
                userId: Math.floor(Math.random() * 1000) + 1,
                email,
            };
            return normalizeAuthPayload(createMockEnvelope(mockPayload).data, email);
        }

        const data = await requestData("/auth/login", {
            method: "POST",
            skipAuth: true,
            skipAuthRefresh: true,
            retryOnUnauthorized: false,
            body: { email, password },
        });
        return normalizeAuthPayload(data, email);
    },

    register: async (name, group, email, password) => {
        if (USE_MOCK) {
            await delay(900);
            const mockPayload = {
                accessToken: "mock-access-" + Date.now(),
                refreshToken: "mock-refresh-" + Date.now(),
                role: "student",
                name,
                userId: Date.now(),
                email,
            };
            return normalizeAuthPayload(createMockEnvelope(mockPayload).data, email);
        }

        const data = await requestData("/auth/register", {
            method: "POST",
            skipAuth: true,
            skipAuthRefresh: true,
            retryOnUnauthorized: false,
            body: { fullName: name, groupName: group, email, password },
        });
        return normalizeAuthPayload(data, email);
    },

    sendOtp: async (email) => {
        if (USE_MOCK) {
            await delay(500);
            return { success: true };
        }

        return requestData("/auth/send-otp", {
            method: "POST",
            skipAuth: true,
            skipAuthRefresh: true,
            retryOnUnauthorized: false,
            body: { email },
        });
    },

    verifyOtp: async (email, otp) => {
        if (USE_MOCK) {
            await delay(600);
            const normalizedOtp = String(otp || "").trim();
            if (normalizedOtp === "429429") {
                throw new ApiError({
                    status: 429,
                    message: "Too many attempts.",
                    errorCode: "OTP_TOO_MANY_ATTEMPTS",
                });
            }
            if (normalizedOtp.length < 4) {
                throw new ApiError({
                    status: 400,
                    message: "Invalid OTP.",
                    errorCode: "ERR_407",
                });
            }
            return { success: true };
        }

        return requestData("/auth/verify-otp", {
            method: "POST",
            skipAuth: true,
            skipAuthRefresh: true,
            retryOnUnauthorized: false,
            body: { email, otp },
        });
    },

    uploadVideo: async (file, { publicAccess = true } = {}) => {
        if (!(typeof File !== "undefined" && file instanceof File)) {
            throw new ApiError({ status: 400, message: "Video fayl tanlanmagan." });
        }

        if (USE_MOCK) {
            await delay(700);
            return normalizeVideoDto({
                id: `mock-video-${Date.now()}`,
                originalFileName: file.name,
                contentType: file.type || "video/mp4",
                sizeBytes: file.size || 0,
                publicAccess: Boolean(publicAccess),
                createdAt: new Date().toISOString(),
            });
        }

        const formData = new FormData();
        formData.append("file", file);
        const data = await requestData(buildBackendUrl(`/videos/upload?publicAccess=${publicAccess ? "true" : "false"}`), {
            method: "POST",
            body: formData,
        });
        return normalizeVideoDto(data);
    },

    getVideoMetadata: async (id) => {
        if (!id) throw new ApiError({ status: 400, message: "Video ID topilmadi." });

        if (USE_MOCK) {
            await delay(250);
            return normalizeVideoDto({
                id,
                originalFileName: "mock-video.mp4",
                contentType: "video/mp4",
                sizeBytes: 1024,
                publicAccess: true,
                createdAt: new Date().toISOString(),
            });
        }

        const data = await requestData(buildBackendUrl(`/videos/${encodeURIComponent(id)}/metadata`), {
            skipAuth: false,
        });
        return normalizeVideoDto(data);
    },

    deleteVideo: async (id) => {
        if (!id) throw new ApiError({ status: 400, message: "Video ID topilmadi." });

        if (USE_MOCK) {
            await delay(250);
            return { success: true };
        }

        return request(buildBackendUrl(`/videos/${encodeURIComponent(id)}`), {
            method: "DELETE",
        });
    },

    getVideoStreamUrl: (id) => {
        if (!id) return "";
        return buildBackendUrl(`/videos/${encodeURIComponent(id)}`);
    },

    refreshToken: async () => waitForRefresh(),

    getPlaces: async ({ page = 0, size = 20 } = {}) => {
        if (USE_MOCK) {
            await delay(280);
            const all = flattenMockPlaceDtos();
            const safePage = Math.max(0, Number(page) || 0);
            const safeSize = Math.max(1, Number(size) || 20);
            const start = safePage * safeSize;
            const content = all.slice(start, start + safeSize);
            const totalElements = all.length;
            const totalPages = Math.max(1, Math.ceil(totalElements / safeSize));
            return normalizePlacesPage(
                {
                    content,
                    page: safePage,
                    size: safeSize,
                    totalElements,
                    totalPages,
                    first: safePage === 0,
                    last: safePage >= totalPages - 1,
                    sort: ["zoneId,asc", "id,asc"],
                },
                safePage,
                safeSize
            );
        }

        const safePage = Math.max(0, Number(page) || 0);
        const safeSize = Math.max(1, Number(size) || 20);
        const pageData = await requestData(`/v1/places?page=${safePage}&size=${safeSize}`);
        return normalizePlacesPage(pageData, safePage, safeSize);
    },

    createPlace: async (payload) => {
        if (USE_MOCK) {
            await delay(350);
            return {
                id: "mock-created-" + Date.now(),
                ...buildPlacePayload(payload),
            };
        }
        return requestData("/v1/places", {
            method: "POST",
            body: buildPlacePayload(payload),
        });
    },

    updatePlace: async (id, payload) => {
        if (USE_MOCK) {
            await delay(280);
            return {
                id,
                ...buildPlacePayload(payload),
            };
        }
        return requestData(`/v1/places/${id}`, {
            method: "PUT",
            body: buildPlacePayload(payload),
        });
    },

    deletePlace: async (id) => {
        if (USE_MOCK) {
            await delay(220);
            return { success: true, id };
        }
        return request(`/v1/places/${id}`, {
            method: "DELETE",
        });
    },

    createBooking: async (payload) => {
        if (USE_MOCK) {
            await delay(600);
            return createMockEnvelope({ ...payload, id: Date.now(), status: "active" }).data;
        }
        return requestData("/bookings", {
            method: "POST",
            body: payload,
        });
    },

    updateProfile: async ({ name, email, password, avatar }) => {
        if (USE_MOCK) {
            await delay(800);
            const current = getUser() || {};
            const nextUser = {
                ...current,
                ...(name ? { name } : {}),
                ...(email ? { email } : {}),
                ...(avatar ? { avatar } : {}),
            };
            setUser(nextUser);
            return createMockEnvelope({ success: true, name, email, avatar }).data;
        }

        const patch = {};
        if (name !== undefined) patch.fullName = name;
        if (email !== undefined) patch.email = email;
        if (password !== undefined) patch.password = password;
        if (avatar !== undefined) patch.avatar = avatar;

        return requestData("/users/me", {
            method: "PATCH",
            body: patch,
        });
    },
};
