import { useEffect, useMemo, useState } from "react";
import { api, ApiError } from "../../services/api.js";
import { backendPlaceToUiPlace } from "../../services/placeAdapter.js";
import { getUser } from "../../lib/authStorage.js";
import { StatusBadge } from "../common/StatusBadge.jsx";

const PAGE_SIZE = 20;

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

const formatCrudError = (error) => {
    if (!(error instanceof ApiError)) return error?.message || "Xatolik yuz berdi.";
    if (error.status === 403) return "Sizda bu amal uchun ruxsat yo‘q";
    if (error.status === 409) return error.message || "Konflikt mavjud.";
    if (error.status === 404) return "Joy topilmadi.";
    if (error.status === 401) return "Sessiya tugagan. Qayta kiring.";
    return error.message || "Amalni bajarib bo‘lmadi.";
};

const buildPayload = (form) => {
    const payload = {};
    if (form.name.trim()) payload.name = form.name.trim();
    if (form.number.trim()) payload.number = form.number.trim();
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
    const canManage = String(user.role || "").toLowerCase() === "admin";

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
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [actionMsg, setActionMsg] = useState("");
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);

    const mappedPlaces = useMemo(
        () =>
            pageData.content.map((dto, idx) => ({
                raw: dto,
                ui: backendPlaceToUiPlace(dto, idx),
            })),
        [pageData.content]
    );

    const loadPlaces = async (targetPage = 0) => {
        setLoading(true);
        setError("");
        try {
            const next = await api.getPlaces({ page: targetPage, size: PAGE_SIZE });
            setPageData(next);
        } catch (e) {
            setError(e?.message || "Joylar ro‘yxatini yuklab bo‘lmadi.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPlaces(0);
    }, []);

    const handleInput = (key) => (e) => {
        setForm((prev) => ({ ...prev, [key]: e.target.value }));
        setActionError("");
        setActionMsg("");
    };

    const resetForm = () => {
        setForm(initialForm);
        setEditingId(null);
    };

    const startEdit = (place) => {
        setEditingId(place.raw.id);
        setForm({
            name: place.raw.name || place.ui.name || "",
            number: place.raw.number || place.ui.number || "",
            zoneName: place.raw.zoneName || place.ui.zoneName || "",
            capacity: String(place.raw.capacity ?? place.ui.capacity ?? ""),
            x: String(place.ui.x ?? ""),
            y: String(place.ui.y ?? ""),
        });
        setActionError("");
        setActionMsg("");
    };

    const handleSave = async () => {
        if (!canManage) return;
        const payload = buildPayload(form);
        if (!payload.name || !payload.zoneName) {
            setActionError("Name va zoneName maydonlari majburiy.");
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
            resetForm();
            await loadPlaces(pageData.page);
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
            setActionMsg("Joy o‘chirildi.");
            const targetPage = pageData.content.length <= 1 && pageData.page > 0 ? pageData.page - 1 : pageData.page;
            await loadPlaces(targetPage);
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

            <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 13, padding: "12px", boxShadow: "var(--shadow-main)" }}>
                <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 13, marginBottom: 8 }}>
                    {editingId ? "Joyni yangilash" : "Yangi joy qo‘shish"}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 7 }}>
                    <input className="inp" placeholder="Name" value={form.name} onChange={handleInput("name")} />
                    <input className="inp" placeholder="Number" value={form.number} onChange={handleInput("number")} />
                    <input className="inp" placeholder="Zone Name" value={form.zoneName} onChange={handleInput("zoneName")} />
                    <input className="inp" placeholder="Capacity" value={form.capacity} onChange={handleInput("capacity")} />
                    <input className="inp" placeholder="X" value={form.x} onChange={handleInput("x")} />
                    <input className="inp" placeholder="Y" value={form.y} onChange={handleInput("y")} />
                </div>
                <div style={{ display: "flex", gap: 7, marginTop: 9 }}>
                    <button
                        className="action-btn"
                        disabled={!canManage || saving}
                        onClick={handleSave}
                        style={{ borderColor: "var(--text-accent)33", background: "var(--text-accent)11", color: "var(--text-accent)" }}
                    >
                        {saving ? "Saqlanmoqda..." : editingId ? "Update" : "Create"}
                    </button>
                    {editingId && (
                        <button className="action-btn" onClick={resetForm} style={{ borderColor: "var(--border-main)", background: "var(--bg-input)", color: "var(--text-dim)" }}>
                            Bekor qilish
                        </button>
                    )}
                </div>
                {actionMsg && <div style={{ marginTop: 8, color: "#22c55e", fontSize: 11 }}>{actionMsg}</div>}
                {actionError && <div style={{ marginTop: 8, color: "#ef4444", fontSize: 11 }}>{actionError}</div>}
            </div>

            {loading && (
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 12, padding: "14px", color: "var(--text-dim)", fontSize: 12 }}>
                    Joylar yuklanmoqda...
                </div>
            )}
            {!loading && error && (
                <div style={{ background: "#ef444411", border: "1px solid #ef444433", borderRadius: 12, padding: "12px", color: "#ef4444", fontSize: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>{error}</span>
                    <button className="action-btn" onClick={() => loadPlaces(pageData.page)} style={{ borderColor: "#ef444455", color: "#ef4444", background: "transparent" }}>Qayta urinish</button>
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
                                <span style={{ fontSize: 19 }}>рџџў</span>
                                <StatusBadge status="free" />
                            </div>
                            <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 13, marginBottom: 2 }}>{p.name}</div>
                            <div style={{ color: "var(--text-dim)", fontSize: 10, marginBottom: 9 }}>
                                {p.zoneName} В· {p.group} В· {p.capacity}p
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
                    в†ђ Previous
                </button>
                <div style={{ color: "var(--text-dim)", fontSize: 11 }}>
                    Page {pageData.page + 1} / {Math.max(1, pageData.totalPages)} В· Total {pageData.totalElements}
                </div>
                <button
                    onClick={() => loadPlaces(pageData.page + 1)}
                    disabled={loading || pageData.last}
                    className="action-btn"
                    style={{ borderColor: "var(--border-main)", background: loading || pageData.last ? "var(--bg-input)" : "transparent", color: loading || pageData.last ? "var(--text-dim)" : "var(--text-main)" }}
                >
                    Next в†’
                </button>
            </div>
        </div>
    );
}
