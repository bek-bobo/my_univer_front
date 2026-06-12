import { useEffect, useMemo, useState } from "react";
import { api, ApiError } from "../../services/api.js";
import { backendPlaceToUiPlace } from "../../services/placeAdapter.js";
import { getAccessToken, getUser } from "../../lib/authStorage.js";
import { isAdmin } from "../../lib/roles.js";
import { StatusBadge } from "../common/StatusBadge.jsx";
import { ZoneMap } from "../map/ZoneMap.jsx";
import { ZONES } from "../../data/zones.js";

const PAGE_SIZE = 20;
const MAP_PAGE_SIZE = 100;
const MAX_MAP_PAGES = 30;
const MIN_MARKER_DISTANCE = 18;

const initialForm = {
    name: "",
    number: "",
    zoneName: "",
    capacity: "",
    x: "",
    y: "",
};

const toNumber = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
};

const toFixed2 = (value) => Number(value.toFixed(2));

const formatCrudError = (error) => {
    if (!(error instanceof ApiError)) return error?.message || "Xatolik yuz berdi.";
    if (error.status === 401) return "Sessiya tugagan. Qayta kiring.";
    if (error.status === 403) return "Sizda bu amal uchun ruxsat yo'q.";
    if (error.status === 404) return "Joy topilmadi.";
    if (error.status === 409) return error.message || "Konflikt mavjud.";
    if (error.status === 400) return error.message || "So'rovda xatolik mavjud.";
    if (error.status === 500) return "Serverda xatolik yuz berdi. Keyinroq urinib ko'ring.";
    return error.message || "Amalni bajarib bo'lmadi.";
};

const buildPayload = (form) => {
    const payload = {};
    if (form.name.trim()) payload.name = form.name.trim();
    const placeNumber = toNumber(form.number);
    if (placeNumber !== null) payload.number = placeNumber;
    else if (form.number.trim()) payload.number = form.number.trim();
    if (form.zoneName.trim()) payload.zoneName = form.zoneName.trim();

    const capacity = toNumber(form.capacity);
    if (capacity !== null) payload.capacity = capacity;

    const x = toNumber(form.x);
    const y = toNumber(form.y);
    if (x !== null && y !== null) payload.coordinates = { x, y };

    return payload;
};

