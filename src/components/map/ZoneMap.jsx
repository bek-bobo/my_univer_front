import { useMemo, useRef } from "react";
import { ZONES } from "../../data/zones.js";

const VIEWBOX = {
    minX: -25,
    minY: -5,
    width: 180,
    height: 110,
};

const FREE_CLR = "#22c55e";
const FREE_STROKE = "#86efac";
const BOOKED_CLR = "#ef4444";
const SEL_RING = "#fbbf24";
const PREVIEW_CLR = "#f59e0b";
const STALL_OUTER_INSET = 2.55;
const TRAPEZOID_INNER_GAP = 1.95;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function seatParts(face) {
    const bw = 4.4;
    const bh = 1.05;
    const r = 1.5;
    const d = 1.35;
    const angles = {
        n: 0,
        ne: 45,
        e: 90,
        se: 135,
        s: 180,
        sw: 225,
        w: 270,
        nw: 315,
    };

    return {
        bar: { x: -bw / 2, y: d, w: bw, h: bh },
        cx: 0,
        cy: -d - r * 0.35,
        rot: angles[face] || 0,
    };
}

export function ZoneMap({
    zone,
    zoneData,
    selected,
    booked,
    onSelect,
    onViewGroup,
    editable = false,
    onMapClick,
    previewMarker = null,
    selectedZone = null,
    existingPlaces = null,
    blockedMarkerIds = null,
    collisionMessage = "",
}) {
    const svgRef = useRef(null);
    const zd = zoneData || ZONES[zone];
    const bookedSet = booked instanceof Set ? booked : new Set(Array.isArray(booked) ? booked : []);
    const blockedSet = useMemo(() => {
        if (blockedMarkerIds instanceof Set) return blockedMarkerIds;
        if (Array.isArray(blockedMarkerIds)) return new Set(blockedMarkerIds);
        return new Set();
    }, [blockedMarkerIds]);

    const places = Array.isArray(existingPlaces) ? existingPlaces : zd?.places || [];
    if (!zd) return null;

    const handleSvgClick = (event) => {
        if (!editable || typeof onMapClick !== "function") return;
        const svg = svgRef.current;
        if (!svg || typeof svg.createSVGPoint !== "function") return;

        const ctm = svg.getScreenCTM();
        if (!ctm) return;

        const point = svg.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        const svgPoint = point.matrixTransform(ctm.inverse());

        const x = clamp(svgPoint.x, VIEWBOX.minX, VIEWBOX.minX + VIEWBOX.width);
        const y = clamp(svgPoint.y, VIEWBOX.minY, VIEWBOX.minY + VIEWBOX.height);

        onMapClick({
            x: Number(x.toFixed(2)),
            y: Number(y.toFixed(2)),
            zone: selectedZone ?? zone,
        });
    };

    return (
        <div style={{ borderRadius: 20, overflow: "hidden", border: `2px solid ${zd.color}22`, background: "var(--bg-card)", boxShadow: "var(--shadow-main)" }}>
            <div style={{ background: `linear-gradient(90deg,${zd.color},${zd.accent})`, padding: "8px 16px", display: "flex", alignItems: "center", gap: 9 }}>
                <span style={{ fontSize: 17, color: "white" }}>Map</span>
                <div>
                    <div style={{ color: "white", fontWeight: 800, fontSize: 13 }}>{zd.label}</div>
                    <div style={{ color: "#ffffff99", fontSize: 10 }}>{zd.subtitle}</div>
                </div>
            </div>

            <svg
                ref={svgRef}
                onClick={handleSvgClick}
                viewBox={`${VIEWBOX.minX} ${VIEWBOX.minY} ${VIEWBOX.width} ${VIEWBOX.height}`}
                preserveAspectRatio="xMidYMid meet"
                style={{
                    width: "100%",
                    height: "auto",
                    aspectRatio: "180 / 110",
                    maxHeight: 400,
                    display: "block",
                    margin: "0 auto",
                    cursor: editable ? "crosshair" : "default",
                }}
            >
                <defs>
                    <filter id={`map-marker-glow-${zone}`} x="-120%" y="-120%" width="340%" height="340%">
                        <feGaussianBlur stdDeviation="0.65" result="blur" />
                        <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                    {zd.blocks?.map((b, i) =>
                        b.type === "trapezoid" ? (
                            <clipPath key={`clip-${zone}-${i}`} id={`map-clip-${zone}-${i}`}>
                                <polygon points={b.pts} />
                            </clipPath>
                        ) : null
                    )}
                </defs>

                {zd.blocks?.map((b, i) => (
                    <g key={i}>
                        {b.type === "stall_rect" &&
                            (() => {
                                const inset = b.inset ?? STALL_OUTER_INSET;
                                const ix = b.x + inset;
                                const iy = b.y + inset;
                                const iw = b.w - 2 * inset;
                                const ih = b.h - 2 * inset;
                                const rx = b.innerRx ?? Math.min(5.5, iw * 0.14);
                                return (
                                    <>
                                        <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke={b.color} strokeWidth=".28" strokeOpacity=".42" />
                                        <rect x={ix} y={iy} width={iw} height={ih} rx={rx} ry={rx} fill={b.color} fillOpacity=".09" stroke={b.color} strokeWidth=".22" strokeOpacity=".38" />
                                    </>
                                );
                            })()}
                        {b.type === "trapezoid" &&
                            b.inner &&
                            (() => {
                                const g = TRAPEZOID_INNER_GAP;
                                const ix = b.inner.x + g;
                                const iy = b.inner.y + g;
                                const iw = Math.max(0.8, b.inner.w - 2 * g);
                                const ih = Math.max(0.8, b.inner.h - 2 * g);
                                const rx = Math.max(1.1, b.inner.rx * Math.min(iw / b.inner.w, ih / b.inner.h));
                                return (
                                    <>
                                        <polygon points={b.pts} fill="none" stroke={b.color} strokeWidth=".28" strokeOpacity=".42" />
                                        <rect x={ix} y={iy} width={iw} height={ih} rx={rx} ry={rx} fill={b.color} fillOpacity=".09" stroke={b.color} strokeWidth=".22" strokeOpacity=".38" clipPath={`url(#map-clip-${zone}-${i})`} />
                                    </>
                                );
                            })()}
                        {b.type === "rect" && <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="2.5" fill={b.color} fillOpacity=".1" stroke={b.color} strokeWidth=".35" strokeOpacity=".5" />}
                        {b.type === "polygon" && !b.inner && <polygon points={b.pts} fill={b.color} fillOpacity=".1" stroke={b.color} strokeWidth=".35" strokeOpacity=".5" />}
                        {b.label && (
                            <text x={b.lx} y={b.ly} textAnchor="middle" dominantBaseline="middle" fontSize="2.55" fill={b.color} fillOpacity=".38" fontWeight="800" fontFamily="Outfit" letterSpacing=".06em">
                                {b.label}
                            </text>
                        )}
                    </g>
                ))}

                {zd.walls?.map((w, i) => (
                    <line key={i} x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#475569" strokeWidth=".5" strokeOpacity=".72" />
                ))}

                {zd.wallLabels?.map((l, i) => (
                    <text key={i} x={l.x} y={l.y} textAnchor="middle" dominantBaseline="middle" fontSize={l.size || 2.35} fill="#64748b" fontWeight="800" fontFamily="Outfit" letterSpacing=".06em" transform={l.rot ? `rotate(${l.rot},${l.x},${l.y})` : ""}>
                        {l.text}
                    </text>
                ))}

                {zd.zoneMark && (
                    <text x={zd.zoneMark.x} y={zd.zoneMark.y} textAnchor="middle" dominantBaseline="middle" fontSize="8.2" fill="#475569" fontWeight="900" fontFamily="Outfit" opacity=".82">
                        {zd.zoneMark.n}
                    </text>
                )}

                {zd.mapDecor?.map((d, i) => {
                    if (d.t !== "diamond") return null;
                    return <polygon key={i} points={`${d.x},${d.y - 1.15} ${d.x + 1.15},${d.y} ${d.x},${d.y + 1.15} ${d.x - 1.15},${d.y}`} fill="#1e293b" stroke="#0f172a" strokeWidth=".15" />;
                })}

                {places.map((p) => {
                    const isBooked = bookedSet.has(p.id);
                    const isSelected = selected?.id === p.id;
                    const isBlocked = blockedSet.has(p.id);
                    const dotFill = isBooked ? BOOKED_CLR : FREE_CLR;
                    const dotStroke = isBooked ? "#7f1d1d" : isSelected ? "#fde68a" : FREE_STROKE;
                    const markerType = p.marker || "poi";
                    const m = markerType === "seat" ? seatParts(p.face || "n") : null;
                    const lyMap = { n: -9, s: 11, e: 4, w: -13, ne: -11, se: 11, sw: 11, nw: -11 };
                    const ly = markerType === "seat" ? lyMap[p.face] || -10 : -10;
                    const glowF = `url(#map-marker-glow-${zone})`;
                    const shortName = p.name?.length > 18 ? `${p.name.slice(0, 17)}...` : p.name;

                    const handleMarkerClick = () => {
                        if (editable) return;
                        if (isBooked) onViewGroup?.(p);
                        else onSelect?.(p);
                    };

                    return (
                        <g
                            key={p.id}
                            data-place-marker="true"
                            style={{ cursor: editable ? "default" : "pointer" }}
                            onClick={handleMarkerClick}
                            transform={`translate(${p.x},${p.y})`}
                            title={p.name}
                        >
                            {isSelected && <circle r="8.2" fill="none" stroke={SEL_RING} strokeWidth="0.65" opacity=".9" />}
                            {isBlocked && <circle r="3.3" fill="none" stroke={PREVIEW_CLR} strokeWidth="0.7" opacity=".95" />}

                            {markerType === "seat" && m && (
                                <g transform={m.rot ? `rotate(${m.rot})` : undefined}>
                                    <rect x={m.bar.x} y={m.bar.y} width={m.bar.w} height={m.bar.h} rx=".4" fill={isBooked ? "#78350f" : "#fcd34d"} stroke={isBooked ? "#451a03" : "#f59e0b"} strokeWidth=".16" opacity={isBooked ? 0.42 : 0.95} />
                                    <circle cx={m.cx} cy={m.cy} r="1.65" fill={dotFill} stroke={dotStroke} strokeWidth=".38" filter={!isBooked ? glowF : undefined} />
                                </g>
                            )}

                            {markerType === "poi" && <circle r="1.65" fill={dotFill} stroke={dotStroke} strokeWidth=".42" filter={!isBooked ? glowF : undefined} />}
                            {(!p.marker || markerType === "default") && <circle r="1.65" fill={dotFill} stroke={dotStroke} strokeWidth=".42" filter={!isBooked ? glowF : undefined} />}

                            {!isBooked && isSelected && (!p.marker || markerType === "default") && (
                                <text textAnchor="middle" dominantBaseline="middle" fontSize="4.2" fill="#14532d" fontWeight="900">
                                    ✓
                                </text>
                            )}

                            {isSelected && (
                                <text y={ly} textAnchor="middle" fontSize="2.85" fill="#fde68a" fontWeight="700" style={{ pointerEvents: "none", fontFamily: "Outfit" }}>
                                    {shortName}
                                </text>
                            )}
                        </g>
                    );
                })}

                {previewMarker && (
                    <g transform={`translate(${previewMarker.x},${previewMarker.y})`} pointerEvents="none">
                        <circle r="4.4" fill="none" stroke={PREVIEW_CLR} strokeWidth="1" />
                        <circle r="2.2" fill={PREVIEW_CLR} fillOpacity="0.55" stroke="#fef3c7" strokeWidth="0.55" />
                        <text y="-6.3" textAnchor="middle" fontSize="2.4" fill={PREVIEW_CLR} fontWeight="800" style={{ fontFamily: "Outfit" }}>
                            Yangi
                        </text>
                    </g>
                )}
            </svg>

            <div style={{ display: "flex", gap: 12, padding: "6px 14px 10px", flexWrap: "wrap", alignItems: "center" }}>
                {[
                    ["Bo'sh", FREE_CLR],
                    ["Tanlangan", SEL_RING],
                    ["Band", BOOKED_CLR],
                ].map(([label, color]) => (
                    <div key={label} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9, color: "var(--text-dim)" }}>
                        <div style={{ width: 7, height: 7, borderRadius: "50%", background: color, boxShadow: `0 0 4px ${color}99`, border: `1px solid ${color}55` }} />
                        {label}
                    </div>
                ))}
                {editable && (
                    <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9, color: "var(--text-dim)" }}>
                        <div style={{ width: 7, height: 7, borderRadius: "50%", border: `1px solid ${PREVIEW_CLR}`, background: `${PREVIEW_CLR}66` }} />
                        Yangi
                    </div>
                )}
            </div>
            {editable && collisionMessage && (
                <div style={{ padding: "0 14px 10px", color: "#ef4444", fontSize: 11 }}>{collisionMessage}</div>
            )}
        </div>
    );
}

