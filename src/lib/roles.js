const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

const normalizeRoleName = (value) => {
    if (typeof value !== "string") return "";
    const trimmed = value.trim().toUpperCase();
    if (!trimmed) return "";
    return trimmed.replace(/^ROLE_/, "");
};

const addRole = (roleSet, raw) => {
    if (typeof raw !== "string") return;
    const chunks = raw.split(/[\s,]+/).filter(Boolean);
    for (const chunk of chunks) {
        const normalized = normalizeRoleName(chunk);
        if (normalized) roleSet.add(normalized);
    }
};

const collectRoles = (roleSet, value) => {
    if (!value) return;

    if (typeof value === "string") {
        addRole(roleSet, value);
        return;
    }

    if (Array.isArray(value)) {
        for (const item of value) {
            if (typeof item === "string") {
                addRole(roleSet, item);
            } else if (isObject(item)) {
                addRole(roleSet, item.role);
                addRole(roleSet, item.authority);
                addRole(roleSet, item.name);
                addRole(roleSet, item.value);
            }
        }
        return;
    }

    if (isObject(value)) {
        addRole(roleSet, value.role);
        addRole(roleSet, value.authority);
        collectRoles(roleSet, value.roles);
        collectRoles(roleSet, value.authorities);
    }
};

const decodeBase64Url = (value) => {
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4 || 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
    if (typeof TextDecoder !== "undefined") {
        return new TextDecoder().decode(bytes);
    }
    return String.fromCharCode(...bytes);
};

export const decodeJwtPayload = (token) => {
    if (typeof token !== "string" || !token.includes(".")) return null;
    const parts = token.split(".");
    if (parts.length < 2 || !parts[1]) return null;
    try {
        const payloadText = decodeBase64Url(parts[1]);
        return JSON.parse(payloadText);
    } catch {
        return null;
    }
};

export const getUserRoles = (user, token) => {
    const roleSet = new Set();
    const safeUser = isObject(user) ? user : {};
    const claims = decodeJwtPayload(token);

    collectRoles(roleSet, safeUser.role);
    collectRoles(roleSet, safeUser.roles);
    collectRoles(roleSet, safeUser.authority);
    collectRoles(roleSet, safeUser.authorities);

    if (isObject(claims)) {
        collectRoles(roleSet, claims.role);
        collectRoles(roleSet, claims.roles);
        collectRoles(roleSet, claims.authority);
        collectRoles(roleSet, claims.authorities);
        collectRoles(roleSet, claims.scope);
        collectRoles(roleSet, claims.scp);
    }

    return [...roleSet];
};

export const hasRole = (user, token, expectedRole) => {
    const normalizedTarget = normalizeRoleName(expectedRole);
    if (!normalizedTarget) return false;
    return getUserRoles(user, token).includes(normalizedTarget);
};

export const isAdmin = (user, token) => hasRole(user, token, "ADMIN");

export const getRoleForUi = (user, token, fallbackRole = "") => {
    const roles = getUserRoles(user, token);
    if (roles.includes("ADMIN")) return "admin";
    if (roles.length > 0) return roles[0].toLowerCase();

    const normalizedFallback = normalizeRoleName(fallbackRole);
    return normalizedFallback ? normalizedFallback.toLowerCase() : "";
};

