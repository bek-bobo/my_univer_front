import { useState, useRef } from "react";
import { api } from "../../services/api.js";
import { ZONES } from "../../data/zones.js";
import { MOCK_GROUP_POSTS } from "../../data/mockData.js";
import { StatusBadge } from "./StatusBadge.jsx";
import { Spinner } from "./Spinner.jsx";
import { MyGroupPanel } from "../group/MyGroupPanel.jsx";

/* в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ
   AVATAR EMOJIS
в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ */
const AVATAR_EMOJIS = [
    "рџ‘¤","рџ§‘вЂЌрџ’»","рџ‘©вЂЌрџ’»","рџ‘ЁвЂЌрџЋ“","рџ‘©вЂЌрџЋ“","рџ§‘вЂЌрџЋ“","рџ‘ЁвЂЌрџЏ«","рџ‘©вЂЌрџЏ«",
    "рџ¦Љ","рџђј","рџђЁ","рџ¦Ѓ","рџђЇ","рџ¦‹","рџђё","рџђ™",
    "рџљЂ","вљЎ","рџЋЇ","рџЋЁ","рџЋµ","рџЏ†","рџ’Ћ","рџЊї",
];

/* в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ
   ALL GROUPS (from every zone)
в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ */
const ALL_GROUPS = [...new Set(
    Object.values(ZONES).flatMap(z => z.places.map(p => p.group))
)];

/* в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ
   SHARED INPUT STYLE
в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ */
const inp = {
    width: "100%", padding: "10px 12px 10px 40px",
    borderRadius: 10, border: "1.5px solid var(--border-main)",
    background: "var(--bg-input)", color: "var(--text-main)",
    fontSize: 13, fontFamily: "Outfit", outline: "none",
    boxSizing: "border-box", transition: "all .2s",
};

/* в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ
   TOAST
в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ */
function Toast({ msg }) {
    return (
        <div style={{
            position: "fixed", bottom: 24, right: 24, zIndex: 9999,
            background: "linear-gradient(135deg,#166534,#14532d)",
            border: "1px solid #22c55e44", borderRadius: 14,
            padding: "11px 16px",
            display: "flex", alignItems: "center", gap: 9,
            boxShadow: "0 8px 32px #00000088",
            animation: "slideInRight .3s cubic-bezier(.16,1,.3,1)",
            fontFamily: "Outfit",
        }}>
            <span style={{ fontSize: 16 }}>вњ…</span>
            <span style={{ color: "#86efac", fontSize: 13, fontWeight: 700 }}>{msg}</span>
        </div>
    );
}

