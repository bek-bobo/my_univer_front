export function StatusBadge({ status }) {
    const map = {
        active: ["var(--text-accent)", "🟢"],
        completed: ["#3b82f6", "✅"],
        pending: ["#f59e0b", "⏳"],
        cancelled: ["#ef4444", "❌"],
        admin: ["#a855f7", "🛡️"],
        student: ["var(--text-accent)", "🎓"],
        booked: ["#ef4444", "🔴"],
        free: ["var(--text-accent)", "🟢"],
        "Zone 1": ["#f59e0b", "①"],
        "Zone 2": ["var(--text-accent)", "②"],
        "Zone 3": ["#3b82f6", "③"],
    };
    const [c, ic] = map[status] || ["var(--text-dim)", "·"];
    
    // Fallback logic for opacity/glass effect with CSS variables
    const isVar = c.startsWith("var");
    const bg = isVar ? "rgba(34,197,94,0.08)" : c + "18";
    const border = isVar ? "rgba(34,197,94,0.2)" : c + "33";

    return (
        <span
            style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "3px 10px",
                borderRadius: 20,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                background: bg,
                color: c,
                border: `1px solid ${border}`,
            }}
        >
            {ic} {status}
        </span>
    );
}
