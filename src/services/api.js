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
import { getRoleForUi, getUserRoles } from "../lib/roles.js";
import { MOCK_USERS } from "../data/mockData.js";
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
    const roleSource = {
        ...(sourceUser ? sourceUser : {}),
        ...(isObject(payload) ? payload : {}),
    };
    const roles = getUserRoles(roleSource, accessToken);
    const role = getRoleForUi(roleSource, accessToken, fallbackEmail ? "student" : "");

    const hasTopLevelUserData = ["userId", "id", "name", "fullName", "email", "role", "roles", "authorities", "avatar"].some((key) =>
        hasNonEmptyValue(payload?.[key])
    );
    const shouldIncludeUser = Boolean(sourceUser) || hasTopLevelUserData || roles.length > 0;

    const normalizedUser = shouldIncludeUser
        ? {
              ...(sourceUser ? sourceUser : {}),
              ...(hasNonEmptyValue(userId) ? { userId } : {}),
              ...(hasNonEmptyValue(name) ? { name } : {}),
              ...(hasNonEmptyValue(email) ? { email } : {}),
              ...(hasNonEmptyValue(role) ? { role } : {}),
              ...(roles.length > 0 ? { roles } : {}),
          }
        : null;

    return {
        accessToken,
        refreshToken,
        token: accessToken, // temporary compatibility for legacy callers
        role: role || (fallbackEmail ? "student" : ""),
        roles,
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

const normalizeUsersPayload = (payload) => {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload?.content)) return payload.content;
    return [];
};

const trimString = (value) => (typeof value === "string" ? value.trim() : "");

const normalizeRoleValue = (value) => {
    const role = trimString(value).toUpperCase();
    if (!role) return "";
    return role.replace(/^ROLE_/, "");
};

const parseNameParts = (fullName) => {
    const clean = trimString(fullName);
    if (!clean) return { name: "", surname: "" };
    const [first, ...rest] = clean.split(/\s+/);
    return {
        name: first || "",
        surname: rest.join(" "),
    };
};

const mockRoleForUser = (user) => (normalizeRoleValue(user?.role) === "ADMIN" ? "ROLE_ADMIN" : "ROLE_USER");

const toMockMember = (user, membershipRole = "MEMBER") => {
    const nameParts = parseNameParts(user?.name);
    return {
        userId: user?.id,
        name: nameParts.name,
        surname: nameParts.surname,
        email: user?.email || "",
        role: mockRoleForUser(user),
        membershipRole,
        status: "ACTIVE",
        joinedAt: new Date().toISOString(),
    };
};

const mockUsersIndex = new Map(MOCK_USERS.map((user) => [String(user.id), user]));

let mockGroupAutoId = 3;
let mockGroupsStore = [
    {
        id: 1,
        name: "CS-204",
        code: "CS204",
        description: "Computer science students",
        groupPic: "",
        leaderId: 1,
        status: "ACTIVE",
        createdAt: "2026-01-20T00:00:00Z",
    },
    {
        id: 2,
        name: "EC-101",
        code: "EC101",
        description: "Economics students",
        groupPic: "",
        leaderId: 2,
        status: "ACTIVE",
        createdAt: "2026-02-04T00:00:00Z",
    },
];

let mockGroupMembersStore = {
    1: [toMockMember(mockUsersIndex.get("1"), "LEADER"), toMockMember(mockUsersIndex.get("4"), "MEMBER")],
    2: [toMockMember(mockUsersIndex.get("2"), "LEADER"), toMockMember(mockUsersIndex.get("3"), "MEMBER")],
};

const sanitizeGroupPayload = (payload = {}) => {
    const next = {};
    if (hasNonEmptyValue(payload?.name)) next.name = String(payload.name).trim();
    if (hasNonEmptyValue(payload?.code)) next.code = String(payload.code).trim();
    if (hasNonEmptyValue(payload?.description)) next.description = String(payload.description).trim();
    if (hasNonEmptyValue(payload?.groupPic)) next.groupPic = String(payload.groupPic).trim();
    return next;
};

const ensureRequiredId = (value, label) => {
    if (!hasNonEmptyValue(value)) {
        throw new ApiError({ status: 400, message: `${label} topilmadi.` });
    }
    return String(value).trim();
};

