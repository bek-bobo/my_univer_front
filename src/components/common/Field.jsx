export function Field({ label, icon, children }) {
    return (
        <div>
            <label
                style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#3d6b52",
                    display: "block",
                    marginBottom: 6,
                    textTransform: "uppercase",
                    letterSpacing: "0.07em",
                }}
            >
                {label}
            </label>
            <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontSize: 16 }}>{icon}</span>
                {children}
            </div>
        </div>
    );
}
