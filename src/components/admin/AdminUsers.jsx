import { useCallback, useEffect, useMemo, useState } from "react";
import { USE_MOCK } from "../../config/constants.js";
import { MOCK_USERS } from "../../data/mockData.js";
import { api, ApiError } from "../../services/api.js";
import { backendUserToAdminUser, normalizeUserRole } from "../../services/userAdapter.js";
import { StatusBadge } from "../common/StatusBadge.jsx";

const mapMockUser = (user, index) =>
    backendUserToAdminUser(
        {
            id: user.id,
            name: user.name,
            email: user.email,
            groupName: user.group,
            role: user.role,
            bookingsCount: user.bookings,
            joinedAt: user.joined,
            avatar: user.avatar,
        },
        index
    );

const formatUsersError = (error) => {
    if (!(error instanceof ApiError)) return error?.message || "Foydalanuvchilar ro'yxatini yuklab bo'lmadi.";
    if (error.status === 401) return "Sessiya tugagan. Qayta kiring.";
    if (error.status === 403) return "Sizda foydalanuvchilar ro'yxatini ko'rish uchun ruxsat yo'q.";
    if (error.status === 404) return "Users endpoint topilmadi.";
    if (error.status === 500) return "Serverda xatolik yuz berdi. Keyinroq urinib ko'ring.";
    return error.message || "Foydalanuvchilar ro'yxatini yuklab bo'lmadi.";
};

const toRoleBadgeStatus = (role) => {
    const normalized = normalizeUserRole(role);
    if (normalized === "ADMIN") return "admin";
    if (normalized === "STUDENT") return "student";
    if (normalized === "USER") return "user";
    return normalized.toLowerCase();
};

export function AdminUsers() {
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(!USE_MOCK);
    const [error, setError] = useState("");
    const [users, setUsers] = useState(() => (USE_MOCK ? MOCK_USERS.map(mapMockUser) : []));

    const loadUsers = useCallback(async () => {
        if (USE_MOCK) {
            setUsers(MOCK_USERS.map(mapMockUser));
            setError("");
            setLoading(false);
            return;
        }

        setLoading(true);
        setError("");
        try {
            const list = await api.getUsers();
            setUsers(list.map((dto, idx) => backendUserToAdminUser(dto, idx)));
        } catch (e) {
            setUsers([]);
            setError(formatUsersError(e));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    const filteredUsers = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return users;

        return users.filter((u) => {
            const blob = [u.name, u.firstName, u.surname, u.email, u.group, u.role].join(" ").toLowerCase();
            return blob.includes(query);
        });
    }, [users, search]);

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <div style={{ position: "relative" }}>
                    <span style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", color: "var(--text-dim)", fontSize: 11, fontWeight: 700 }}>
                        Q
                    </span>
                    <input
                        style={{ background: "var(--bg-input)", border: "1.5px solid var(--border-main)", borderRadius: 9, padding: "8px 13px 8px 30px", color: "var(--text-main)", fontFamily: "Outfit", fontSize: 11, outline: "none", width: 190 }}
                        placeholder="Qidirish..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>
            <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 14, overflow: "hidden", boxShadow: "var(--shadow-main)" }}>
                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
                        <thead>
                            <tr style={{ background: "var(--bg-input)" }}>
                                {["Ism", "Email", "Guruh", "Bronlar", "Role"].map((h) => (
                                    <th key={h} style={{ padding: "8px 15px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading && (
                                <tr>
                                    <td colSpan={5} style={{ padding: "14px 15px", color: "var(--text-dim)", fontSize: 11 }}>
                                        Foydalanuvchilar yuklanmoqda...
                                    </td>
                                </tr>
                            )}

                            {!loading && error && (
                                <tr>
                                    <td colSpan={5} style={{ padding: "12px 15px", color: "#ef4444", fontSize: 11 }}>
                                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                                            <span>{error}</span>
                                            <button
                                                type="button"
                                                className="action-btn"
                                                onClick={loadUsers}
                                                style={{ borderColor: "#ef444455", color: "#ef4444", background: "transparent" }}
                                            >
                                                Qayta urinish
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            )}

                            {!loading && !error && filteredUsers.length === 0 && (
                                <tr>
                                    <td colSpan={5} style={{ padding: "14px 15px", color: "var(--text-dim)", fontSize: 11 }}>
                                        Foydalanuvchilar topilmadi.
                                    </td>
                                </tr>
                            )}

                            {!loading &&
                                !error &&
                                filteredUsers.map((u) => (
                                    <tr key={u.id} className="data-row">
                                        <td style={{ padding: "12px 15px" }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                                <div style={{ width: 30, height: 30, borderRadius: 8, background: "var(--bg-input)", border: "1px solid var(--text-accent)22", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "var(--text-main)" }}>
                                                    {u.avatar}
                                                </div>
                                                <div>
                                                    <div style={{ color: "var(--text-main)", fontWeight: 700, fontSize: 12 }}>{u.name}</div>
                                                    <div style={{ color: "var(--text-dim)", fontSize: 9 }}>Joined {u.joined}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td style={{ padding: "12px 15px", color: "var(--text-dim)", fontSize: 11 }}>{u.email}</td>
                                        <td style={{ padding: "12px 15px", color: "var(--text-dim)", fontSize: 11 }}>{u.group}</td>
                                        <td style={{ padding: "12px 15px" }}>
                                            <div style={{ width: 26, height: 26, borderRadius: 7, background: "var(--bg-input)", border: "1px solid var(--text-accent)22", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-accent)", fontWeight: 900, fontSize: 12 }}>
                                                {u.bookings}
                                            </div>
                                        </td>
                                        <td style={{ padding: "12px 15px" }}>
                                            <StatusBadge status={toRoleBadgeStatus(u.role)} />
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
