import { ZONES } from "../data/zones.js";

const DEFAULT_ZONE_COLORS = {
    1: { color: "#f59e0b", accent: "#d97706" },
    2: { color: "#22c55e", accent: "#16a34a" },
    3: { color: "#3b82f6", accent: "#1d4ed8" },
};

const toNumber = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
};

const parseZoneFromString = (value) => {
    if (!value || typeof value !== "string") return null;
    const lower = value.toLowerCase();
    const digit = lower.match(/\d+/)?.[0];
    if (digit) return toNumber(digit);
    if (lower.includes("eco")) return 1;
    if (lower.includes("food") || lower.includes("main hall") || lower.includes("building b") || lower.includes("building d")) return 2;
    if (lower.includes("pool") || lower.includes("swim")) return 3;
    return null;
};

const inferZoneId = (dto) => {
    const direct =
        toNumber(dto?.zone) ??
        toNumber(dto?.zoneId) ??
        toNumber(dto?.zoneNumber) ??
        parseZoneFromString(dto?.zoneName);
    if (direct && ZONES[direct]) return direct;
    if (direct && direct > 0) return ((direct - 1) % 3) + 1;
    return 1;
};

const parseCoordinates = (dto) => {
    const fromDirect = {
        x: toNumber(dto?.x ?? dto?.coordinateX),
        y: toNumber(dto?.y ?? dto?.coordinateY),
    };
    if (fromDirect.x !== null && fromDirect.y !== null) return fromDirect;

    const c = dto?.coordinates ?? dto?.coordinate ?? dto?.location ?? null;
    if (Array.isArray(c) && c.length >= 2) {
        const x = toNumber(c[0]);
        const y = toNumber(c[1]);
        if (x !== null && y !== null) return { x, y };
    }

    if (typeof c === "string") {
        const parts = c.split(/[,\s]+/).filter(Boolean);
        if (parts.length >= 2) {
            const x = toNumber(parts[0]);
            const y = toNumber(parts[1]);
            if (x !== null && y !== null) return { x, y };
        }
    }

    if (c && typeof c === "object") {
        const x = toNumber(c.x ?? c.lng ?? c.lon ?? c.longitude ?? c?.point?.x);
        const y = toNumber(c.y ?? c.lat ?? c.latitude ?? c?.point?.y);
        if (x !== null && y !== null) return { x, y };
    }

    return null;
};

const autoCoordinates = (zone, index) => {
    const cols = 5;
    const row = Math.floor(index / cols);
    const col = index % cols;
    const baseX = zone === 1 ? 18 : zone === 2 ? 20 : 14;
    const baseY = zone === 1 ? 24 : zone === 2 ? 18 : 22;
    return { x: baseX + col * 14, y: baseY + row * 13 };
};

export const backendPlaceToUiPlace = (dto, index = 0) => {
    const zone = inferZoneId(dto);
    const coords = parseCoordinates(dto) || autoCoordinates(zone, index);

    const id = dto?.id ?? dto?.placeId ?? `place-${zone}-${index + 1}`;
    const number = dto?.number ?? dto?.placeNumber ?? dto?.code ?? `${index + 1}`;
    const name = dto?.name ?? dto?.title ?? `Place ${number}`;
    const group = dto?.groupName ?? dto?.zoneName ?? `Zone ${zone}`;
    const capacity = toNumber(dto?.capacity ?? dto?.seatCount ?? dto?.maxCapacity) ?? 4;

    return {
        id,
        name,
        group,
        capacity,
        x: coords.x,
        y: coords.y,
        marker: dto?.marker || "poi",
        face: dto?.face || "n",
        zone,
        zoneName: dto?.zoneName || `Zone ${zone}`,
        number,
    };
};

const buildZoneSkeleton = (zoneId) => {
    const template = ZONES[zoneId];
    if (template) return { ...template, places: [] };
    const palette = DEFAULT_ZONE_COLORS[zoneId] || { color: "#64748b", accent: "#475569" };
    return {
        label: `Zone ${zoneId}`,
        subtitle: "Backend zone",
        color: palette.color,
        accent: palette.accent,
        places: [],
    };
};

export const placesToUiZones = (placeDtos = []) => {
    const zones = {};

    for (const key of Object.keys(ZONES)) {
        zones[key] = buildZoneSkeleton(Number(key));
    }

    placeDtos.forEach((dto, idx) => {
        const place = backendPlaceToUiPlace(dto, idx);
        const zoneKey = String(place.zone);
        if (!zones[zoneKey]) zones[zoneKey] = buildZoneSkeleton(place.zone);
        zones[zoneKey].places.push(place);
    });

    return zones;
};

export const normalizePlacesPage = (pageData, fallbackPage = 0, fallbackSize = 20) => {
    const content = Array.isArray(pageData?.content) ? pageData.content : [];
    const page = toNumber(pageData?.page) ?? fallbackPage;
    const size = toNumber(pageData?.size) ?? fallbackSize;
    const totalElements = toNumber(pageData?.totalElements) ?? content.length;
    const totalPages = toNumber(pageData?.totalPages) ?? Math.max(1, Math.ceil(totalElements / Math.max(1, size)));
    const first = typeof pageData?.first === "boolean" ? pageData.first : page <= 0;
    const last = typeof pageData?.last === "boolean" ? pageData.last : page >= totalPages - 1;
    const sort = Array.isArray(pageData?.sort) ? pageData.sort : [];

    return {
        content,
        page,
        size,
        totalElements,
        totalPages,
        first,
        last,
        sort,
    };
};
