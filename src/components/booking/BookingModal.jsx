import { useState } from "react";
import { ZONES } from "../../data/zones.js";
import { TIME_SLOTS } from "../../data/mockData.js";
import { api } from "../../services/api.js";
import { today } from "../../utils/date.js";
import { Spinner } from "../common/Spinner.jsx";

export function BookingModal({ place, zone, onClose, onBook, userName, onBookRequest }) {
    const [date, setDate] = useState(today());
    const [time, setTime] = useState("10:00");
    const [dur, setDur] = useState(1);
    const [loading, setL] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState("");
    const zd = ZONES[zone];

    const confirm = async () => {
        setError("");
        setL(true);
        try {
            if (typeof onBookRequest === "function") {
                await onBookRequest(place.id);
            } else {
                await api.createBooking({ placeId: place.id, placeName: place.name, zone, date, time, duration: dur });
            }
            setDone(true);
            setTimeout(() => {
                onBook(place);
                onClose();
            }, 1600);
        } catch (e) {
            setError(e?.message || "Bron qilish muvaffaqiyatsiz");
            setL(false);
        }
    };

    const inp2 = {
        width: "100%",
        padding: "10px 14px",
        borderRadius: 10,
        border: "1.5px solid var(--border-main)",
        background: "var(--bg-input)",
        color: "var(--text-main)",
        fontSize: 14,
        fontFamily: "Outfit",
        outline: "none",
    };

    return (
        <div
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16, backdropFilter: "blur(5px)" }}
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div style={{ background: "var(--bg-app)", border: "1px solid var(--border-main)", borderRadius: 24, width: "100%", maxWidth: 420, boxShadow: "var(--shadow-main)", overflow: "hidden", animation: "floatUp .3s ease" }}>
                <div style={{ background: `linear-gradient(135deg,${zd.color},${zd.accent})`, padding: "20px 24px", position: "relative" }}>
                    <button
                        onClick={onClose}
                        style={{ position: "absolute", top: 14, right: 14, background: "#ffffff33", border: "none", borderRadius: 8, color: "white", cursor: "pointer", fontSize: 18, width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center" }}
                    >
                        ✕
                    </button>
                    <div style={{ fontSize: 26, marginBottom: 4 }}>📌</div>
                    <div style={{ color: "white", fontWeight: 800, fontSize: 18 }}>{place.name}</div>
                    <div style={{ color: "#ffffff99", fontSize: 12, marginTop: 2 }}>
                        {place.group} · {place.capacity} kishi · {zd.label}
                    </div>
                </div>
                {done ? (
                    <div style={{ padding: "48px 24px", textAlign: "center" }}>
                        <div style={{ fontSize: 52, marginBottom: 12 }}>🎉</div>
                        <div style={{ fontWeight: 800, fontSize: 18, color: "var(--text-main)", marginBottom: 6 }}>Muvaffaqiyatli Bron!</div>
                        <div style={{ color: "var(--text-dim)", fontSize: 13 }}>
                            {place.name} · {date} · {time}
                        </div>
                    </div>
                ) : (
                    <div style={{ padding: "20px 24px 28px", display: "flex", flexDirection: "column", gap: 14 }}>
                        <div style={{ background: "var(--bg-input)", border: "1px solid var(--border-main)", borderRadius: 10, padding: "10px 14px", display: "flex", alignItems: "center", gap: 10 }}>
                            <span style={{ fontSize: 18 }}>👤</span>
                            <div>
                                <div style={{ color: "var(--text-dim)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 700 }}>Bron qiluvchi</div>
                                <div style={{ color: "var(--text-main)", fontSize: 14, fontWeight: 700 }}>{userName}</div>
                            </div>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                            <div>
                                <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-dim)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.07em" }}>Sana</label>
                                <input type="date" style={inp2} value={date} min={today()} onChange={(e) => setDate(e.target.value)} />
                            </div>
                            <div>
                                <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-dim)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.07em" }}>Vaqt</label>
                                <select style={inp2} value={time} onChange={(e) => setTime(e.target.value)}>
                                    {TIME_SLOTS.map((t) => (
                                        <option key={t}>{t}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-dim)", display: "block", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.07em" }}>Davomiyligi</label>
                            <div style={{ display: "flex", gap: 8 }}>
                                {[1, 2, 3].map((h) => (
                                    <button
                                        key={h}
                                        onClick={() => setDur(h)}
                                        style={{
                                            flex: 1,
                                            padding: "10px 0",
                                            borderRadius: 10,
                                            fontFamily: "Outfit",
                                            border: `2px solid ${dur === h ? zd.color : "var(--border-main)"}`,
                                            background: dur === h ? zd.color + "22" : "var(--bg-input)",
                                            color: dur === h ? zd.color : "var(--text-dim)",
                                            fontWeight: 700,
                                            fontSize: 13,
                                            cursor: "pointer",
                                            transition: "all .15s",
                                        }}
                                    >
                                        {h}h
                                    </button>
                                ))}
                            </div>
                        </div>
                        <button className="submit-btn" onClick={confirm} disabled={loading} style={{ background: `linear-gradient(135deg,${zd.color},${zd.accent})` }}>
                            {loading ? (
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                                    <Spinner />
                                    Saqlanmoqda...
                                </span>
                            ) : (
                                "Tasdiqlash →"
                            )}
                        </button>
                        {error && (
                            <div style={{ background: "#ef444411", border: "1px solid #ef444433", borderRadius: 10, padding: "9px 12px", color: "#ef4444", fontSize: 12 }}>
                                {error}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
