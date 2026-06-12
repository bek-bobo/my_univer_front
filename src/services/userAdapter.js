const DASH = "—";

const safeString = (value) => (typeof value === "string" ? value.trim() : "");

const toNumber = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
};

export const normalizeUserRole = (value) => {
    const role = safeString(value).toUpperCase();
    if (!role) return "USER";
    return role.replace(/^ROLE_/, "");
};

const resolveDisplayName = (dto) => {
    const name = safeString(dto?.name);
    const surname = safeString(dto?.surname);
    const fullName = safeString(dto?.fullName);
    const username = safeString(dto?.username);
    const email = safeString(dto?.email);

    if (name && surname) return `${name} ${surname}`;
    if (fullName) return fullName;
    if (username) return username;
    if (name) return name;
    if (surname) return surname;
    if (email) return email;
    return "Unknown user";
};

const resolveGroupName = (dto) => {
    const flatGroup = safeString(dto?.groupName);
    if (flatGroup) return flatGroup;

    const nestedGroup = safeString(dto?.group?.name);
    if (nestedGroup) return nestedGroup;

    return DASH;
};

const resolveBookingsCount = (dto) => {
    const direct = toNumber(dto?.bookingsCount ?? dto?.bookingCount);
    if (direct !== null) return direct;

    if (Array.isArray(dto?.bookings)) return dto.bookings.length;
    return 0;
};

const formatJoinedDate = (value) => {
    const raw = safeString(value);
    if (!raw) return DASH;

    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return DASH;
    return parsed.toISOString().slice(0, 10);
};

const pickAvatar = (displayName, dto) => {
    const avatar = safeString(dto?.avatar);
    if (avatar) return avatar;

    const initial = displayName.trim().charAt(0).toUpperCase();
    return initial || "U";
};

export const backendUserToAdminUser = (dto, index = 0) => {
    const displayName = resolveDisplayName(dto);
    const name = safeString(dto?.name);
    const surname = safeString(dto?.surname);
    const email = safeString(dto?.email) || DASH;
    const role = normalizeUserRole(dto?.role ?? dto?.authority ?? dto?.authorities?.[0]);
    const group = resolveGroupName(dto);
    const bookings = resolveBookingsCount(dto);
    const joined = formatJoinedDate(dto?.createdAt ?? dto?.joinedAt);

    return {
        id: dto?.id ?? dto?.userId ?? `user-${index + 1}`,
        name: displayName,
        firstName: name,
        surname,
        email,
        role,
        group,
        bookings,
        joined,
        avatar: pickAvatar(displayName, dto),
    };
};

