import { useState } from "react";
import { MOCK_USERS } from "../../data/mockData.js";
import { StatusBadge } from "../common/StatusBadge.jsx";

export function AdminUsers() {
    const [search, setSearch] = useState("");
    const data = MOCK_USERS.filter((u) => !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.includes(search));
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <div style={{ position: "relative" }}>
                    <span style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", color: "var(--text-dim)", fontSize: 13 }}>🔍</span>
                    <input style={{ background: "var(--bg-input)", border: "1.5px solid var(--border-main)", borderRadius: 9, padding: "8px 13px 8px 30px", color: "var(--text-main)", fontFamily: "Outfit", fontSize: 11, outline: "none", width: 190 }} placeholder="Qidirish…" value={search} onChange={(e) => setSearch(e.target.value)} />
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
                            {data.map((u) => (
                                <tr key={u.id} className="data-row">
                                    <td style={{ padding: "12px 15px" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                            <div style={{ width: 30, height: 30, borderRadius: 8, background: "var(--bg-input)", border: "1px solid var(--text-accent)22", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>{u.avatar}</div>
                                            <div>
                                                <div style={{ color: "var(--text-main)", fontWeight: 700, fontSize: 12 }}>{u.name}</div>
                                                <div style={{ color: "var(--text-dim)", fontSize: 9 }}>Joined {u.joined}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ padding: "12px 15px", color: "var(--text-dim)", fontSize: 11 }}>{u.email}</td>
                                    <td style={{ padding: "12px 15px", color: "var(--text-dim)", fontSize: 11 }}>{u.group}</td>
                                    <td style={{ padding: "12px 15px" }}>
                                        <div style={{ width: 26, height: 26, borderRadius: 7, background: "var(--bg-input)", border: "1px solid var(--text-accent)22", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-accent)", fontWeight: 900, fontSize: 12 }}>{u.bookings}</div>
                                    </td>
                                    <td style={{ padding: "12px 15px" }}>
                                        <StatusBadge status={u.role} />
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
