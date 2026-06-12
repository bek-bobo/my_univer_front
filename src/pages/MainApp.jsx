import { useEffect, useMemo, useState } from "react";
import { ZONES } from "../data/zones.js";
import { INIT_BOOKED } from "../data/mockData.js";
import { USE_MOCK } from "../config/constants.js";
import { api } from "../services/api.js";
import { placesToUiZones } from "../services/placeAdapter.js";
import { useRealtimeBookingsWS } from "../hooks/useRealtimeBookingsWS.js";
import { ZoneMap } from "../components/map/ZoneMap.jsx";
import { BookingModal } from "../components/booking/BookingModal.jsx";
import { GroupPostsModal } from "../components/booking/GroupPostsModal.jsx";
import { SideDrawer } from "../components/common/SideDrawer.jsx";
import { StatusBadge } from "../components/common/StatusBadge.jsx";

const PAGE_SIZE = 20;
const EMPTY_PAGE = {
    content: [],
    page: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 1,
    first: true,
    last: true,
    sort: [],
};

export function MainApp({ userName, userId, userAvatar, userEmail, onLogout, onProfileUpdate, theme, toggleTheme }) {
    const [zone, setZone] = useState(1);
    const [selected, setSel] = useState(null);
    const [modal, setModal] = useState(false);
    const [booked, setBooked] = useState(new Set(USE_MOCK ? INIT_BOOKED : []));
    const [myBrons, setMyBrons] = useState([]);
    const [groupModal, setGroupModal] = useState(null);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [displayName, setDisplayName] = useState(userName);
    const [displayAvatar, setDisplayAvatar] = useState(userAvatar || "U");

    const [placesPage, setPlacesPage] = useState(EMPTY_PAGE);
    const [placesLoading, setPlacesLoading] = useState(!USE_MOCK);
    const [placesError, setPlacesError] = useState("");

    const { wsStatus, sendBooking } = useRealtimeBookingsWS(userId, setBooked);
    const wsClr = { connected: "#22c55e", disconnected: "#64748b", error: "#ef4444" }[wsStatus];

    const zonesData = useMemo(() => (USE_MOCK ? ZONES : placesToUiZones(placesPage.content)), [placesPage.content]);
    const zoneEntries = useMemo(() => Object.entries(zonesData), [zonesData]);
    const currentZoneData = zonesData[zone] || zoneEntries[0]?.[1] || null;
    const currentZonePlaces = useMemo(() => currentZoneData?.places || [], [currentZoneData]);

    const allCount = USE_MOCK
        ? Object.values(ZONES).flatMap((z) => z.places).length
        : placesPage.totalElements || placesPage.content.length;

    const loadPlaces = async (targetPage = 0) => {
        if (USE_MOCK) return;
        setPlacesLoading(true);
        setPlacesError("");
        try {
            const pageData = await api.getPlaces({ page: targetPage, size: PAGE_SIZE });
            setPlacesPage(pageData);
        } catch (e) {
            setPlacesError(e?.message || "Joylarni yuklashda xatolik yuz berdi.");
            setPlacesPage(EMPTY_PAGE);
        } finally {
            setPlacesLoading(false);
        }
    };

    useEffect(() => {
        if (!USE_MOCK) {
            loadPlaces(0);
        }
    }, []);

    useEffect(() => {
        if (!currentZoneData && zoneEntries.length > 0) {
            setZone(Number(zoneEntries[0][0]));
        }
    }, [currentZoneData, zoneEntries]);

    useEffect(() => {
        if (!selected) return;
        if (!currentZonePlaces.some((p) => p.id === selected.id)) {
            setSel(null);
        }
    }, [currentZonePlaces, selected]);

    const handleBook = (place) => {
        setBooked((prev) => new Set([...prev, place.id]));
        setMyBrons((prev) => [{ ...place, zone: place.zone ?? zone, ts: new Date().toLocaleString() }, ...prev]);
        setSel(null);
    };

    const handleBookRequest = async (placeId) => {
        await sendBooking(placeId);
    };

    const handleViewGroup = (place, zoneId) => {
        setGroupModal({ place, zone: zoneId ?? place.zone ?? zone });
    };

    /** ProfilePage dan yangilangan ismni qabul qiladi */
    const handleProfileUpdate = ({ name, avatar }) => {
        if (name) setDisplayName(name);
        if (avatar) setDisplayAvatar(avatar);
        onProfileUpdate?.({ name, avatar });
    };

    return (
        <div style={{ minHeight: "100vh", background: "var(--bg-app)", fontFamily: "Outfit", color: "var(--text-main)", transition: "background .3s, color .3s" }}>
            <div style={{ padding: "11px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border-dim)", background: "var(--bg-header)", backdropFilter: "blur(10px)", position: "sticky", top: 0, zIndex: 100 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 10, background: "linear-gradient(135deg,#22c55e,#16a34a)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, color: "white", boxShadow: "0 4px 14px #22c55e44" }}>US</div>
                    <div>
                        <div style={{ color: "var(--text-main)", fontWeight: 900, fontSize: 14 }}>UniSpace</div>
                        <div style={{ color: "var(--text-dim)", fontSize: 9 }}>Place Booking</div>
                    </div>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <button
                        onClick={toggleTheme}
                        style={{
                            background: "var(--bg-input)", border: "1px solid var(--border-main)",
                            borderRadius: 9, width: 34, height: 34,
                            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: 15, color: "var(--text-accent)", transition: "all .2s"
                        }}
                        title={theme === "dark" ? "Day Mode" : "Night Mode"}
                    >
                        {theme === "dark" ? "D" : "N"}
                    </button>

                    <div title={wsStatus === "connected" ? "Jonli bron kanali ulangan" : "Ulanmoqda..."} style={{ display: "flex", alignItems: "center", gap: 7, background: "var(--bg-input)", border: "1px solid var(--border-main)", borderRadius: 9, padding: "5px 10px", height: 34 }}>
                        {wsStatus === "connected" ? <span className="live-feed-dot" /> : <div style={{ width: 7, height: 7, borderRadius: "50%", background: wsClr }} />}
                        <span style={{ color: wsStatus === "connected" ? "var(--text-accent)" : "#64748b", fontSize: 11, fontWeight: 700 }}>Jonli</span>
                    </div>

                    <button
                        id="hamburger-btn"
                        onClick={() => setDrawerOpen(true)}
                        title="Menyu"
                        style={{
                            background: "var(--bg-input)", border: "1px solid var(--border-main)",
                            borderRadius: 10, padding: "7px 11px", height: 34,
                            cursor: "pointer", display: "flex", flexDirection: "column",
                            gap: 4, alignItems: "center", justifyContent: "center",
                            transition: "all .2s",
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--text-accent)"; e.currentTarget.style.background = "var(--bg-header)"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border-main)"; e.currentTarget.style.background = "var(--bg-input)"; }}
                    >
                        {[0, 1, 2].map((i) => (
                            <div key={i} style={{ width: 18, height: 2, borderRadius: 2, background: "var(--text-accent)" }} />
                        ))}
                    </button>
                </div>
            </div>

            <div style={{ maxWidth: 940, margin: "0 auto", padding: "18px 14px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 18 }}>
                    {[ 
                        { label: "Jami", value: allCount, icon: "#", color: "#3b82f6" },
                        { label: "Bo'sh", value: Math.max(0, allCount - booked.size), icon: "O", color: "#22c55e" },
                        { label: "Band", value: booked.size, icon: "X", color: "#ef4444" },
                    ].map((s) => (
                        <div key={s.label} style={{ background: "var(--bg-card)", border: `1px solid ${s.color}22`, borderRadius: 13, padding: "13px 15px", boxShadow: "var(--shadow-main)" }}>
                            <div style={{ fontSize: 17, marginBottom: 4 }}>{s.icon}</div>
                            <div style={{ color: s.color, fontWeight: 900, fontSize: 22 }}>{s.value}</div>
                            <div style={{ color: "var(--text-dim)", fontSize: 11, marginTop: 1 }}>{s.label}</div>
                        </div>
                    ))}
                </div>

                <>
                    <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto", paddingBottom: 5 }}>
                        {zoneEntries.map(([z, d]) => (
                            <button
                                key={z}
                                onClick={() => {
                                    setZone(Number(z));
                                    setSel(null);
                                }}
                                style={{
                                    flex: 1,
                                    padding: "9px 11px",
                                    borderRadius: 12,
                                    fontFamily: "Outfit",
                                    border: `2px solid ${Number(z) === zone ? d.color : "var(--border-main)"}`,
                                    background: Number(z) === zone ? d.color + "18" : "var(--bg-card)",
                                    color: Number(z) === zone ? d.color : "var(--text-dim)",
                                    fontWeight: 800,
                                    fontSize: 12,
                                    cursor: "pointer",
                                    transition: "all .2s",
                                    textAlign: "left",
                                    minWidth: 100,
                                    boxShadow: Number(z) === zone ? `0 4px 18px ${d.color}22` : "none",
                                }}
                            >
                                <div>{d.label}</div>
                                <div style={{ fontSize: 9, fontWeight: 500, marginTop: 1, opacity: 0.7 }}>{d.subtitle}</div>
                            </button>
                        ))}
                    </div>

                    {!USE_MOCK && placesLoading && (
                        <div style={{ marginBottom: 12, background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 12, padding: "16px 14px", color: "var(--text-dim)", fontSize: 12 }}>
                            Joylar yuklanmoqda...
                        </div>
                    )}

                    {!USE_MOCK && !placesLoading && placesError && (
                        <div style={{ marginBottom: 12, background: "#ef444411", border: "1px solid #ef444433", borderRadius: 12, padding: "14px", color: "#ef4444", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                            <span>{placesError}</span>
                            <button
                                onClick={() => loadPlaces(placesPage.page)}
                                style={{ border: "1px solid #ef444466", background: "transparent", color: "#ef4444", borderRadius: 8, padding: "5px 9px", cursor: "pointer", fontFamily: "Outfit", fontSize: 11 }}
                            >
                                Qayta urinish
                            </button>
                        </div>
                    )}

                    {!USE_MOCK && !placesLoading && !placesError && placesPage.content.length === 0 && (
                        <div style={{ marginBottom: 12, background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 12, padding: "16px 14px", color: "var(--text-dim)", fontSize: 12 }}>
                            Backenddan joylar topilmadi.
                        </div>
                    )}

                    <ZoneMap
                        zone={zone}
                        zoneData={currentZoneData}
                        selected={selected}
                        booked={booked}
                        onSelect={(p) => { setSel(p); setModal(true); }}
                        onViewGroup={(p) => handleViewGroup(p, zone)}
                    />

                    <div style={{ marginTop: 16 }}>
                        <div style={{ color: "var(--text-dim)", fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", marginBottom: 8, textTransform: "uppercase" }}>
                            {currentZoneData?.label || `Zone ${zone}`} - barcha joylar
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(132px,1fr))", gap: 6 }}>
                            {currentZonePlaces.map((p) => {
                                const isB = booked.has(p.id);
                                const isS = selected?.id === p.id;
                                const zd = currentZoneData || { color: "#64748b" };
                                return (
                                    <div
                                        key={p.id}
                                        className="place-card"
                                        data-booked={isB}
                                        onClick={() => {
                                            if (isB) { handleViewGroup(p, zone); }
                                            else { setSel(p); setModal(true); }
                                        }}
                                        style={{
                                            border: `1.5px solid ${isB ? "#ef444422" : isS ? zd.color + "55" : zd.color + "18"}`,
                                            cursor: "pointer",
                                            background: isS ? zd.color + "08" : "var(--bg-card)",
                                            padding: "11px 12px",
                                        }}
                                    >
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
                                            <span style={{ fontSize: 13, color: isB ? "#ef4444" : isS ? "#f59e0b" : "#22c55e" }}>o</span>
                                            <StatusBadge status={isB ? "booked" : "free"} />
                                        </div>
                                        <div style={{ color: isB ? "var(--text-dim)" : "var(--text-main)", fontWeight: 700, fontSize: 10.5, marginBottom: 2, lineHeight: 1.25 }}>{p.name}</div>
                                        <div style={{ color: "var(--text-dim)", fontSize: 9 }}>
                                            {p.group} - {p.capacity}p
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {!USE_MOCK && (
                        <div style={{ marginTop: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 10, padding: "8px 10px" }}>
                            <button
                                onClick={() => loadPlaces(Math.max(0, placesPage.page - 1))}
                                disabled={placesLoading || placesPage.first}
                                style={{
                                    border: "1px solid var(--border-main)",
                                    background: placesLoading || placesPage.first ? "var(--bg-input)" : "transparent",
                                    color: placesLoading || placesPage.first ? "var(--text-dim)" : "var(--text-main)",
                                    borderRadius: 8,
                                    padding: "6px 10px",
                                    cursor: placesLoading || placesPage.first ? "not-allowed" : "pointer",
                                    fontFamily: "Outfit",
                                    fontSize: 11,
                                }}
                            >
                                Oldingi
                            </button>
                            <div style={{ color: "var(--text-dim)", fontSize: 11 }}>
                                Sahifa {placesPage.page + 1} / {Math.max(1, placesPage.totalPages)}
                            </div>
                            <button
                                onClick={() => loadPlaces(placesPage.page + 1)}
                                disabled={placesLoading || placesPage.last}
                                style={{
                                    border: "1px solid var(--border-main)",
                                    background: placesLoading || placesPage.last ? "var(--bg-input)" : "transparent",
                                    color: placesLoading || placesPage.last ? "var(--text-dim)" : "var(--text-main)",
                                    borderRadius: 8,
                                    padding: "6px 10px",
                                    cursor: placesLoading || placesPage.last ? "not-allowed" : "pointer",
                                    fontFamily: "Outfit",
                                    fontSize: 11,
                                }}
                            >
                                Keyingi
                            </button>
                        </div>
                    )}
                </>
            </div>

            {modal && selected && (
                <BookingModal
                    place={selected}
                    zone={zone}
                    userName={displayName}
                    onClose={() => {
                        setModal(false);
                        setSel(null);
                    }}
                    onBook={handleBook}
                    onBookRequest={handleBookRequest}
                />
            )}
            {groupModal && <GroupPostsModal place={groupModal.place} zone={groupModal.zone} onClose={() => setGroupModal(null)} />}
            <SideDrawer
                isOpen={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                myBrons={myBrons}
                userName={displayName}
                userEmail={userEmail}
                userAvatar={displayAvatar}
                onLogout={onLogout}
                onProfileUpdate={handleProfileUpdate}
            />
        </div>
    );
}