const getMockGroupMembers = (groupId) => mockGroupMembersStore[groupId] || [];

const findMockGroupById = (groupId) =>
    mockGroupsStore.find((group) => String(group.id) === String(groupId) && normalizeRoleValue(group.status) !== "DELETED");

const buildMockGroupDto = (group) => {
    const members = getMockGroupMembers(group.id);
    const leader = members.find((member) => normalizeRoleValue(member.membershipRole) === "LEADER");
    const leaderUser = leader ? mockUsersIndex.get(String(leader.userId)) : null;
    return {
        ...group,
        leader: leaderUser
            ? {
                  id: leaderUser.id,
                  name: parseNameParts(leaderUser.name).name,
                  surname: parseNameParts(leaderUser.name).surname,
                  email: leaderUser.email || "",
                  role: mockRoleForUser(leaderUser),
              }
            : null,
        memberCount: members.length,
    };
};

const listMockGroups = () => mockGroupsStore.filter((group) => normalizeRoleValue(group.status) !== "DELETED").map(buildMockGroupDto);

const getMockGroupOrThrow = (groupId) => {
    const group = findMockGroupById(groupId);
    if (!group) throw new ApiError({ status: 404, message: "Group topilmadi." });
    return group;
};

const getMockMemberIndex = (members, userId) =>
    members.findIndex((member) => String(member.userId ?? member.id) === String(userId));

const getCurrentMockUserId = () => {
    const currentUser = getUser() || {};
    const rawUserId = currentUser.userId ?? currentUser.id;
    if (!hasNonEmptyValue(rawUserId)) return "";
    return String(rawUserId).trim();
};

const findMockMyGroupContext = (userId) => {
    const safeUserId = String(userId || "").trim();
    if (!safeUserId) return null;

    for (const group of mockGroupsStore) {
        if (normalizeRoleValue(group.status) === "DELETED") continue;
        const members = getMockGroupMembers(group.id);
        const member = members.find((item) => String(item.userId ?? item.id) === safeUserId);
        if (member) {
            return { group, member, members };
        }
    }

    return null;
};

const getMockMyGroupContextOrThrow = () => {
    const userId = getCurrentMockUserId();
    const context = findMockMyGroupContext(userId);
    if (!context) {
        throw new ApiError({
            status: 404,
            message: "Siz hali hech qanday groupga qo'shilmagansiz.",
            errorCode: "MY_GROUP_NOT_FOUND",
        });
    }
    return context;
};

