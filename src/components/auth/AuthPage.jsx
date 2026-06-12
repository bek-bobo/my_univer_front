import { useState } from "react";
import { api } from "../../services/api.js";
import { setAccessToken, setRefreshToken, setUser } from "../../lib/authStorage.js";
import { getRoleForUi, getUserRoles } from "../../lib/roles.js";
import { Field } from "../common/Field.jsx";
import { Spinner } from "../common/Spinner.jsx";

export function AuthPage({ onLogin }) {
    const [mode, setMode] = useState("login");
    const [form, setForm] = useState({ name: "", surname: "", email: "", password: "" });
    const [loading, setLoad] = useState(false);
    const [showPw, setShowPw] = useState(false);
    const [error, setError] = useState("");

    const [otpOpen, setOtpOpen] = useState(false);
    const [otpCode, setOtpCode] = useState("");
    const [otpSending, setOtpSending] = useState(false);
    const [otpVerifying, setOtpVerifying] = useState(false);
    const [otpInfo, setOtpInfo] = useState("");
    const [otpError, setOtpError] = useState("");

    const OTP_NEUTRAL_MESSAGE = "Agar email ro‘yxatdan o‘tgan bo‘lsa, tasdiqlash kodi yuborildi.";

    const set = (k) => (e) => {
        setForm((f) => ({ ...f, [k]: e.target.value }));
        setError("");
        if (k === "email") {
            setOtpInfo("");
            setOtpError("");
        }
    };

    const resetOtpUi = () => {
        setOtpOpen(false);
        setOtpCode("");
        setOtpInfo("");
        setOtpError("");
        setOtpSending(false);
        setOtpVerifying(false);
    };

    const submit = async () => {
        const email = form.email.trim();
        if (!email || !form.password) {
            setError("Email va parolni kiriting.");
            return;
        }
        if (mode === "register") {
            if (!form.name.trim()) {
                setError("Ismni kiriting.");
                return;
            }
            if (!form.surname.trim()) {
                setError("Familiyani kiriting.");
                return;
            }
            if (form.password.length < 6) {
                setError("Parol kamida 6 ta belgidan iborat bo'lishi kerak.");
                return;
            }
        }
        setLoad(true);
        try {
            const data =
                mode === "login"
                    ? await api.login(email, form.password)
                    : await api.register({
                          name: form.name.trim(),
                          surname: form.surname.trim(),
                          email,
                          password: form.password,
                      });
            const accessToken = data.accessToken || data.token || null;
            const roleSource = data.user && typeof data.user === "object" ? { ...data.user, ...data } : data;
            const normalizedRole = getRoleForUi(roleSource, accessToken, data.role || "student");
            const normalizedRoles = getUserRoles(roleSource, accessToken);

            setAccessToken(accessToken);
            setRefreshToken(data.refreshToken || null);
            setUser({
                ...(data.user && typeof data.user === "object" ? data.user : {}),
                name: data.name,
                role: normalizedRole,
                ...(normalizedRoles.length > 0 ? { roles: normalizedRoles } : {}),
                userId: data.userId,
                email: data.email || email,
            });
            onLogin(normalizedRole, data.name, data.userId, data.email || email);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoad(false);
        }
    };

    const sendOtp = async () => {
        if (!form.email) {
            setOtpError("Email manzilini kiriting.");
            return;
        }

        setOtpSending(true);
        setOtpError("");
        setOtpInfo("");
        try {
            await api.sendOtp(form.email.trim());
            setOtpInfo(OTP_NEUTRAL_MESSAGE);
        } catch (e) {
            if (e?.status === 500) setOtpError("Serverda xatolik yuz berdi. Keyinroq urinib ko‘ring.");
            else setOtpError(e?.message || "Kod yuborib bo‘lmadi.");
        } finally {
            setOtpSending(false);
        }
    };

    const verifyOtp = async () => {
        if (!form.email) {
            setOtpError("Email manzilini kiriting.");
            return;
        }
        if (!otpCode.trim()) {
            setOtpError("Tasdiqlash kodini kiriting.");
            return;
        }

        setOtpVerifying(true);
        setOtpError("");
        setOtpInfo("");
        try {
            await api.verifyOtp(form.email.trim(), otpCode.trim());
            setOtpCode("");
            setOtpInfo("Kod muvaffaqiyatli tasdiqlandi.");
        } catch (e) {
            if (e?.status === 429) {
                setOtpError("Juda ko‘p noto‘g‘ri urinish. Birozdan keyin qayta urinib ko‘ring.");
            } else if (e?.status === 400 || e?.status === 401) {
                setOtpError("Kod noto‘g‘ri yoki muddati tugagan.");
            } else if (e?.status === 500) {
                setOtpError("Serverda xatolik yuz berdi. Keyinroq urinib ko‘ring.");
            } else {
                setOtpError(e?.message || "Kodni tasdiqlab bo‘lmadi.");
            }
        } finally {
            setOtpVerifying(false);
        }
    };

    return (
        <div
            style={{
                minHeight: "100vh",
                background: "var(--bg-app)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 16,
                position: "relative",
                overflow: "hidden",
            }}
        >
            {[
                { s: 340, x: "-12%", y: "-12%", c: "#22c55e" },
                { s: 220, x: "68%", y: "58%", c: "#16a34a" },
                { s: 160, x: "78%", y: "3%", c: "#f59e0b" },
            ].map((o, i) => (
                <div
                    key={i}
                    style={{
                        position: "absolute",
                        width: o.s,
                        height: o.s,
                        borderRadius: "50%",
                        background: `radial-gradient(circle,${o.c}14 0%,transparent 70%)`,
                        left: o.x,
                        top: o.y,
                        filter: "blur(50px)",
                        pointerEvents: "none",
                    }}
                />
            ))}
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    backgroundImage:
                        "linear-gradient(var(--text-accent) 1px,transparent 1px),linear-gradient(90deg,var(--text-accent) 1px,transparent 1px)",
                    backgroundSize: "44px 44px",
                    opacity: 0.05,
                }}
            />

            <div style={{ width: "100%", maxWidth: 420, position: "relative", zIndex: 1, animation: "floatUp .5s ease both" }}>
                <div
                    style={{
                        background: "var(--bg-card)",
                        border: "1px solid var(--border-main)",
                        borderRadius: 24,
                        overflow: "hidden",
                        boxShadow: "var(--shadow-main)",
                    }}
                >
                    <div
                        style={{
                            height: 3,
                            background: "linear-gradient(90deg,#22c55e,#f59e0b,#3b82f6,#22c55e)",
                            backgroundSize: "300% 100%",
                            animation: "shimmer 4s infinite",
                        }}
                    />

                    <div style={{ padding: "28px 28px 0", textAlign: "center" }}>
                        <div style={{ position: "relative", display: "inline-block", marginBottom: 16 }}>
                            <div
                                style={{
                                    width: 62,
                                    height: 62,
                                    borderRadius: 19,
                                    background: "linear-gradient(135deg,#22c55e,#16a34a)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: 30,
                                    margin: "0 auto",
                                    boxShadow: "0 8px 24px #22c55e44",
                                }}
                            >
                                🎓
                            </div>
                            <div
                                style={{
                                    position: "absolute",
                                    inset: -5,
                                    borderRadius: 24,
                                    border: "2px solid var(--text-accent)",
                                    animation: "pulse-ring 2s ease-out infinite",
                                }}
                            />
                        </div>
                        <div style={{ color: "var(--text-main)", fontWeight: 900, fontSize: 22, letterSpacing: "-0.03em" }}>UniSpace</div>
                        <div style={{ color: "var(--text-dim)", fontSize: 11, marginTop: 3, letterSpacing: "0.06em" }}>PLACE BOOKING SYSTEM</div>
                    </div>

                    <div style={{ padding: "20px 28px 0" }}>
                        <div style={{ display: "flex", background: "var(--bg-input)", borderRadius: 12, padding: 4, gap: 4 }}>
                            {["login", "register"].map((m) => (
                                <button
                                    key={m}
                                    className={`tab-btn ${mode === m ? "active" : "inactive"}`}
                                    onClick={() => {
                                        setMode(m);
                                        setError("");
                                        resetOtpUi();
                                    }}
                                >
                                    {m === "login" ? "Kirish" : "Ro'yxatdan o'tish"}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div style={{ padding: "20px 28px 28px", display: "flex", flexDirection: "column", gap: 14 }}>
                        {mode === "register" && (
                            <Field label="Ism" icon="👤">
                                <input className="inp" placeholder="Behzod" value={form.name} onChange={set("name")} />
                            </Field>
                        )}
                        {mode === "register" && (
                            <Field label="Familiya" icon="🏫">
                                <input className="inp" placeholder="Yashinov" value={form.surname} onChange={set("surname")} />
                            </Field>
                        )}
                        <Field label="Email" icon="✉️">
                            <input className="inp" type="email" placeholder="you@university.uz" value={form.email} onChange={set("email")} />
                        </Field>
                        <div>
                            <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-dim)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.07em" }}>Parol</label>
                            <div style={{ position: "relative" }}>
                                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontSize: 16 }}>🔒</span>
                                <input className="inp" type={showPw ? "text" : "password"} placeholder="••••••••" value={form.password} onChange={set("password")} style={{ paddingRight: 44 }} />
                                <button
                                    onClick={() => setShowPw((s) => !s)}
                                    style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 16, padding: 4, color: "var(--text-dim)" }}
                                >
                                    {showPw ? "🙈" : "👁️"}
                                </button>
                            </div>
                            {mode === "login" && (
                                <div style={{ textAlign: "right", marginTop: 6 }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setOtpOpen((prev) => !prev);
                                            setOtpInfo("");
                                            setOtpError("");
                                        }}
                                        style={{ background: "none", border: "none", color: "var(--text-accent)", fontSize: 12, cursor: "pointer", fontFamily: "Outfit" }}
                                    >
                                        Parolni unutdim?
                                    </button>
                                </div>
                            )}
                        </div>

                        {mode === "login" && otpOpen && (
                            <div style={{ background: "var(--bg-input)", border: "1px solid var(--border-main)", borderRadius: 10, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
                                <div style={{ color: "var(--text-dim)", fontSize: 11 }}>
                                    Emailga OTP yuborish va tasdiqlash.
                                </div>
                                <input
                                    className="inp"
                                    value={otpCode}
                                    onChange={(e) => {
                                        setOtpCode(e.target.value);
                                        setOtpError("");
                                    }}
                                    placeholder="OTP kod"
                                />
                                <div style={{ display: "flex", gap: 8 }}>
                                    <button
                                        type="button"
                                        onClick={sendOtp}
                                        disabled={otpSending || otpVerifying}
                                        style={{
                                            flex: 1,
                                            padding: "8px 10px",
                                            borderRadius: 9,
                                            border: "1px solid var(--border-main)",
                                            background: "transparent",
                                            color: "var(--text-dim)",
                                            fontFamily: "Outfit",
                                            fontSize: 12,
                                            fontWeight: 600,
                                            cursor: otpSending || otpVerifying ? "not-allowed" : "pointer",
                                        }}
                                    >
                                        {otpSending ? "Yuborilmoqda..." : "Kod yuborish"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={verifyOtp}
                                        disabled={otpVerifying || otpSending}
                                        style={{
                                            flex: 1,
                                            padding: "8px 10px",
                                            borderRadius: 9,
                                            border: "none",
                                            background: "linear-gradient(135deg,var(--text-accent),#16a34a)",
                                            color: "white",
                                            fontFamily: "Outfit",
                                            fontSize: 12,
                                            fontWeight: 700,
                                            cursor: otpVerifying || otpSending ? "not-allowed" : "pointer",
                                            opacity: otpVerifying || otpSending ? 0.7 : 1,
                                        }}
                                    >
                                        {otpVerifying ? "Tekshirilmoqda..." : "Kodni tekshirish"}
                                    </button>
                                </div>
                                {otpInfo && <div style={{ color: "#22c55e", fontSize: 11 }}>{otpInfo}</div>}
                                {otpError && <div style={{ color: "#ef4444", fontSize: 11 }}>{otpError}</div>}
                            </div>
                        )}

                        {error && (
                            <div style={{ background: "#ef444411", border: "1px solid #ef444433", borderRadius: 10, padding: "10px 14px", color: "#ef4444", fontSize: 13, display: "flex", gap: 8, alignItems: "center" }}>
                                ⚠️ {error}
                            </div>
                        )}

                        <button className="submit-btn" onClick={submit} disabled={loading}>
                            {loading ? (
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                                    <Spinner />
                                    {mode === "login" ? "Kirilmoqda..." : "Saqlanmoqda..."}
                                </span>
                            ) : mode === "login" ? (
                                "Kirish →"
                            ) : (
                                "Ro'yxatdan o'tish →"
                            )}
                        </button>

                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <div style={{ flex: 1, height: 1, background: "var(--border-main)" }} />
                            <span style={{ color: "var(--text-dim)", fontSize: 12 }}>yoki</span>
                            <div style={{ flex: 1, height: 1, background: "var(--border-main)" }} />
                        </div>
                        <div style={{ display: "flex", gap: 10 }}>
                            {["🌐 Google", "🎓 SSO"].map((t) => (
                                <button
                                    key={t}
                                    style={{
                                        flex: 1,
                                        padding: "10px",
                                        borderRadius: 10,
                                        border: "1.5px solid var(--border-main)",
                                        background: "var(--bg-input)",
                                        color: "var(--text-dim)",
                                        fontFamily: "Outfit",
                                        fontSize: 13,
                                        fontWeight: 600,
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: 6,
                                        transition: "all .2s",
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.borderColor = "var(--text-accent)";
                                        e.currentTarget.style.color = "var(--text-accent)";
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.borderColor = "var(--border-main)";
                                        e.currentTarget.style.color = "var(--text-dim)";
                                    }}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>

                        <div style={{ textAlign: "center", fontSize: 12, color: "var(--text-dim)" }}>
                            {mode === "login" ? "Akkaunt yo'qmi? " : "Akkaunting bormi? "}
                            <button
                                onClick={() => {
                                    setMode(mode === "login" ? "register" : "login");
                                    setError("");
                                    resetOtpUi();
                                }}
                                style={{ background: "none", border: "none", color: "var(--text-accent)", fontWeight: 700, cursor: "pointer", fontFamily: "Outfit", fontSize: 12 }}
                            >
                                {mode === "login" ? "Ro'yxatdan o't" : "Kirish"}
                            </button>
                        </div>
                        {mode === "login" && (
                            <div style={{ background: "var(--bg-input)", border: "1px solid var(--border-main)", borderRadius: 10, padding: "10px 14px", fontSize: 11, color: "var(--text-dim)" }}>
                                💡 <strong style={{ color: "var(--text-accent)" }}>Demo:</strong> <code style={{ color: "var(--text-accent)" }}>admin@uni.uz</code> → Admin Panel
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