export function AdminPlaces() {
    const user = getUser() || {};
    const canManage = isAdmin(user, getAccessToken());

    const [pageData, setPageData] = useState({
        content: [],
        page: 0,
        size: PAGE_SIZE,
        totalElements: 0,
        totalPages: 1,
        first: true,
        last: true,
        sort: [],
    });

    const [allPlacesForMap, setAllPlacesForMap] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [actionMsg, setActionMsg] = useState("");
    const [mapLoadNote, setMapLoadNote] = useState("");

    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);

    const [selectedZone, setSelectedZone] = useState(1);
    const [selectedCoordinates, setSelectedCoordinates] = useState(null);
    const [previewMarker, setPreviewMarker] = useState(null);
    const [collisionMessage, setCollisionMessage] = useState("");

    const zoneOptions = useMemo(
        () =>
            Object.entries(ZONES).map(([id, zone]) => ({
                id: Number(id),
                label: zone.label || `Zone ${id}`,
                color: zone.color || "#22c55e",
                accent: zone.accent || zone.color || "#16a34a",
            })),
        []
    );

    const currentZoneData = ZONES[selectedZone] || ZONES[1] || null;
    const selectedZoneLabel = currentZoneData?.label || `Zone ${selectedZone}`;

    const mappedPlaces = useMemo(
        () =>
            pageData.content.map((dto, idx) => ({
                raw: dto,
                ui: backendPlaceToUiPlace(dto, idx),
            })),
        [pageData.content]
    );

    const allMappedPlacesForMap = useMemo(
        () => allPlacesForMap.map((dto, idx) => backendPlaceToUiPlace(dto, idx)),
        [allPlacesForMap]
    );

    const zonePlacesForMap = useMemo(
        () => allMappedPlacesForMap.filter((place) => Number(place.zone) === Number(selectedZone)),
        [allMappedPlacesForMap, selectedZone]
    );

    const loadPlaces = async (targetPage = 0) => {
        setLoading(true);
        setError("");
        try {
            const next = await api.getPlaces({ page: targetPage, size: PAGE_SIZE });
            setPageData(next);
        } catch (e) {
            setError(e?.message || "Joylar ro'yxatini yuklab bo'lmadi.");
        } finally {
            setLoading(false);
        }
    };

    const loadAllPlacesForMap = async () => {
        try {
            const first = await api.getPlaces({ page: 0, size: MAP_PAGE_SIZE });
            const aggregated = Array.isArray(first?.content) ? [...first.content] : [];
            const totalPages = Math.max(1, Number(first?.totalPages) || 1);
            const pageLimit = Math.min(totalPages, MAX_MAP_PAGES);

            for (let page = 1; page < pageLimit; page += 1) {
                const next = await api.getPlaces({ page, size: MAP_PAGE_SIZE });
                if (Array.isArray(next?.content)) aggregated.push(...next.content);
            }

            setAllPlacesForMap(aggregated);
            setMapLoadNote(
                totalPages > MAX_MAP_PAGES
                    ? `Xaritada faqat dastlabki ${MAX_MAP_PAGES} sahifa joylari ko'rsatildi.`
                    : ""
            );
        } catch {
            setMapLoadNote("");
        }
    };

    useEffect(() => {
        loadPlaces(0);
        loadAllPlacesForMap();
    }, []);

    useEffect(() => {
        setForm((prev) => {
            if (editingId) return prev;
            if (prev.zoneName === selectedZoneLabel) return prev;
            return { ...prev, zoneName: selectedZoneLabel };
        });
    }, [selectedZoneLabel, editingId]);

    const clearMapSelection = () => {
        setSelectedCoordinates(null);
        setPreviewMarker(null);
        setCollisionMessage("");
    };

    const resetForm = ({ keepZone = true } = {}) => {
        setForm({
            ...initialForm,
            zoneName: keepZone ? selectedZoneLabel : "",
        });
        setEditingId(null);
        clearMapSelection();
    };

    const handleInput = (key) => (e) => {
        setForm((prev) => ({ ...prev, [key]: e.target.value }));
        setActionError("");
        setActionMsg("");
    };

    const selectZone = (zoneId) => {
        setSelectedZone(zoneId);
        clearMapSelection();
        setActionError("");
        setActionMsg("");
    };

    const startEdit = (place) => {
        const nextZone = Number(place.ui.zone) || selectedZone;
        const x = toNumber(place.ui.x);
        const y = toNumber(place.ui.y);
        const coords = x !== null && y !== null ? { x: toFixed2(x), y: toFixed2(y) } : null;

        setSelectedZone(nextZone);
        setEditingId(place.raw.id);
        setForm({
            name: place.raw.name || place.ui.name || "",
            number: place.raw.number || place.ui.number || "",
            zoneName: place.raw.zoneName || place.ui.zoneName || `Zone ${nextZone}`,
            capacity: String(place.raw.capacity ?? place.ui.capacity ?? ""),
            x: coords ? String(coords.x) : "",
            y: coords ? String(coords.y) : "",
        });
        setSelectedCoordinates(coords);
        setPreviewMarker(coords);
        setCollisionMessage("");
        setActionError("");
        setActionMsg("");
    };

    const handleZoneMapClick = ({ x, y }) => {
        if (!canManage) return;

        const tooClose = zonePlacesForMap.find((place) => {
            if (editingId && String(place.id) === String(editingId)) return false;
            const px = toNumber(place.x);
            const py = toNumber(place.y);
            if (px === null || py === null) return false;
            const dx = x - px;
            const dy = y - py;
            return Math.sqrt(dx * dx + dy * dy) < MIN_MARKER_DISTANCE;
        });

        if (tooClose) {
            const msg = "Bu joy band. Boshqa nuqta tanlang.";
            setCollisionMessage(msg);
            setActionError(msg);
            return;
        }

        const coords = { x: toFixed2(x), y: toFixed2(y) };
        setCollisionMessage("");
        setActionError("");
        setSelectedCoordinates(coords);
        setPreviewMarker(coords);
        setForm((prev) => ({
            ...prev,
            zoneName: selectedZoneLabel,
            x: String(coords.x),
            y: String(coords.y),
        }));
    };

    const hasRequiredForCreate =
        Boolean(form.name.trim()) &&
        Boolean(form.number.trim()) &&
        toNumber(form.capacity) !== null &&
        Boolean(form.zoneName.trim()) &&
        toNumber(form.x) !== null &&
        toNumber(form.y) !== null;

    const canSubmit =
        !saving &&
        canManage &&
        (editingId
            ? Boolean(form.name.trim()) && Boolean(form.number.trim()) && toNumber(form.capacity) !== null && Boolean(form.zoneName.trim())
            : hasRequiredForCreate);

    const handleSave = async () => {
        if (!canManage) return;

        const payload = buildPayload(form);
        if (!payload.name || !payload.number || payload.capacity === undefined || !payload.zoneName) {
            setActionError("Name, Number, Capacity va Zone Name maydonlari majburiy.");
            return;
        }

        if (!editingId && !payload.coordinates) {
            setActionError("Xaritadan joy tanlang.");
            return;
        }

        setSaving(true);
        setActionError("");
        setActionMsg("");
        try {
            if (editingId) {
                await api.updatePlace(editingId, payload);
                setActionMsg("Joy muvaffaqiyatli yangilandi.");
            } else {
                await api.createPlace(payload);
                setActionMsg("Joy muvaffaqiyatli yaratildi.");
            }

            resetForm({ keepZone: true });
            await Promise.all([loadPlaces(pageData.page), loadAllPlacesForMap()]);
        } catch (e) {
            setActionError(formatCrudError(e));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!canManage) return;
        setSaving(true);
        setActionError("");
        setActionMsg("");
        try {
            await api.deletePlace(id);
            setActionMsg("Joy o'chirildi.");
            const targetPage = pageData.content.length <= 1 && pageData.page > 0 ? pageData.page - 1 : pageData.page;
            await Promise.all([loadPlaces(targetPage), loadAllPlacesForMap()]);
        } catch (e) {
            setActionError(formatCrudError(e));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {!canManage && (
                <div style={{ background: "#f59e0b11", border: "1px solid #f59e0b33", borderRadius: 11, padding: "10px 12px", color: "#f59e0b", fontSize: 12 }}>
                    Siz admin emassiz. Joylarni boshqarish tugmalari yashirilgan.
                </div>
            )}

            <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 13, padding: "12px", boxShadow: "var(--shadow-main)", display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 13 }}>
                    {editingId ? "Joyni yangilash" : "Yangi joy qo'shish"}
                </div>

                <div style={{ color: "var(--text-dim)", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em" }}>Zona tanlang</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 7 }}>
                    {zoneOptions.map((zone) => {
                        const active = zone.id === selectedZone;
                        return (
                            <button
                                key={zone.id}
                                type="button"
                                onClick={() => selectZone(zone.id)}
                                style={{
                                    borderRadius: 10,
                                    border: `1.5px solid ${active ? zone.color : "var(--border-main)"}`,
                                    background: active ? `${zone.color}18` : "var(--bg-input)",
                                    color: active ? zone.color : "var(--text-dim)",
                                    fontFamily: "Outfit",
                                    fontWeight: 700,
                                    fontSize: 12,
                                    padding: "8px 10px",
                                    cursor: "pointer",
                                }}
                            >
                                {zone.label}
                            </button>
                        );
                    })}
                </div>

                <div style={{ color: "var(--text-dim)", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em" }}>Xaritadan joy tanlang</div>

                <ZoneMap
                    zone={selectedZone}
                    zoneData={currentZoneData}
                    selected={null}
                    booked={new Set()}
                    editable={canManage}
                    onMapClick={handleZoneMapClick}
                    previewMarker={previewMarker}
                    existingPlaces={zonePlacesForMap}
                    collisionMessage={collisionMessage}
                />

                {zonePlacesForMap.length === 0 && (
                    <div style={{ color: "var(--text-dim)", fontSize: 12 }}>
                        Hozircha bu zonada joylar yo'q. Xaritadan joy tanlang.
                    </div>
                )}

                <div style={{ color: "var(--text-dim)", fontSize: 12 }}>
                    Tanlangan koordinata: {selectedCoordinates ? `X: ${selectedCoordinates.x}, Y: ${selectedCoordinates.y}` : "-"}
                </div>
                {mapLoadNote && <div style={{ color: "#f59e0b", fontSize: 11 }}>{mapLoadNote}</div>}

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 7 }}>
                    <input className="inp" placeholder="Name" value={form.name} onChange={handleInput("name")} />
                    <input className="inp" placeholder="Number" value={form.number} onChange={handleInput("number")} />
                    <input className="inp" placeholder="Zone Name" value={form.zoneName} readOnly />
                    <input className="inp" placeholder="Capacity" value={form.capacity} onChange={handleInput("capacity")} />
                    <input className="inp" placeholder="X" value={form.x} readOnly />
                    <input className="inp" placeholder="Y" value={form.y} readOnly />
                </div>

                <div style={{ display: "flex", gap: 7, marginTop: 4 }}>
                    <button
                        className="action-btn"
                        disabled={!canSubmit}
                        onClick={handleSave}
                        style={{ borderColor: "var(--text-accent)33", background: "var(--text-accent)11", color: "var(--text-accent)" }}
                    >
                        {saving ? "Saqlanmoqda..." : editingId ? "Yangilash" : "Yaratish"}
                    </button>
                    {editingId && (
                        <button className="action-btn" onClick={() => resetForm({ keepZone: true })} style={{ borderColor: "var(--border-main)", background: "var(--bg-input)", color: "var(--text-dim)" }}>
                            Bekor qilish
                        </button>
                    )}
                </div>

                {actionMsg && <div style={{ marginTop: 6, color: "#22c55e", fontSize: 11 }}>{actionMsg}</div>}
                {actionError && <div style={{ marginTop: 6, color: "#ef4444", fontSize: 11 }}>{actionError}</div>}
            </div>

            {loading && (
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 12, padding: "14px", color: "var(--text-dim)", fontSize: 12 }}>
                    Joylar yuklanmoqda...
                </div>
            )}
            {!loading && error && (
                <div style={{ background: "#ef444411", border: "1px solid #ef444433", borderRadius: 12, padding: "12px", color: "#ef4444", fontSize: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>{error}</span>
                    <button className="action-btn" onClick={() => loadPlaces(pageData.page)} style={{ borderColor: "#ef444455", color: "#ef4444", background: "transparent" }}>
                        Qayta urinish
                    </button>
                </div>
            )}
            {!loading && !error && mappedPlaces.length === 0 && (
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 12, padding: "14px", color: "var(--text-dim)", fontSize: 12 }}>
                    Joylar topilmadi.
                </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: 9 }}>
                {mappedPlaces.map((item) => {
                    const p = item.ui;
                    return (
                        <div key={p.id} style={{ background: "var(--bg-card)", border: `1.5px solid ${p.zone === 1 ? "#f59e0b22" : p.zone === 2 ? "#22c55e22" : "#3b82f622"}`, borderRadius: 13, padding: "13px 15px", transition: "all .2s", boxShadow: "var(--shadow-main)" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 9 }}>
                                <span style={{ fontSize: 19, color: "#22c55e" }}>o</span>
                                <StatusBadge status="free" />
                            </div>
                            <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 13, marginBottom: 2 }}>{p.name}</div>
                            <div style={{ color: "var(--text-dim)", fontSize: 10, marginBottom: 9 }}>
                                {p.zoneName} - {p.group} - {p.capacity}p
                            </div>
                            {canManage && (
                                <div style={{ display: "flex", gap: 6 }}>
                                    <button className="action-btn" disabled={saving} onClick={() => startEdit(item)} style={{ flex: 1, borderColor: "var(--text-accent)33", background: "var(--text-accent)11", color: "var(--text-accent)" }}>
                                        Edit
                                    </button>
                                    <button className="action-btn" disabled={saving} onClick={() => handleDelete(item.raw.id)} style={{ borderColor: "#ef444433", background: "#ef444411", color: "#ef4444" }}>
                                        Delete
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <div style={{ marginTop: 4, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 10, padding: "8px 10px" }}>
                <button
                    onClick={() => loadPlaces(Math.max(0, pageData.page - 1))}
                    disabled={loading || pageData.first}
                    className="action-btn"
                    style={{ borderColor: "var(--border-main)", background: loading || pageData.first ? "var(--bg-input)" : "transparent", color: loading || pageData.first ? "var(--text-dim)" : "var(--text-main)" }}
                >
                    Oldingi
                </button>
                <div style={{ color: "var(--text-dim)", fontSize: 11 }}>
                    Sahifa {pageData.page + 1} / {Math.max(1, pageData.totalPages)} - Jami {pageData.totalElements}
                </div>
                <button
                    onClick={() => loadPlaces(pageData.page + 1)}
                    disabled={loading || pageData.last}
                    className="action-btn"
                    style={{ borderColor: "var(--border-main)", background: loading || pageData.last ? "var(--bg-input)" : "transparent", color: loading || pageData.last ? "var(--text-dim)" : "var(--text-main)" }}
                >
                    Keyingi
                </button>
            </div>
        </div>
    );
}