const buildMockMyGroupDto = ({ group, member, members }) => {
    const leaderMember = members.find((item) => normalizeRoleValue(item.membershipRole) === "LEADER");
    const leaderUser = leaderMember ? mockUsersIndex.get(String(leaderMember.userId)) : null;
    const leaderNameParts = parseNameParts(leaderUser?.name || "");

    return {
        groupId: group.id,
        name: group.name || "",
        code: group.code || "",
        description: group.description || "",
        groupPic: group.groupPic || "",
        membershipRole: normalizeRoleValue(member.membershipRole || "MEMBER") || "MEMBER",
        membershipStatus: normalizeRoleValue(member.status || "ACTIVE") || "ACTIVE",
        leader: leaderUser
            ? {
                  id: leaderUser.id,
                  name: leaderNameParts.name,
                  surname: leaderNameParts.surname,
                  email: leaderUser.email || "",
              }
            : null,
        memberCount: members.length,
        joinedAt: member.joinedAt || group.createdAt || new Date().toISOString(),
    };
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

    const currentUser = getUser() || {};
    if (normalized.user) {
        setUser({ ...currentUser, ...normalized.user });
        return;
    }

    const rolePatch = {
        ...(hasNonEmptyValue(normalized.role) ? { role: normalized.role } : {}),
        ...(Array.isArray(normalized.roles) && normalized.roles.length > 0 ? { roles: normalized.roles } : {}),
    };
    if (Object.keys(rolePatch).length > 0) {
        setUser({ ...currentUser, ...rolePatch });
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

    register: async (payload) => {
        const sanitizedPayload = {
            name: typeof payload?.name === "string" ? payload.name.trim() : "",
            surname: typeof payload?.surname === "string" ? payload.surname.trim() : "",
            email: typeof payload?.email === "string" ? payload.email.trim() : "",
            password: typeof payload?.password === "string" ? payload.password : "",
        };

        if (USE_MOCK) {
            await delay(900);
            const mockPayload = {
                accessToken: "mock-access-" + Date.now(),
                refreshToken: "mock-refresh-" + Date.now(),
                name: sanitizedPayload.name,
                userId: Date.now(),
                email: sanitizedPayload.email,
            };
            return normalizeAuthPayload(createMockEnvelope(mockPayload).data, sanitizedPayload.email);
        }

        const data = await requestData(buildBackendUrl("/auth/register"), {
            method: "POST",
            skipAuth: true,
            skipAuthRefresh: true,
            retryOnUnauthorized: false,
            body: sanitizedPayload,
        });
        return normalizeAuthPayload(data, sanitizedPayload.email);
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

    getUsers: async () => {
        if (USE_MOCK) {
            await delay(180);
            return MOCK_USERS.map((user) => {
                const nameParts = parseNameParts(user.name);
                return {
                    id: user.id,
                    name: nameParts.name,
                    surname: nameParts.surname,
                    email: user.email,
                    role: mockRoleForUser(user),
                    status: "ACTIVE",
                };
            });
        }

        const payload = await requestData(buildBackendUrl("/users"));
        return normalizeUsersPayload(payload);
    },

    getGroups: async () => {
        if (USE_MOCK) {
            await delay(220);
            return listMockGroups();
        }

        return requestData("/v1/groups");
    },

    getGroupById: async (groupId) => {
        const safeGroupId = ensureRequiredId(groupId, "Group ID");

        if (USE_MOCK) {
            await delay(180);
            return buildMockGroupDto(getMockGroupOrThrow(safeGroupId));
        }

        return requestData(`/v1/groups/${encodeURIComponent(safeGroupId)}`);
    },

    createGroup: async (payload) => {
        const sanitizedPayload = sanitizeGroupPayload(payload);
        if (!sanitizedPayload.name) {
            throw new ApiError({ status: 400, message: "Group nomi majburiy." });
        }

        if (USE_MOCK) {
            await delay(260);
            const nextId = mockGroupAutoId++;
            const nextGroup = {
                id: nextId,
                name: sanitizedPayload.name,
                code: sanitizedPayload.code || "",
                description: sanitizedPayload.description || "",
                groupPic: sanitizedPayload.groupPic || "",
                leaderId: null,
                status: "ACTIVE",
                createdAt: new Date().toISOString(),
            };
            mockGroupsStore = [nextGroup, ...mockGroupsStore];
            mockGroupMembersStore = {
                ...mockGroupMembersStore,
                [nextId]: [],
            };
            return buildMockGroupDto(nextGroup);
        }

        return requestData("/v1/groups", {
            method: "POST",
            body: sanitizedPayload,
        });
    },

    updateGroup: async (groupId, payload) => {
        const safeGroupId = ensureRequiredId(groupId, "Group ID");
        const sanitizedPayload = sanitizeGroupPayload(payload);
        if (!sanitizedPayload.name) {
            throw new ApiError({ status: 400, message: "Group nomi majburiy." });
        }

        if (USE_MOCK) {
            await delay(240);
            const group = getMockGroupOrThrow(safeGroupId);
            Object.assign(group, sanitizedPayload);
            return buildMockGroupDto(group);
        }

        return requestData(`/v1/groups/${encodeURIComponent(safeGroupId)}`, {
            method: "PUT",
            body: sanitizedPayload,
        });
    },

    deleteGroup: async (groupId) => {
        const safeGroupId = ensureRequiredId(groupId, "Group ID");

        if (USE_MOCK) {
            await delay(220);
            const group = getMockGroupOrThrow(safeGroupId);
            group.status = "DELETED";
            return { success: true };
        }

        return request(`/v1/groups/${encodeURIComponent(safeGroupId)}`, {
            method: "DELETE",
        });
    },

    assignGroupLeader: async (groupId, userId) => {
        const safeGroupId = ensureRequiredId(groupId, "Group ID");
        const safeUserId = ensureRequiredId(userId, "User ID");

        if (USE_MOCK) {
            await delay(240);
            const group = getMockGroupOrThrow(safeGroupId);
            const targetUser = mockUsersIndex.get(String(safeUserId));
            if (!targetUser) {
                throw new ApiError({ status: 404, message: "User topilmadi." });
            }
            if (normalizeRoleValue(mockRoleForUser(targetUser)) !== "USER") {
                throw new ApiError({ status: 409, message: "Faqat USER role dagi foydalanuvchi leader bo'la oladi." });
            }

            const members = [...getMockGroupMembers(group.id)];
            const oldLeaderIndex = members.findIndex((member) => normalizeRoleValue(member.membershipRole) === "LEADER");
            if (oldLeaderIndex >= 0) {
                members[oldLeaderIndex] = {
                    ...members[oldLeaderIndex],
                    membershipRole: "MEMBER",
                };
            }

            const currentMemberIndex = getMockMemberIndex(members, safeUserId);
            if (currentMemberIndex >= 0) {
                members[currentMemberIndex] = {
                    ...members[currentMemberIndex],
                    membershipRole: "LEADER",
                };
            } else {
                members.push(toMockMember(targetUser, "LEADER"));
            }

            mockGroupMembersStore = {
                ...mockGroupMembersStore,
                [group.id]: members,
            };
            group.leaderId = Number(safeUserId);
            return buildMockGroupDto(group);
        }

        return requestData(`/v1/groups/${encodeURIComponent(safeGroupId)}/leader/${encodeURIComponent(safeUserId)}`, {
            method: "PUT",
        });
    },

    getGroupMembers: async (groupId) => {
        const safeGroupId = ensureRequiredId(groupId, "Group ID");

        if (USE_MOCK) {
            await delay(220);
            getMockGroupOrThrow(safeGroupId);
            return getMockGroupMembers(Number(safeGroupId));
        }

        return requestData(`/v1/groups/${encodeURIComponent(safeGroupId)}/members`);
    },

    removeGroupMember: async (groupId, userId) => {
        const safeGroupId = ensureRequiredId(groupId, "Group ID");
        const safeUserId = ensureRequiredId(userId, "User ID");

        if (USE_MOCK) {
            await delay(240);
            const group = getMockGroupOrThrow(safeGroupId);
            const members = [...getMockGroupMembers(group.id)];
            const index = getMockMemberIndex(members, safeUserId);
            if (index < 0) {
                throw new ApiError({ status: 404, message: "Member topilmadi." });
            }

            const member = members[index];
            if (normalizeRoleValue(member.membershipRole) === "LEADER") {
                throw new ApiError({ status: 409, message: "Leaderni avval almashtiring." });
            }

            members.splice(index, 1);
            mockGroupMembersStore = {
                ...mockGroupMembersStore,
                [group.id]: members,
            };
            return { success: true };
        }

        return request(`/v1/groups/${encodeURIComponent(safeGroupId)}/members/${encodeURIComponent(safeUserId)}`, {
            method: "DELETE",
        });
    },

    generateGroupInviteCode: async (groupId, { expiresInDays = 7 } = {}) => {
        const safeGroupId = ensureRequiredId(groupId, "Group ID");
        const days = Number(expiresInDays);
        const safeExpiresInDays = Number.isFinite(days) && days > 0 ? Math.floor(days) : 7;

        if (USE_MOCK) {
            await delay(220);
            const group = getMockGroupOrThrow(safeGroupId);
            const inviteCode = `${(group.code || group.name || `GROUP-${group.id}`).replace(/\s+/g, "").toUpperCase()}-${Math.random()
                .toString(36)
                .slice(2, 8)
                .toUpperCase()}`;
            const expiresAt = new Date(Date.now() + safeExpiresInDays * 24 * 60 * 60 * 1000).toISOString();
            return {
                groupId: group.id,
                inviteCode,
                expiresAt,
            };
        }

        return requestData(`/v1/groups/${encodeURIComponent(safeGroupId)}/invite-code`, {
            method: "POST",
            body: { expiresInDays: safeExpiresInDays },
        });
    },

    joinGroupByInviteCode: async (inviteCode) => {
        const safeInviteCode = trimString(inviteCode).toUpperCase();
        if (!safeInviteCode) {
            throw new ApiError({ status: 400, message: "Invite code kiriting." });
        }

        if (USE_MOCK) {
            await delay(220);

            if (safeInviteCode.includes("EXPIRED")) {
                throw new ApiError({
                    status: 410,
                    message: "Invite code muddati tugagan.",
                    errorCode: "INVITE_CODE_EXPIRED",
                });
            }

            const targetCode = safeInviteCode.split("-")[0] || safeInviteCode;
            const targetGroup = mockGroupsStore.find(
                (group) =>
                    normalizeRoleValue(group.status) !== "DELETED" &&
                    (trimString(group.code).toUpperCase() === targetCode || trimString(group.name).toUpperCase() === targetCode)
            );

            if (!targetGroup) {
                throw new ApiError({
                    status: 404,
                    message: "Invite code noto'g'ri.",
                    errorCode: "INVITE_CODE_INVALID",
                });
            }

            const currentUser = getUser() || {};
            const currentUserId = getCurrentMockUserId();
            if (!currentUserId) {
                throw new ApiError({ status: 401, message: "Sessiya tugagan. Qayta kiring." });
            }

            const currentRoles = getUserRoles(currentUser, getAccessToken());
            if (currentRoles.includes("ADMIN")) {
                throw new ApiError({
                    status: 403,
                    message: "Siz bu groupga qo'shila olmaysiz.",
                });
            }

            const existingMembership = findMockMyGroupContext(currentUserId);
            if (existingMembership) {
                if (String(existingMembership.group.id) === String(targetGroup.id)) {
                    throw new ApiError({
                        status: 409,
                        message: "Siz allaqachon shu groupdasiz.",
                        errorCode: "GROUP_MEMBER_ALREADY_EXISTS",
                    });
                }
                throw new ApiError({
                    status: 409,
                    message: "Siz allaqachon boshqa groupdasiz.",
                    errorCode: "USER_ALREADY_IN_GROUP",
                });
            }

            const nameSource = currentUser.name || currentUser.fullName || currentUser.email || `User ${currentUserId}`;
            const nameParts = parseNameParts(nameSource);
            const normalizedUserId = toNumber(currentUserId) ?? currentUserId;
            const newMember = {
                userId: normalizedUserId,
                name: nameParts.name || "User",
                surname: nameParts.surname,
                email: trimString(currentUser.email),
                role: "ROLE_USER",
                membershipRole: "MEMBER",
                status: "ACTIVE",
                joinedAt: new Date().toISOString(),
            };

            mockGroupMembersStore = {
                ...mockGroupMembersStore,
                [targetGroup.id]: [...getMockGroupMembers(targetGroup.id), newMember],
            };

            return buildMockGroupDto(targetGroup);
        }

        return requestData("/v1/groups/join", {
            method: "POST",
            body: { inviteCode: safeInviteCode },
        });
    },

    getMyGroup: async () => {
        if (USE_MOCK) {
            await delay(220);
            return buildMockMyGroupDto(getMockMyGroupContextOrThrow());
        }

        return requestData("/v1/my-group");
    },

    getMyGroupMembers: async () => {
        if (USE_MOCK) {
            await delay(220);
            const context = getMockMyGroupContextOrThrow();
            if (normalizeRoleValue(context.member.membershipRole) !== "LEADER") {
                throw new ApiError({ status: 403, message: "Sizda bu amal uchun ruxsat yo'q." });
            }
            return context.members;
        }

        return requestData("/v1/my-group/members");
    },

    generateMyGroupInviteCode: async ({ expiresInDays = 7 } = {}) => {
        const days = Number(expiresInDays);
        const safeExpiresInDays = Number.isFinite(days) && days > 0 ? Math.floor(days) : 7;

        if (USE_MOCK) {
            await delay(220);
            const context = getMockMyGroupContextOrThrow();
            if (normalizeRoleValue(context.member.membershipRole) !== "LEADER") {
                throw new ApiError({ status: 403, message: "Sizda bu amal uchun ruxsat yo'q." });
            }

            const inviteCode = `${(context.group.code || context.group.name || `GROUP-${context.group.id}`)
                .replace(/\s+/g, "")
                .toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
            const expiresAt = new Date(Date.now() + safeExpiresInDays * 24 * 60 * 60 * 1000).toISOString();

            return {
                groupId: context.group.id,
                groupName: context.group.name || "",
                inviteCode,
                expiresAt,
            };
        }

        return requestData("/v1/my-group/invite-code", {
            method: "POST",
            body: { expiresInDays: safeExpiresInDays },
        });
    },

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
