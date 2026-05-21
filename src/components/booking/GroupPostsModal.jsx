import { useState } from "react";
import { MOCK_GROUP_POSTS } from "../../data/mockData.js";
import { ZONES } from "../../data/zones.js";

/** Yurakshaklning icon-i — post uchun like */
function HeartIcon({ filled }) {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill={filled ? "#ef4444" : "none"} stroke={filled ? "#ef4444" : "#64748b"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
    );
}

function CommentIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
    );
}

/** Bitta post kartochkasi */
function PostCard({ post, zoneColor }) {
    const [liked, setLiked] = useState(false);
    const [likeCnt, setLikeCnt] = useState(post.likes);

    const toggleLike = () => {
        setLiked((p) => !p);
        setLikeCnt((c) => liked ? c - 1 : c + 1);
    };

    return (
        <div style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-main)",
            borderRadius: 16,
            overflow: "hidden",
            transition: "border-color .2s",
            boxShadow: "var(--shadow-main)",
        }}>
            {/* Post header */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px 10px" }}>
                <div style={{
                    width: 36, height: 36, borderRadius: 11,
                    background: `linear-gradient(135deg,${zoneColor}33,${zoneColor}11)`,
                    border: `1.5px solid ${zoneColor}44`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 18, flexShrink: 0,
                }}>
                    {post.avatar}
                </div>
                <div style={{ flex: 1 }}>
                    <div style={{ color: "var(--text-main)", fontWeight: 700, fontSize: 13 }}>{post.author}</div>
                    <div style={{ color: "var(--text-dim)", fontSize: 10, marginTop: 1 }}>{post.ts}</div>
                </div>
            </div>

            {/* Media */}
            {post.media && (
                <div style={{ position: "relative", overflow: "hidden" }}>
                    {post.media.type === "video" ? (
                        <div style={{ position: "relative" }}>
                            <img
                                src={post.media.url}
                                alt="Video thumbnail"
                                style={{ width: "100%", display: "block", objectFit: "cover", maxHeight: 220 }}
                                loading="lazy"
                            />
                            {/* Video play overlay */}
                            <div style={{
                                position: "absolute", inset: 0,
                                background: "#00000055",
                                display: "flex", alignItems: "center", justifyContent: "center",
                            }}>
                                <div style={{
                                    width: 52, height: 52, borderRadius: "50%",
                                    background: "#ffffff22",
                                    backdropFilter: "blur(6px)",
                                    border: "2px solid #ffffff44",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    fontSize: 22,
                                }}>▶</div>
                            </div>
                            <div style={{
                                position: "absolute", top: 8, right: 8,
                                background: "#ef4444cc",
                                borderRadius: 5, padding: "2px 7px",
                                fontSize: 9, fontWeight: 800, color: "white", letterSpacing: "0.05em",
                            }}>VIDEO</div>
                        </div>
                    ) : (
                        <img
                            src={post.media.url}
                            alt="Post media"
                            style={{ width: "100%", display: "block", objectFit: "cover", maxHeight: 220 }}
                            loading="lazy"
                        />
                    )}
                </div>
            )}

            {/* Text */}
            <div style={{ padding: "10px 14px 4px", color: "var(--text-main)", fontSize: 13, lineHeight: 1.55 }}>
                {post.text}
            </div>

            {/* Footer — like & comment */}
            <div style={{ display: "flex", gap: 16, padding: "8px 14px 12px", borderTop: "1px solid var(--border-dim)", marginTop: 10 }}>
                <button
                    onClick={toggleLike}
                    style={{
                        display: "flex", alignItems: "center", gap: 5,
                        background: liked ? "#ef444411" : "none",
                        border: liked ? "1px solid #ef444422" : "1px solid transparent",
                        borderRadius: 8, padding: "4px 10px",
                        cursor: "pointer", transition: "all .15s",
                        color: liked ? "#ef4444" : "#64748b",
                        fontSize: 12, fontFamily: "Outfit", fontWeight: 600,
                    }}
                >
                    <HeartIcon filled={liked} />
                    {likeCnt}
                </button>
                <div style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--text-dim)", fontSize: 12 }}>
                    <CommentIcon />
                    {post.comments}
                </div>
            </div>
        </div>
    );
}

