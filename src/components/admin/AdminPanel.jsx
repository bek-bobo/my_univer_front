import { useState, useEffect } from "react";
import { ADMIN_NAV } from "./adminNav.js";
import { AdminDashboard } from "./AdminDashboard.jsx";
import { AdminBookings } from "./AdminBookings.jsx";
import { AdminUsers } from "./AdminUsers.jsx";
import { AdminGroups } from "./AdminGroups.jsx";
import { AdminPlaces } from "./AdminPlaces.jsx";
import { AdminVideos } from "./AdminVideos.jsx";

export function AdminPanel({ onLogout, theme, toggleTheme }) {
    const [tab, setTab] = useState("dashboard");
    const [open, setOpen] = useState(window.innerWidth > 768);
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth <= 768;
            setIsMobile(mobile);
            if (!mobile) setOpen(true);
            else setOpen(false);
        };
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const content = {
        dashboard: <AdminDashboard />,
        bookings: <AdminBookings />,
        users: <AdminUsers />,
        groups: <AdminGroups />,
        places: <AdminPlaces />,
        videos: <AdminVideos />,
    };

    const handleTabClick = (id) => {
        setTab(id);
        if (isMobile) {
            setOpen(false); // Close sidebar on mobile after selecting tab
        }
    };

    return (
        <div className="admin-panel-container">
            {/* Mobile Overlay */}
            <div className={`admin-overlay ${isMobile && open ? "open" : ""}`} onClick={() => setOpen(false)} />

            <div className={`admin-sidebar ${open ? "open" : "closed"}`}>
                <div style={{ padding: "15px 11px", borderBottom: "1px solid var(--border-dim)", display: "flex", alignItems: "center", gap: 9 }}>
                    <div style={{ width: 33, height: 33, borderRadius: 10, background: "linear-gradient(135deg,#22c55e,#16a34a)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0, boxShadow: "0 4px 14px #22c55e44" }}>🎓</div>
                    {open && (
                        <div>
                            <div style={{ color: "var(--text-main)", fontWeight: 900, fontSize: 12 }}>UniSpace</div>
                            <div style={{ color: "var(--text-dim)", fontSize: 9 }}>Admin Panel</div>
                        </div>
                    )}
                </div>
                <nav style={{ padding: "9px 6px", flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                    {ADMIN_NAV.map((n) => (
                        <div key={n.id} className={`sidebar-item ${tab === n.id ? "active" : ""}`} onClick={() => handleTabClick(n.id)} title={!open ? n.label : ""}>
                            <span style={{ fontSize: 16, flexShrink: 0 }}>{n.icon}</span>
                            {open && <span>{n.label}</span>}
                            {open && tab === n.id && <div style={{ marginLeft: "auto", width: 5, height: 5, borderRadius: "50%", background: "var(--text-accent)", animation: "pulse-dot 2s infinite" }} />}
                        </div>
                    ))}
                </nav>
                <div style={{ padding: "9px 6px", borderTop: "1px solid var(--border-dim)", display: "flex", flexDirection: "column", gap: 2 }}>
                    {!isMobile && (
                        <div className="sidebar-item" onClick={() => setOpen((s) => !s)} title="Toggle">
                            <span style={{ fontSize: 16 }}>{open ? "◀" : "▶"}</span>
                            {open && <span style={{ fontSize: 12 }}>Yig'ish</span>}
                        </div>
                    )}
                    <div className="sidebar-item" onClick={onLogout} title="Chiqish">
                        <span style={{ fontSize: 16 }}>🚪</span>
                        {open && <span style={{ fontSize: 12 }}>Chiqish</span>}
                    </div>
                </div>
            </div>

            <div className="admin-main">
                <div className="admin-header">
                    <div style={{ display: "flex", alignItems: "center" }}>
                        <button className="mobile-menu-btn" onClick={() => setOpen(true)}>☰</button>
                        <div>
                            <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 16, letterSpacing: "-0.02em" }}>{ADMIN_NAV.find((n) => n.id === tab)?.label}</div>
                            <div style={{ color: "var(--text-dim)", fontSize: 10, marginTop: 1 }}>{new Date().toLocaleDateString("uz-UZ", { weekday: "long", month: "short", day: "numeric" })}</div>
                        </div>
                    </div>
                    <div className="admin-header-right">
                        {/* Theme Toggle */}
                        <button
                            onClick={toggleTheme}
                            style={{
                                background: "var(--bg-input)", border: "1px solid var(--border-main)",
                                borderRadius: 9, width: 33, height: 33,
                                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                                fontSize: 14, color: "var(--text-accent)", transition: "all .2s",
                                marginRight: "5px"
                            }}
                            title={theme === "dark" ? "Day Mode" : "Night Mode"}
                        >
                            {theme === "dark" ? "☀️" : "🌙"}
                        </button>

                        <div style={{ position: "relative", cursor: "pointer", marginRight: "5px" }}>
                            <div style={{ width: 33, height: 33, borderRadius: 9, background: "var(--bg-input)", border: "1px solid var(--border-main)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: "var(--text-dim)" }}>🔔</div>
                            <div style={{ position: "absolute", top: -3, right: -3, width: 13, height: 13, borderRadius: "50%", background: "#ef4444", border: "2px solid var(--bg-card)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 7, color: "white", fontWeight: 800 }}>2</div>
                        </div>

                        {isMobile && (
                            <div onClick={onLogout} style={{ width: 33, height: 33, borderRadius: 9, background: "var(--bg-input)", border: "1px solid #ef444433", color: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, cursor: "pointer", marginRight: "5px" }} title="Chiqish">
                                🚪
                            </div>
                        )}

                        <div className="admin-profile-badge" style={{ display: "flex", alignItems: "center", gap: 7, background: "var(--bg-input)", border: "1px solid var(--border-main)", borderRadius: 10, padding: "5px 10px 5px 7px" }}>
                            <div style={{ width: 26, height: 26, borderRadius: 7, background: "linear-gradient(135deg,#22c55e,#16a34a)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>🛡️</div>
                            <div>
                                <div style={{ color: "var(--text-main)", fontSize: 11, fontWeight: 700 }}>Admin</div>
                                <div style={{ color: "var(--text-dim)", fontSize: 9 }}>admin@uni.uz</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>{content[tab]}</div>
            </div>
        </div>
    );
}