/* в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ
   в‘  BRONLAR TAB
в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ */
function BronlarTab({ myBrons }) {
    return (
        <div style={{ padding: "0 18px 24px", flex: 1, overflowY: "auto" }}>
            <div style={{ color: "var(--text-dim)", fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", marginBottom: 12, textTransform: "uppercase" }}>
                Mening bronlarim ({myBrons.length})
            </div>
            {myBrons.length === 0 ? (
                <div style={{ background: "var(--bg-input)", border: "1px solid var(--border-main)", borderRadius: 14, padding: "40px 20px", textAlign: "center" }}>
                    <div style={{ fontSize: 40, marginBottom: 10 }}>рџ“­</div>
                    <div style={{ color: "var(--text-dim)", fontWeight: 700, fontSize: 14 }}>Hali bron yo'q</div>
                    <div style={{ color: "var(--text-dim)", fontSize: 12, marginTop: 4, opacity: 0.8 }}>Xaritadan joy tanlang</div>
                </div>
            ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {myBrons.map((b, i) => {
                        const zd = ZONES[b.zone];
                        return (
                            <div key={i} style={{
                                background: "var(--bg-card)", border: `1px solid ${zd.color}22`,
                                borderRadius: 13, padding: "12px 14px",
                                display: "flex", alignItems: "center", gap: 10,
                                animation: "fadeIn .3s ease",
                                boxShadow: "var(--shadow-main)",
                            }}>
                                <div style={{
                                    width: 36, height: 36, borderRadius: 10,
                                    background: `linear-gradient(135deg,${zd.color},${zd.accent})`,
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    fontSize: 16, flexShrink: 0,
                                }}>рџ“Ќ</div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ color: "var(--text-main)", fontWeight: 700, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.name}</div>
                                    <div style={{ color: "var(--text-dim)", fontSize: 10, marginTop: 1 }}>{b.group} В· {zd.label}</div>
                                </div>
                                <div style={{ textAlign: "right", flexShrink: 0 }}>
                                    <StatusBadge status="active" />
                                    <div style={{ color: "var(--text-dim)", fontSize: 9, marginTop: 3 }}>{b.ts}</div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

/* в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ
   в‘Ў PROFIL TAB  
в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ */
function ProfilTab({ userName, userEmail, userAvatar, onProfileUpdate, showToast }) {
    const [activeSection, setActiveSection] = useState("general");
    const [name, setName] = useState(userName || "");
    const [email, setEmail] = useState(userEmail || "");
    const [oldPw, setOldPw] = useState("");
    const [newPw, setNewPw] = useState("");
    const [confirmPw, setConfirmPw] = useState("");
    const [avatar, setAvatar] = useState(userAvatar || "рџ‘¤");
    const [avatarImg, setAvatarImg] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [showNewPw, setShowNewPw] = useState(false);
    const fileRef = useRef(null);

    const handleFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) { setError("Rasm 2MB dan kichik bo'lishi kerak"); return; }
        const r = new FileReader();
        r.onload = ev => { setAvatarImg(ev.target.result); };
        r.readAsDataURL(file);
    };

    const saveGeneral = async () => {
        if (!name.trim()) { setError("Ism bo'sh bo'lmasligi kerak"); return; }
        setError(""); setLoading(true);
        try {
            await api.updateProfile({ name: name.trim(), email: email.trim(), avatar });
            onProfileUpdate?.({ name: name.trim(), avatar });
            showToast("Ism va email yangilandi!");
        } catch (e) { setError(e.message); }
        finally { setLoading(false); }
    };

    const savePassword = async () => {
        if (!oldPw) { setError("Eski parolni kiriting"); return; }
        if (newPw.length < 6) { setError("Yangi parol kamida 6 ta belgi bo'lishi kerak"); return; }
        if (newPw !== confirmPw) { setError("Parollar mos kelmadi"); return; }
        setError(""); setLoading(true);
        try {
            await api.updateProfile({ password: newPw });
            setOldPw(""); setNewPw(""); setConfirmPw("");
            showToast("Parol yangilandi!");
        } catch (e) { setError(e.message); }
        finally { setLoading(false); }
    };

    const saveAvatar = async () => {
        setError(""); setLoading(true);
        try {
            const av = avatarImg || avatar;
            await api.updateProfile({ name, avatar: av });
            onProfileUpdate?.({ name, avatar: av });
            showToast("Profil rasmi yangilandi!");
        } catch (e) { setError(e.message); }
        finally { setLoading(false); }
    };

    const sections = [
        { key: "general", label: "Umumiy", icon: "рџ‘¤" },
        { key: "password", label: "Parol", icon: "рџ”’" },
        { key: "avatar", label: "Avatar", icon: "рџ–јпёЏ" },
    ];

    const pwStrength = (() => {
        if (!newPw) return 0;
        if (newPw.length < 6) return 1;
        if (newPw.length < 10) return 2;
        if (/[^a-zA-Z0-9]/.test(newPw)) return 4;
        return 3;
    })();
    const pwColors = ["", "#ef4444", "#f59e0b", "#3b82f6", "#22c55e"];
    const pwLabels = ["", "Juda zaif", "Zaif", "O'rta", "Kuchli"];

    const curAv = avatarImg || avatar;
    const isImg = curAv?.startsWith("data:");

    return (
        <div style={{ padding: "0 18px 24px", flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Avatar preview */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, background: "var(--bg-input)", border: "1px solid var(--border-main)", borderRadius: 14, padding: "12px 14px" }}>
                <div style={{
                    width: 48, height: 48, borderRadius: 14, flexShrink: 0,
                    background: "linear-gradient(135deg,var(--text-accent)22,#16a34a11)",
                    border: "2px solid var(--text-accent)33", overflow: "hidden",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: isImg ? 0 : 24,
                }}>
                    {isImg ? <img src={curAv} alt="av" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : curAv}
                </div>
                <div>
                    <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 14 }}>{name || "вЂ”"}</div>
                    <div style={{ color: "var(--text-dim)", fontSize: 11, marginTop: 1 }}>{email || "вЂ”"}</div>
                </div>
            </div>

            {/* Section tabs */}
            <div style={{ display: "flex", gap: 5, background: "var(--bg-input)", borderRadius: 11, padding: 4 }}>
                {sections.map(s => (
                    <button key={s.key} onClick={() => { setActiveSection(s.key); setError(""); }}
                        style={{
                            flex: 1, padding: "7px 4px", borderRadius: 9, border: "none",
                            fontFamily: "Outfit", fontSize: 11, fontWeight: 700, cursor: "pointer",
                            transition: "all .2s",
                            background: activeSection === s.key ? "var(--text-accent)" : "transparent",
                            color: activeSection === s.key ? "white" : "var(--text-dim)",
                            boxShadow: activeSection === s.key ? "0 3px 10px #22c55e44" : "none",
                        }}>
                        {s.icon} {s.label}
                    </button>
                ))}
            </div>

            {/* General */}
            {activeSection === "general" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {[
                        { label: "Username", icon: "@", val: name, set: setName, type: "text", ph: "Ismingiz" },
                        { label: "Email", icon: "вњ‰пёЏ", val: email, set: setEmail, type: "email", ph: "email@gmail.com" },
                    ].map(f => (
                        <div key={f.label}>
                            <div style={{ fontSize: 10, fontWeight: 700, color: "var(--text-dim)", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.07em" }}>{f.label}</div>
                            <div style={{ position: "relative" }}>
                                <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", fontSize: 13, color: "var(--text-dim)" }}>{f.icon}</span>
                                <input style={inp} type={f.type} value={f.val}
                                    onChange={e => { f.set(e.target.value); setError(""); }}
                                    placeholder={f.ph}
                                    onFocus={e => e.target.style.borderColor = "var(--text-accent)"}
                                    onBlur={e => e.target.style.borderColor = "var(--border-main)"}
                                />
                            </div>
                        </div>
                    ))}
                    {error && <div style={{ color: "#ef4444", fontSize: 12, background: "#ef444411", borderRadius: 8, padding: "8px 12px" }}>вљ пёЏ {error}</div>}
                    <button onClick={saveGeneral} disabled={loading} style={{ padding: "11px", borderRadius: 11, border: "none", background: loading ? "var(--border-main)" : "linear-gradient(135deg,var(--text-accent),#16a34a)", color: loading ? "var(--text-dim)" : "white", fontFamily: "Outfit", fontWeight: 800, fontSize: 13, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: loading ? "none" : "0 4px 16px #22c55e33" }}>
                        {loading ? <><Spinner />SaqlanmoqdaвЂ¦</> : "Saqlash в†’"}
                    </button>
                </div>
            )}

            {/* Password */}
            {activeSection === "password" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {[
                        { label: "Joriy parol", icon: "рџ”“", val: oldPw, set: setOldPw },
                        { label: "Yangi parol", icon: "рџ”’", val: newPw, set: setNewPw, showToggle: true },
                        { label: "Tasdiqlash", icon: "рџ”‘", val: confirmPw, set: setConfirmPw },
                    ].map(f => (
                        <div key={f.label}>
                            <div style={{ fontSize: 10, fontWeight: 700, color: "var(--text-dim)", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.07em" }}>{f.label}</div>
                            <div style={{ position: "relative" }}>
                                <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", fontSize: 13 }}>{f.icon}</span>
                                <input style={{ ...inp, paddingRight: f.showToggle ? 38 : inp.padding }}
                                    type={f.showToggle && showNewPw ? "text" : "password"}
                                    value={f.val}
                                    onChange={e => { f.set(e.target.value); setError(""); }}
                                    placeholder="вЂўвЂўвЂўвЂўвЂўвЂўвЂўвЂў"
                                    onFocus={e => e.target.style.borderColor = "var(--text-accent)"}
                                    onBlur={e => e.target.style.borderColor = "var(--border-main)"}
                                />
                                {f.showToggle && (
                                    <button onClick={() => setShowNewPw(s => !s)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 13, padding: 2 }}>
                                        {showNewPw ? "рџ™€" : "рџ‘ЃпёЏ"}
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                    {/* Strength bar */}
                    {newPw.length > 0 && (
                        <div>
                            <div style={{ display: "flex", gap: 3, marginBottom: 3 }}>
                                {[1,2,3,4].map(i => (
                                    <div key={i} style={{ flex: 1, height: 3, borderRadius: 4, background: i <= pwStrength ? pwColors[pwStrength] : "#1e3a2f", transition: "background .3s" }} />
                                ))}
                            </div>
                            <div style={{ fontSize: 10, color: pwColors[pwStrength] }}>{pwLabels[pwStrength]}</div>
                        </div>
                    )}
                    {error && <div style={{ color: "#ef4444", fontSize: 12, background: "#ef444411", borderRadius: 8, padding: "8px 12px" }}>вљ пёЏ {error}</div>}
                    <button onClick={savePassword} disabled={loading} style={{ padding: "11px", borderRadius: 11, border: "none", background: loading ? "var(--border-main)" : "linear-gradient(135deg,var(--text-accent),#16a34a)", color: loading ? "var(--text-dim)" : "white", fontFamily: "Outfit", fontWeight: 800, fontSize: 13, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: loading ? "none" : "0 4px 16px #22c55e33" }}>
                        {loading ? <><Spinner />TekshirilmoqdaвЂ¦</> : "Parolni yangilash в†’"}
                    </button>
                </div>
            )}

            {/* Avatar */}
            {activeSection === "avatar" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
                    <button onClick={() => fileRef.current?.click()} style={{ padding: "10px", borderRadius: 10, border: "1.5px dashed var(--border-main)", background: "var(--bg-input)", color: "var(--text-dim)", fontFamily: "Outfit", fontSize: 12, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor="var(--text-accent)"; e.currentTarget.style.color="var(--text-accent)"; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor="var(--border-main)"; e.currentTarget.style.color="var(--text-dim)"; }}>
                        рџ“¤ Rasm yuklash (maks 2MB)
                    </button>
                    <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFile} />
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ flex: 1, height: 1, background: "var(--border-main)" }} />
                        <span style={{ color: "var(--text-dim)", fontSize: 10 }}>yoki emoji</span>
                        <div style={{ flex: 1, height: 1, background: "var(--border-main)" }} />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(8,1fr)", gap: 5, background: "var(--bg-input)", borderRadius: 11, padding: 8, border: "1px solid var(--border-main)" }}>
                        {AVATAR_EMOJIS.map(em => (
                            <button key={em} onClick={() => { setAvatar(em); setAvatarImg(null); }}
                                style={{ width: "100%", aspectRatio: "1", borderRadius: 8, border: "none", background: avatar === em && !avatarImg ? "var(--text-accent)22" : "transparent", outline: avatar === em && !avatarImg ? "2px solid var(--text-accent)55" : "none", fontSize: 17, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                                onMouseEnter={e => e.currentTarget.style.background="var(--text-accent)11"}
                                onMouseLeave={e => e.currentTarget.style.background = avatar === em && !avatarImg ? "var(--text-accent)22" : "transparent"}>
                                {em}
                            </button>
                        ))}
                    </div>
                    {error && <div style={{ color: "#ef4444", fontSize: 12, background: "#ef444411", borderRadius: 8, padding: "8px 12px" }}>вљ пёЏ {error}</div>}
                    <button onClick={saveAvatar} disabled={loading} style={{ padding: "11px", borderRadius: 11, border: "none", background: loading ? "var(--border-main)" : "linear-gradient(135deg,var(--text-accent),#16a34a)", color: loading ? "var(--text-dim)" : "white", fontFamily: "Outfit", fontWeight: 800, fontSize: 13, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: loading ? "none" : "0 4px 16px #22c55e33" }}>
                        {loading ? <><Spinner />SaqlanmoqdaвЂ¦</> : "Saqlash в†’"}
                    </button>
                </div>
            )}
        </div>
    );
}

/* в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ
   в‘ў GURUH TAB
в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ */
function GuruhTab({ showToast }) {
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [localPosts, setLocalPosts] = useState(MOCK_GROUP_POSTS);

    // New post form state
    const [postText, setPostText] = useState("");
    const [postImg, setPostImg] = useState(null);
    const [posting, setPosting] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const imgRef = useRef(null);

    const handleGroupImg = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const r = new FileReader();
        r.onload = ev => setPostImg(ev.target.result);
        r.readAsDataURL(file);
    };

    const submitPost = async () => {
        if (!postText.trim() && !postImg) return;
        setPosting(true);
        await new Promise(r => setTimeout(r, 700)); // fake delay
        const newPost = {
            id: `usr-${Date.now()}`,
            avatar: "вњЌпёЏ",
            author: "Siz (Owner)",
            ts: new Date().toLocaleString("uz-UZ"),
            text: postText.trim(),
            media: postImg ? { type: "image", url: postImg } : null,
            likes: 0,
            comments: 0,
        };
        setLocalPosts(prev => ({
            ...prev,
            [selectedGroup]: [newPost, ...(prev[selectedGroup] || [])],
        }));
        setPostText("");
        setPostImg(null);
        setShowForm(false);
        setPosting(false);
        showToast("Post muvaffaqiyatli joylashtirildi!");
    };

    // Group list view
    if (!selectedGroup) {
        return (
            <div style={{ padding: "0 18px 24px", flex: 1, overflowY: "auto" }}>
                <div style={{ color: "var(--text-dim)", fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", marginBottom: 12, textTransform: "uppercase" }}>
                    Barcha guruhlar ({ALL_GROUPS.length})
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                    {ALL_GROUPS.map(gname => {
                        const posts = localPosts[gname] || [];
                        // find zone color for this group
                        let zColor = "#22c55e", zAccent = "#16a34a";
                        for (const z of Object.values(ZONES)) {
                            if (z.places.some(p => p.group === gname)) { zColor = z.color; zAccent = z.accent; break; }
                        }
                        return (
                            <button key={gname} onClick={() => setSelectedGroup(gname)}
                                style={{
                                    display: "flex", alignItems: "center", gap: 12,
                                    background: "var(--bg-input)", border: `1px solid ${zColor}22`,
                                    borderRadius: 13, padding: "11px 13px",
                                    cursor: "pointer", textAlign: "left", width: "100%",
                                    transition: "all .2s", fontFamily: "Outfit",
                                    boxShadow: "var(--shadow-main)",
                                }}
                                onMouseEnter={e => { e.currentTarget.style.borderColor=`${zColor}55`; e.currentTarget.style.background=`${zColor}08`; }}
                                onMouseLeave={e => { e.currentTarget.style.borderColor=`${zColor}22`; e.currentTarget.style.background="var(--bg-input)"; }}
                            >
                                <div style={{ width: 38, height: 38, borderRadius: 11, background: `linear-gradient(135deg,${zColor},${zAccent})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>рџЏЄ</div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ color: "var(--text-main)", fontWeight: 700, fontSize: 13 }}>{gname}</div>
                                    <div style={{ color: "var(--text-dim)", fontSize: 10, marginTop: 1 }}>{posts.length} ta post</div>
                                </div>
                                <span style={{ color: "var(--text-dim)", fontSize: 16 }}>вЂє</span>
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    }

    // Group detail view
    const posts = localPosts[selectedGroup] || [];
    let zColor = "#22c55e", zAccent = "#16a34a";
    for (const z of Object.values(ZONES)) {
        if (z.places.some(p => p.group === selectedGroup)) { zColor = z.color; zAccent = z.accent; break; }
    }

    return (
        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>
            {/* Group header */}
            <div style={{ padding: "0 18px 12px", borderBottom: "1px solid #1e3a2f" }}>
                <button onClick={() => { setSelectedGroup(null); setShowForm(false); }}
                    style={{ background: "none", border: "none", color: "#3d6b52", cursor: "pointer", fontFamily: "Outfit", fontSize: 12, padding: 0, display: "flex", alignItems: "center", gap: 5, marginBottom: 10 }}>
                    вЂ№ Orqaga
                </button>
                <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 13, background: `linear-gradient(135deg,${zColor},${zAccent})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0, boxShadow: `0 4px 16px ${zColor}44` }}>рџЏЄ</div>
                    <div style={{ flex: 1 }}>
                        <div style={{ color: "#e2fef0", fontWeight: 800, fontSize: 14 }}>{selectedGroup}</div>
                        <div style={{ color: "#3d6b52", fontSize: 10, marginTop: 1 }}>{posts.length} ta post</div>
                    </div>
                    {/* Post qo'shish вЂ” API ulanganda faqat owner uchun ko'rsatiladi */}
                    <button onClick={() => setShowForm(s => !s)}
                        style={{ padding: "7px 12px", borderRadius: 9, border: "none", background: showForm ? "#1e3a2f" : `linear-gradient(135deg,${zColor},${zAccent})`, color: "white", fontFamily: "Outfit", fontSize: 11, fontWeight: 700, cursor: "pointer", boxShadow: showForm ? "none" : `0 3px 12px ${zColor}44` }}>
                        {showForm ? "Bekor" : "пј‹ Post"}
                    </button>
                </div>

                {/* New post form */}
                {showForm && (
                    <div style={{ margin: "12px 18px 0", background: "var(--bg-card)", border: `1px solid ${zColor}33`, borderRadius: 13, padding: 13, display: "flex", flexDirection: "column", gap: 9 }}>
                        <textarea
                            value={postText}
                            onChange={e => setPostText(e.target.value)}
                            placeholder="Nima haqida yozmoqchisiz?..."
                            rows={3}
                            style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1.5px solid var(--border-main)", background: "var(--bg-input)", color: "var(--text-main)", fontSize: 13, fontFamily: "Outfit", outline: "none", resize: "none", boxSizing: "border-box", transition: "border-color .2s" }}
                            onFocus={e => e.target.style.borderColor = `${zColor}`}
                            onBlur={e => e.target.style.borderColor = "var(--border-main)"}
                        />
                        {postImg && (
                            <div style={{ position: "relative" }}>
                                <img src={postImg} alt="preview" style={{ width: "100%", maxHeight: 120, objectFit: "cover", borderRadius: 9 }} />
                                <button onClick={() => setPostImg(null)} style={{ position: "absolute", top: 5, right: 5, background: "#00000088", border: "none", borderRadius: 6, color: "white", cursor: "pointer", fontSize: 12, padding: "2px 7px" }}>вњ•</button>
                            </div>
                        )}
                        <div style={{ display: "flex", gap: 8 }}>
                            <button onClick={() => imgRef.current?.click()} style={{ flex: 1, padding: "8px", borderRadius: 9, border: "1px dashed var(--border-main)", background: "transparent", color: "var(--text-dim)", fontFamily: "Outfit", fontSize: 11, cursor: "pointer" }}
                                onMouseEnter={e => { e.currentTarget.style.borderColor="var(--text-accent)"; e.currentTarget.style.color="var(--text-accent)"; }}
                                onMouseLeave={e => { e.currentTarget.style.borderColor="var(--border-main)"; e.currentTarget.style.color="var(--text-dim)"; }}>
                                рџ“· Rasm
                            </button>
                            <button onClick={submitPost} disabled={posting || (!postText.trim() && !postImg)}
                                style={{ flex: 2, padding: "8px", borderRadius: 9, border: "none", background: posting ? "var(--border-main)" : `linear-gradient(135deg,${zColor},${zAccent})`, color: posting ? "var(--text-dim)" : "white", fontFamily: "Outfit", fontSize: 12, fontWeight: 700, cursor: posting ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                                {posting ? <><Spinner />Jo'natilyaptiвЂ¦</> : "Joylash в†’"}
                            </button>
                        </div>
                        <input ref={imgRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleGroupImg} />
                    </div>
                )}
            </div>

            {/* Posts feed */}
            <div style={{ padding: "12px 18px 24px", display: "flex", flexDirection: "column", gap: 10 }}>
                {posts.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "40px 0" }}>
                        <div style={{ fontSize: 36, marginBottom: 10 }}>рџ“­</div>
                        <div style={{ color: "var(--text-dim)", fontSize: 13 }}>Hali post yo'q</div>
                    </div>
                ) : posts.map(post => (
                    <PostCard key={post.id} post={post} zColor={zColor} />
                ))}
            </div>
        </div>
    );
}

function PostCard({ post, zColor }) {
    const [liked, setLiked] = useState(false);
    const [cnt, setCnt] = useState(post.likes);
    const toggle = () => { setLiked(p => !p); setCnt(c => liked ? c - 1 : c + 1); };

    return (
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 13, overflow: "hidden", boxShadow: "var(--shadow-main)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "10px 12px 8px" }}>
                <div style={{ width: 30, height: 30, borderRadius: 9, background: `${zColor}22`, border: `1.5px solid ${zColor}33`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, flexShrink: 0 }}>{post.avatar}</div>
                <div>
                    <div style={{ color: "var(--text-main)", fontWeight: 700, fontSize: 12 }}>{post.author}</div>
                    <div style={{ color: "var(--text-dim)", fontSize: 9 }}>{post.ts}</div>
                </div>
            </div>
            {post.media && (
                <div style={{ position: "relative" }}>
                    <img src={post.media.url} alt="" style={{ width: "100%", maxHeight: 180, objectFit: "cover", display: "block" }} loading="lazy" />
                    {post.media.type === "video" && (
                        <div style={{ position: "absolute", inset: 0, background: "#00000055", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#ffffff22", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>в–¶</div>
                        </div>
                    )}
                </div>
            )}
            {post.text && <div style={{ padding: "8px 12px 4px", color: "var(--text-main)", fontSize: 12, lineHeight: 1.5 }}>{post.text}</div>}
            <div style={{ display: "flex", gap: 12, padding: "6px 12px 10px", borderTop: "1px solid var(--border-dim)", marginTop: 6 }}>
                <button onClick={toggle} style={{ display: "flex", alignItems: "center", gap: 5, background: liked ? "#ef444411" : "none", border: liked ? "1px solid #ef444422" : "1px solid transparent", borderRadius: 7, padding: "3px 9px", cursor: "pointer", color: liked ? "#ef4444" : "var(--text-dim)", fontSize: 11, fontFamily: "Outfit", fontWeight: 600, transition: "all .15s" }}>
                    {liked ? "вќ¤пёЏ" : "рџ¤Ќ"} {cnt}
                </button>
                <div style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--text-dim)", fontSize: 11 }}>рџ’¬ {post.comments}</div>
            </div>
        </div>
    );
}

/* в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ
   MAIN SIDE DRAWER EXPORT
в”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђв”Ђ */
export function SideDrawer({ isOpen, onClose, myBrons, userName, userEmail, userAvatar, onLogout, onProfileUpdate }) {
    const [activeTab, setActiveTab] = useState("bronlar");
    const [toast, setToast] = useState("");

    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(""), 3000);
    };

    const tabs = [
        { key: "bronlar", icon: "рџ“‹", label: "Bronlar" },
        { key: "profil",  icon: "рџ‘¤", label: "Profil" },
        { key: "my-group", icon: "MG", label: "My Group" },
        { key: "guruh",   icon: "рџЏЄ", label: "Guruh" },
    ];

    return (
        <>
            {toast && <Toast msg={toast} />}

            {/* Backdrop */}
            <div onClick={onClose} style={{
                position: "fixed", inset: 0, zIndex: 200,
                background: "#000000aa", backdropFilter: "blur(4px)",
                opacity: isOpen ? 1 : 0,
                pointerEvents: isOpen ? "all" : "none",
                transition: "opacity .3s",
            }} />

            {/* Drawer panel */}
            <div style={{
                position: "fixed", top: 0, right: 0, bottom: 0,
                width: 380, maxWidth: "95vw",
                zIndex: 201,
                background: "var(--bg-app)",
                borderLeft: "1px solid var(--border-main)",
                display: "flex", flexDirection: "column",
                transform: isOpen ? "translateX(0)" : "translateX(100%)",
                transition: "transform .32s cubic-bezier(.16,1,.3,1), background .3s",
                boxShadow: isOpen ? "var(--shadow-main)" : "none",
            }}>
                {/* Top gradient bar */}
                <div style={{ height: 3, background: "linear-gradient(90deg,#22c55e,#3b82f6,#f59e0b,#22c55e)", backgroundSize: "300% 100%", animation: "shimmer 4s infinite", flexShrink: 0 }} />

                {/* Header */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px 0", flexShrink: 0 }}>
                    <div style={{ color: "var(--text-main)", fontWeight: 900, fontSize: 16 }}>Menyu</div>
                    <button onClick={onClose} style={{ background: "var(--bg-input)", border: "none", borderRadius: 9, color: "var(--text-dim)", cursor: "pointer", width: 32, height: 32, fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", transition: "all .15s" }}
                        onMouseEnter={e => { e.currentTarget.style.background="#ef444422"; e.currentTarget.style.color="#ef4444"; }}
                        onMouseLeave={e => { e.currentTarget.style.background="var(--bg-input)"; e.currentTarget.style.color="var(--text-dim)"; }}>
                        вњ•
                    </button>
                </div>

                {/* Tabs */}
                <div style={{ display: "flex", gap: 6, padding: "14px 18px 0", flexShrink: 0 }}>
                    {tabs.map(t => (
                        <button key={t.key} onClick={() => setActiveTab(t.key)}
                            style={{
                                flex: 1, padding: "9px 6px", borderRadius: 11, border: "none",
                                fontFamily: "Outfit", fontSize: 12, fontWeight: 700, cursor: "pointer",
                                transition: "all .2s",
                                background: activeTab === t.key ? "var(--text-accent)" : "var(--bg-input)",
                                color: activeTab === t.key ? "white" : "var(--text-dim)",
                                boxShadow: activeTab === t.key ? "0 4px 14px #22c55e44" : "none",
                                display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
                            }}>
                            <span>{t.icon}</span> {t.label}
                        </button>
                    ))}
                </div>

                {/* Section label */}
                <div style={{ padding: "14px 18px 10px", flexShrink: 0 }}>
                    <div style={{ height: 1, background: "linear-gradient(90deg,#1e3a2f,transparent)" }} />
                </div>

                {/* Content */}
                <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                    {activeTab === "bronlar" && <BronlarTab myBrons={myBrons} />}
                    {activeTab === "profil" && (
                        <ProfilTab
                            userName={userName}
                            userEmail={userEmail}
                            userAvatar={userAvatar}
                            onProfileUpdate={onProfileUpdate}
                            showToast={showToast}
                        />
                    )}
                    {activeTab === "my-group" && <MyGroupPanel showToast={showToast} />}
                    {activeTab === "guruh" && <GuruhTab showToast={showToast} />}
                </div>

                {/* Footer / Logout */}
                <div style={{ padding: "16px 18px", borderTop: "1px solid var(--border-main)", background: "var(--bg-header)", flexShrink: 0 }}>
                    <button
                        onClick={onLogout}
                        style={{
                            width: "100%", padding: "11px", borderRadius: 12,
                            border: "1.5px solid #ef444433", background: "transparent",
                            color: "#ef4444", fontFamily: "Outfit", fontWeight: 800,
                            fontSize: 13, cursor: "pointer", transition: "all .2s",
                            display: "flex", alignItems: "center", justifyContent: "center", gap: 9,
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background="#ef444411"; e.currentTarget.style.borderColor="#ef444455"; }}
                        onMouseLeave={e => { e.currentTarget.style.background="transparent"; e.currentTarget.style.borderColor="#ef444433"; }}
                    >
                        <span>рџљЄ</span> Chiqish (Log Out)
                    </button>
                    <div style={{ textAlign: "center", marginTop: 10, color: "var(--text-dim)", fontSize: 9, fontWeight: 500, letterSpacing: "0.05em" }}>
                        UniSpace v1.2.0 вЂў Build 2024.04
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes slideInRight {
                    from { transform: translateX(120%); opacity: 0; }
                    to   { transform: translateX(0);    opacity: 1; }
                }
            `}</style>
        </>
    );
}