/** Bron qilingan joyning group postlarini ko'rsatadigan modal */
export function GroupPostsModal({ place, zone, onClose }) {
    const zd = ZONES[zone];
    const posts = MOCK_GROUP_POSTS[place.group] || [];

    return (
        <div
            style={{
                position: "fixed", inset: 0,
                background: "rgba(0,0,0,0.6)",
                display: "flex", alignItems: "flex-end", justifyContent: "center",
                zIndex: 1000, padding: "0",
                backdropFilter: "blur(6px)",
            }}
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div style={{
                background: "var(--bg-app)",
                border: "1px solid var(--border-main)",
                borderRadius: "24px 24px 0 0",
                width: "100%", maxWidth: 520,
                maxHeight: "88vh",
                display: "flex", flexDirection: "column",
                overflow: "hidden",
                boxShadow: "var(--shadow-main)",
                animation: "slideUp .32s cubic-bezier(.16,1,.3,1)",
                transition: "background .3s",
            }}>
                {/* Pull handle */}
                <div style={{ display: "flex", justifyContent: "center", padding: "10px 0 0" }}>
                    <div style={{ width: 40, height: 4, borderRadius: 4, background: "var(--border-main)" }} />
                </div>

                {/* Header */}
                <div style={{
                    background: `linear-gradient(135deg,${zd.color}18,${zd.accent}0a)`,
                    borderBottom: `1px solid ${zd.color}22`,
                    padding: "14px 20px 16px",
                    display: "flex", alignItems: "center", gap: 12,
                }}>
                    <div style={{
                        width: 44, height: 44, borderRadius: 14,
                        background: `linear-gradient(135deg,${zd.color},${zd.accent})`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 20, flexShrink: 0,
                        boxShadow: `0 6px 20px ${zd.color}44`,
                    }}>
                        🏪
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 15 }}>{place.name}</div>
                        <div style={{ color: zd.color, fontSize: 11, marginTop: 2, fontWeight: 600 }}>
                            {place.group}
                        </div>
                        <div style={{ color: "var(--text-dim)", fontSize: 10, marginTop: 1 }}>
                            {zd.label} · {place.capacity} kishi · 🔴 Band
                        </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{
                            background: "#ef444418",
                            border: "1px solid #ef444433",
                            borderRadius: 8, padding: "3px 9px",
                            fontSize: 9, fontWeight: 800, color: "#ef4444", letterSpacing: "0.05em",
                        }}>
                            BAND
                        </div>
                        <button
                            onClick={onClose}
                            style={{
                                background: "var(--bg-input)", border: "none", borderRadius: 9,
                                color: "var(--text-dim)", cursor: "pointer",
                                width: 30, height: 30, fontSize: 16,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                transition: "all .15s",
                            }}
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* Posts section label */}
                <div style={{ padding: "14px 20px 8px", display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ color: "var(--text-dim)", fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                        {place.group} · Postlar
                    </div>
                    <div style={{
                        background: `${zd.color}22`, border: `1px solid ${zd.color}33`,
                        borderRadius: 6, padding: "1px 7px",
                        fontSize: 10, fontWeight: 800, color: zd.color,
                    }}>
                        {posts.length}
                    </div>
                </div>

                {/* Scrollable posts feed */}
                <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 24px", display: "flex", flexDirection: "column", gap: 12 }}>
                    {posts.length === 0 ? (
                        <div style={{
                            background: "var(--bg-input)", border: "1px solid var(--border-main)",
                            borderRadius: 16, padding: "44px 24px", textAlign: "center",
                        }}>
                            <div style={{ fontSize: 40, marginBottom: 10 }}>📭</div>
                            <div style={{ color: "var(--text-dim)", fontWeight: 600, fontSize: 14 }}>Hali post yo'q</div>
                            <div style={{ color: "var(--text-dim)", fontSize: 12, marginTop: 4, opacity: 0.8 }}>
                                {place.group} hali e'lon joylashmagan
                            </div>
                        </div>
                    ) : (
                        posts.map((post) => (
                            <PostCard key={post.id} post={post} zoneColor={zd.color} />
                        ))
                    )}
                </div>
            </div>

            <style>{`
                @keyframes slideUp {
                    from { transform: translateY(100%); opacity: 0; }
                    to   { transform: translateY(0);    opacity: 1; }
                }
            `}</style>
        </div>
    );
}
