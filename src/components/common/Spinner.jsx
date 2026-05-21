export function Spinner() {
    return (
        <span
            style={{
                width: 15,
                height: 15,
                border: "2px solid #ffffff44",
                borderTopColor: "white",
                borderRadius: "50%",
                display: "inline-block",
                animation: "spin .7s linear infinite",
            }}
        />
    );
}
