import { useState } from "react";
import { MOCK_BOOKINGS_ADMIN } from "../../data/mockData.js";
import { StatusBadge } from "../common/StatusBadge.jsx";

export function AdminBookings() {
    const [filter, setFilter] = useState("all");
    const [search, setSearch] = useState("");
    const data = MOCK_BOOKINGS_ADMIN.filter((b) => {
        const mf = filter === "all" || b.status === filter;
        const ms = !search || b.user.toLowerCase().includes(search.toLowerCase()) || b.place.toLowerCase().includes(search.toLowerCase());
        return mf && ms;
    });
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    {["all", "active", "pending", "completed", "cancelled"].map((f) => (
                        <button key={f} onClick={() => setFilter(f)} style={{ padding: "7px 13px", borderRadius: 9, border: "none", fontFamily: "Outfit", background: filter === f ? "var(--text-accent)" : "var(--bg-input)", color: filter === f ? "white" : "var(--text-dim)", fontWeight: 700, fontSize: 11, cursor: "pointer", transition: "all .18s", boxShadow: filter === f ? "0 4px 14px #22c55e44" : "none" }}>
                            {f}
                        </button>
                    ))}
                </div>
                <div style={{ position: "relative" }}>
                    <span style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", color: "var(--text-dim)", fontSize: 13 }}>🔍</span>
                    <input style={{ background: "var(--bg-input)", border: "1.5px solid var(--border-main)", borderRadius: 9, padding: "8px 13px 8px 30px", color: "var(--text-main)", fontFamily: "Outfit", fontSize: 11, outline: "none", width: 190 }} placeholder="Qidirish…" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
            </div>
            <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 14, overflow: "hidden", boxShadow: "var(--shadow-main)" }}>
                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600 }}>
                        <thead>
                            <tr style={{ background: "var(--bg-input)" }}>
                                {["#", "User", "Joy", "Zone", "Sana", "Status"].map((h) => (
                                    <th key={h} style={{ padding: "8px 15px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {data.length === 0 && (
                                <tr>
                                    <td colSpan={6} style={{ padding: "34px", textAlign: "center", color: "var(--text-dim)", fontSize: 12 }}>
                                        Bron topilmadi
                                    </td>
                                </tr>
                            )}
                            {data.map((b) => (
                                <tr key={b.id} className="data-row">
                                    <td style={{ padding: "11px 15px", color: "var(--text-dim)", fontSize: 10 }}>#{b.id}</td>
                                    <td style={{ padding: "11px 15px", color: "var(--text-main)", fontSize: 12, fontWeight: 600 }}>{b.user}</td>
                                    <td style={{ padding: "11px 15px", color: "var(--text-accent)", fontSize: 12 }}>{b.place}</td>
                                    <td style={{ padding: "11px 15px" }}>
                                        <StatusBadge status={`Zone ${b.zone}`} />
                                    </td>
                                    <td style={{ padding: "11px 15px", color: "var(--text-dim)", fontSize: 11 }}>{b.date}</td>
                                    <td style={{ padding: "11px 15px" }}>
                                        <StatusBadge status={b.status} />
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
