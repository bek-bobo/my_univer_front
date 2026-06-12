export function StatusBadge({ status }) {
    const map = {
        active: ["var(--text-accent)", "A"],
        completed: ["#3b82f6", "C"],
        pending: ["#f59e0b", "P"],
        cancelled: ["#ef4444", "X"],
        admin: ["#a855f7", "AD"],
        student: ["var(--text-accent)", "ST"],
        user: ["var(--text-accent)", "U"],
        booked: ["#ef4444", "B"],
        free: ["var(--text-accent)", "F"],
        "Zone 1": ["#f59e0b", "1"],
        "Zone 2": ["var(--text-accent)", "2"],
        "Zone 3": ["#3b82f6", "3"],
    };
    const [color, icon] = map[status] || ["var(--text-dim)", "-"];

    const isVar = color.startsWith("var");
    const bg = isVar ? "rgba(34,197,94,0.08)" : color + "18";
    const border = isVar ? "rgba(34,197,94,0.2)" : color + "33";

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
                color,
                border: `1px solid ${border}`,
            }}
        >
            {icon} {status}
        </span>
    );
}

