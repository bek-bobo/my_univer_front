import { ZONES } from "../../data/zones.js";
import { INIT_BOOKED, MOCK_BOOKINGS_ADMIN, MOCK_USERS } from "../../data/mockData.js";
import { StatusBadge } from "../common/StatusBadge.jsx";

export function AdminDashboard() {
    const allP = Object.values(ZONES).flatMap((z) => z.places);
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 11 }}>
                {[
                    { icon: "📍", label: "Jami Joylar", value: allP.length, sub: "3 zone", color: "#22c55e" },
                    { icon: "📋", label: "Aktiv Bronlar", value: MOCK_BOOKINGS_ADMIN.filter((b) => b.status === "active").length, sub: "bugun", color: "#3b82f6" },
                    { icon: "👥", label: "Studentlar", value: MOCK_USERS.filter((u) => u.role === "student").length, sub: "ro'yxatdan", color: "#f59e0b" },
                    { icon: "🔴", label: "Band Joylar", value: INIT_BOOKED.size, sub: "hozir", color: "#ef4444" },
                ].map((s, i) => (
                    <div key={s.label} style={{ background: "var(--bg-card)", border: `1px solid ${s.color}22`, borderRadius: 15, padding: "17px 19px", animation: "fadeUp .4s ease both", animationDelay: `${i * 0.06}s`, boxShadow: "var(--shadow-main)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <div>
                                <div style={{ color: "var(--text-dim)", fontSize: 10, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 7 }}>{s.label}</div>
                                <div style={{ color: "var(--text-main)", fontWeight: 900, fontSize: 26 }}>{s.value}</div>
                                <div style={{ color: "var(--text-dim)", fontSize: 10, marginTop: 4 }}>{s.sub}</div>
                            </div>
                            <div style={{ width: 40, height: 40, borderRadius: 11, background: `linear-gradient(135deg,${s.color},${s.color}99)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, boxShadow: `0 4px 14px ${s.color}44` }}>{s.icon}</div>
                        </div>
                        <div style={{ marginTop: 11, height: 3, background: "var(--bg-input)", borderRadius: 2 }}>
                            <div style={{ height: "100%", width: `${Math.min(100, s.value * 4)}%`, background: `linear-gradient(90deg,${s.color},${s.color}88)`, borderRadius: 2 }} />
                        </div>
                    </div>
                ))}
            </div>

            <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 15, overflow: "hidden", boxShadow: "var(--shadow-main)" }}>
                <div style={{ padding: "13px 17px", borderBottom: "1px solid var(--border-dim)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 14 }}>So'nggi Bronlar</div>
                    <StatusBadge status="active" />
                </div>
                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
                        <thead>
                            <tr style={{ background: "var(--bg-input)" }}>
                                {["User", "Joy", "Zone", "Sana", "Status"].map((h) => (
                                    <th key={h} style={{ padding: "8px 16px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {MOCK_BOOKINGS_ADMIN.slice(0, 5).map((b) => (
                                <tr key={b.id} className="data-row">
                                    <td style={{ padding: "11px 16px", color: "var(--text-main)", fontSize: 12, fontWeight: 600 }}>{b.user}</td>
                                    <td style={{ padding: "11px 16px", color: "var(--text-accent)", fontSize: 12 }}>{b.place}</td>
                                    <td style={{ padding: "11px 16px" }}>
                                        <StatusBadge status={`Zone ${b.zone}`} />
                                    </td>
                                    <td style={{ padding: "11px 16px", color: "var(--text-dim)", fontSize: 11 }}>{b.date}</td>
                                    <td style={{ padding: "11px 16px" }}>
                                        <StatusBadge status={b.status} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 11 }}>
                {Object.entries(ZONES).map(([z, zd]) => {
                    const total = zd.places.length;
                    const occ = zd.places.filter((p) => INIT_BOOKED.has(p.id)).length;
                    const pct = Math.round((occ / total) * 100);
                    return (
                        <div key={z} style={{ background: "var(--bg-card)", border: `1px solid ${zd.color}22`, borderRadius: 13, padding: "15px 17px", boxShadow: "var(--shadow-main)" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 11 }}>
                                <div>
                                    <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 13 }}>{zd.label}</div>
                                    <div style={{ color: "var(--text-dim)", fontSize: 10, marginTop: 1 }}>{total} joy</div>
                                </div>
                                <div style={{ fontWeight: 900, fontSize: 22, color: zd.color }}>
                                    {pct}
                                    <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-dim)" }}>%</span>
                                </div>
                            </div>
                            <div style={{ height: 5, background: "var(--bg-input)", borderRadius: 3 }}>
                                <div style={{ height: "100%", width: `${pct}%`, background: `linear-gradient(90deg,${zd.color},${zd.color}88)`, borderRadius: 3 }} />
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                                <span style={{ fontSize: 9, color: "var(--text-dim)" }}>🔴 {occ} band</span>
                                <span style={{ fontSize: 9, color: "var(--text-dim)" }}>🟢 {total - occ} bo'sh</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
