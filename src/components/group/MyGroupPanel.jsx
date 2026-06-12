import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, api } from "../../services/api.js";

const safeString = (value) => (typeof value === "string" ? value.trim() : "");

const normalizeRole = (value) => {
    const role = safeString(value).toUpperCase();
    if (!role) return "";
    return role.replace(/^ROLE_/, "");
};

const normalizeMembershipRole = (value) => (normalizeRole(value) === "LEADER" ? "LEADER" : "MEMBER");

const toNumber = (value) => {
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
};

const formatDateTime = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString("uz-UZ");
};

const formatMyGroupError = (error, fallback = "Group ma'lumotlarini yuklab bo'lmadi.") => {
    if (!(error instanceof ApiError)) return error?.message || fallback;
    if (error.status === 401) return "Sessiya tugagan. Qayta kiring.";
    if (error.status === 403) return "Sizda bu amal uchun ruxsat yo'q.";
    if (error.status === 404) return "Siz hali hech qanday groupga qo'shilmagansiz.";
    if (error.status === 410) return error.message || "Invite code muddati tugagan.";
    if (error.status === 500) return "Serverda xatolik yuz berdi. Keyinroq urinib ko'ring.";
    return error.message || fallback;
};

const formatJoinError = (error) => {
    if (!(error instanceof ApiError)) return error?.message || "Groupga qo'shilib bo'lmadi.";
    const errorCode = safeString(error.errorCode).toUpperCase();

    if (error.status === 401) return "Sessiya tugagan. Qayta kiring.";
    if (error.status === 403) return "Siz bu groupga qo'shila olmaysiz.";
    if (error.status === 404 || errorCode === "INVITE_CODE_INVALID") return "Invite code noto'g'ri.";
    if (error.status === 410 || errorCode === "INVITE_CODE_EXPIRED") return "Invite code muddati tugagan.";
    if (error.status === 409 && errorCode === "USER_ALREADY_IN_GROUP") return "Siz allaqachon boshqa groupdasiz.";
    if (error.status === 409 && errorCode === "GROUP_MEMBER_ALREADY_EXISTS") return "Siz allaqachon shu groupdasiz.";
    if (error.status === 500) return "Serverda xatolik yuz berdi. Keyinroq urinib ko'ring.";
    return error.message || "Groupga qo'shilib bo'lmadi.";
};

const normalizeMyGroupDto = (dto) => {
    const groupId = dto?.groupId ?? dto?.id ?? "";
    const leaderObj =
        typeof dto?.leader === "object" && dto?.leader !== null
            ? dto.leader
            : typeof dto?.leaderUser === "object" && dto?.leaderUser !== null
              ? dto.leaderUser
              : null;
    const leaderName = safeString(
        [
            safeString(leaderObj?.name),
            safeString(leaderObj?.surname),
        ]
            .filter(Boolean)
            .join(" ")
    );

    const memberCount = toNumber(dto?.memberCount ?? dto?.membersCount ?? dto?.usersCount);

    return {
        groupId: String(groupId),
        name: safeString(dto?.name) || "-",
        code: safeString(dto?.code) || "-",
        description: safeString(dto?.description) || "-",
        groupPic: safeString(dto?.groupPic ?? dto?.pictureUrl ?? dto?.imageUrl),
        membershipRole: normalizeMembershipRole(dto?.membershipRole ?? dto?.role),
        membershipStatus: normalizeRole(dto?.membershipStatus ?? dto?.status) || "ACTIVE",
        leaderName: leaderName || "-",
        leaderEmail: safeString(leaderObj?.email) || "-",
        memberCount: memberCount !== null ? memberCount : "-",
        joinedAt: dto?.joinedAt ?? dto?.membershipCreatedAt ?? dto?.createdAt ?? "",
    };
};

const normalizeGroupMember = (dto, index) => {
    const nestedUser = typeof dto?.user === "object" && dto?.user !== null ? dto.user : {};
    const firstName = safeString(dto?.name ?? nestedUser.name);
    const surname = safeString(dto?.surname ?? nestedUser.surname);
    const joinedAtRaw = dto?.joinedAt ?? dto?.createdAt ?? dto?.membershipCreatedAt;

    return {
        id: String(dto?.userId ?? dto?.id ?? nestedUser.id ?? `member-${index + 1}`),
        name: firstName || "-",
        surname: surname || "-",
        email: safeString(dto?.email ?? nestedUser.email) || "-",
        globalRole: normalizeRole(dto?.globalRole ?? dto?.role ?? nestedUser.role ?? dto?.authority ?? nestedUser.authority) || "UNKNOWN",
        membershipRole: normalizeMembershipRole(dto?.membershipRole ?? dto?.groupRole ?? dto?.roleInGroup),
        status: normalizeRole(dto?.status ?? dto?.membershipStatus ?? dto?.memberStatus) || "ACTIVE",
        joinedAt: joinedAtRaw,
    };
};

const normalizeInviteDto = (dto) => ({
    groupId: String(dto?.groupId ?? ""),
    groupName: safeString(dto?.groupName ?? dto?.name),
    inviteCode: safeString(dto?.inviteCode ?? dto?.code),
    expiresAt: dto?.expiresAt ?? dto?.expiryDate ?? dto?.expiredAt ?? "",
});

export function MyGroupPanel({ showToast }) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [noGroup, setNoGroup] = useState(false);
    const [group, setGroup] = useState(null);

    const [membersLoading, setMembersLoading] = useState(false);
    const [membersError, setMembersError] = useState("");
    const [members, setMembers] = useState([]);

    const [inviteExpiresInDays, setInviteExpiresInDays] = useState("7");
    const [inviteLoading, setInviteLoading] = useState(false);
    const [inviteError, setInviteError] = useState("");
    const [inviteData, setInviteData] = useState(null);

    const [actionMessage, setActionMessage] = useState("");
    const [joinInviteCode, setJoinInviteCode] = useState("");
    const [joinLoading, setJoinLoading] = useState(false);
    const [joinError, setJoinError] = useState("");
    const [joinSuccess, setJoinSuccess] = useState("");

    const isLeader = useMemo(() => group?.membershipRole === "LEADER", [group?.membershipRole]);
    const groupId = group?.groupId || "";

    const loadMyGroup = useCallback(async () => {
        setLoading(true);
        setError("");
        setNoGroup(false);
        try {
            const payload = await api.getMyGroup();
            setGroup(normalizeMyGroupDto(payload));
        } catch (err) {
            if (err instanceof ApiError && err.status === 404) {
                setNoGroup(true);
                setGroup(null);
                return;
            }
            setError(formatMyGroupError(err));
            setGroup(null);
        } finally {
            setLoading(false);
        }
    }, []);

    const loadMyGroupMembers = useCallback(async () => {
        setMembersLoading(true);
        setMembersError("");
        try {
            const payload = await api.getMyGroupMembers();
            const normalized = (Array.isArray(payload) ? payload : payload?.data || payload?.content || []).map(normalizeGroupMember);
            setMembers(normalized);
        } catch (err) {
            setMembers([]);
            setMembersError(formatMyGroupError(err, "Memberlar ro'yxatini yuklab bo'lmadi."));
        } finally {
            setMembersLoading(false);
        }
    }, []);

    useEffect(() => {
        loadMyGroup();
    }, [loadMyGroup]);

    useEffect(() => {
        if (!groupId || !isLeader) {
            setMembers([]);
            setMembersError("");
            return;
        }
        loadMyGroupMembers();
    }, [groupId, isLeader, loadMyGroupMembers]);

    const handleGenerateInviteCode = async () => {
        setInviteError("");
        setActionMessage("");
        setInviteLoading(true);
        const days = Number(inviteExpiresInDays);
        const safeDays = Number.isFinite(days) && days > 0 ? Math.floor(days) : 7;

        try {
            const payload = await api.generateMyGroupInviteCode({ expiresInDays: safeDays });
            const normalized = normalizeInviteDto(payload);
            setInviteData(normalized);
            setActionMessage("Invite code yaratildi.");
        } catch (err) {
            setInviteData(null);
            setInviteError(formatMyGroupError(err, "Invite code yaratib bo'lmadi."));
        } finally {
            setInviteLoading(false);
        }
    };

    const handleCopyInviteCode = async () => {
        if (!inviteData?.inviteCode) return;
        setInviteError("");
        setActionMessage("");
        try {
            await navigator.clipboard.writeText(inviteData.inviteCode);
            if (typeof showToast === "function") {
                showToast("Invite code nusxalandi!");
            }
            setActionMessage("Invite code nusxalandi.");
        } catch {
            setInviteError("Invite code ni nusxalab bo'lmadi.");
        }
    };

    const handleJoinByInviteCode = async () => {
        const safeInviteCode = safeString(joinInviteCode).toUpperCase();
        if (!safeInviteCode) return;

        setJoinLoading(true);
        setJoinError("");
        setJoinSuccess("");
        try {
            await api.joinGroupByInviteCode(safeInviteCode);
            setJoinInviteCode("");
            setJoinSuccess("Groupga muvaffaqiyatli qo'shildingiz.");
            if (typeof showToast === "function") {
                showToast("Groupga muvaffaqiyatli qo'shildingiz.");
            }
            await loadMyGroup();
        } catch (err) {
            setJoinError(formatJoinError(err));
        } finally {
            setJoinLoading(false);
        }
    };

    return (
        <div style={{ padding: "0 18px 24px", flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ color: "var(--text-dim)", fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Mening Groupim
            </div>

            {loading && (
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 12, padding: 14, color: "var(--text-dim)", fontSize: 12 }}>
                    Group ma'lumotlari yuklanmoqda...
                </div>
            )}

            {!loading && error && (
                <div style={{ background: "#ef444411", border: "1px solid #ef444433", borderRadius: 12, padding: 12, color: "#ef4444", fontSize: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <span>{error}</span>
                    <button
                        className="action-btn"
                        onClick={loadMyGroup}
                        style={{ borderColor: "#ef444455", color: "#ef4444", background: "transparent" }}
                    >
                        Qayta urinish
                    </button>
                </div>
            )}

            {!loading && !error && joinSuccess && (
                <div style={{ background: "#22c55e11", border: "1px solid #22c55e33", borderRadius: 12, padding: 10, color: "#22c55e", fontSize: 12 }}>
                    {joinSuccess}
                </div>
            )}

            {!loading && !error && noGroup && (
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 12, padding: 14, color: "var(--text-dim)", fontSize: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                    <div>Siz hali hech qanday groupga qo'shilmagansiz.</div>
                    <div>Leader bergan invite codeni kiriting.</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                        <label style={{ color: "var(--text-main)", fontWeight: 700, fontSize: 11 }}>Invite code</label>
                        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                            <input
                                className="inp"
                                value={joinInviteCode}
                                onChange={(event) => {
                                    setJoinInviteCode(event.target.value.toUpperCase());
                                    setJoinError("");
                                    setJoinSuccess("");
                                }}
                                placeholder="CS204-7K9Q2M"
                                style={{ flex: 1, minWidth: 190, paddingLeft: 16 }}
                            />
                            <button
                                className="action-btn"
                                onClick={handleJoinByInviteCode}
                                disabled={joinLoading || !safeString(joinInviteCode)}
                                style={{
                                    borderColor: "var(--text-accent)33",
                                    background: "var(--text-accent)11",
                                    color: "var(--text-accent)",
                                }}
                            >
                                {joinLoading ? "Qo'shilmoqda..." : "Groupga qo'shilish"}
                            </button>
                        </div>
                    </div>
                    {joinError && <div style={{ color: "#ef4444", fontSize: 11 }}>{joinError}</div>}
                    {joinSuccess && <div style={{ color: "#22c55e", fontSize: 11 }}>{joinSuccess}</div>}
                </div>
            )}

            {!loading && !error && !noGroup && group && (
                <>
                    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 13, padding: 12, boxShadow: "var(--shadow-main)", display: "flex", flexDirection: "column", gap: 8 }}>
                        <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 13 }}>{group.name}</div>
                        {group.groupPic && (
                            <div style={{ borderRadius: 10, overflow: "hidden", border: "1px solid var(--border-main)" }}>
                                <img src={group.groupPic} alt="group" style={{ width: "100%", maxHeight: 150, objectFit: "cover", display: "block" }} />
                            </div>
                        )}
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 7, color: "var(--text-dim)", fontSize: 11 }}>
                            <div><strong style={{ color: "var(--text-main)" }}>Code:</strong> {group.code}</div>
                            <div><strong style={{ color: "var(--text-main)" }}>Role:</strong> {group.membershipRole}</div>
                            <div><strong style={{ color: "var(--text-main)" }}>Status:</strong> {group.membershipStatus}</div>
                            <div><strong style={{ color: "var(--text-main)" }}>Members:</strong> {group.memberCount}</div>
                            <div><strong style={{ color: "var(--text-main)" }}>Leader:</strong> {group.leaderName}</div>
                            <div><strong style={{ color: "var(--text-main)" }}>Leader Email:</strong> {group.leaderEmail}</div>
                            <div style={{ gridColumn: "1 / -1" }}>
                                <strong style={{ color: "var(--text-main)" }}>Description:</strong> {group.description}
                            </div>
                            <div style={{ gridColumn: "1 / -1" }}>
                                <strong style={{ color: "var(--text-main)" }}>Joined At:</strong> {formatDateTime(group.joinedAt)}
                            </div>
                        </div>
                    </div>

                    {isLeader ? (
                        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 13, padding: 12, boxShadow: "var(--shadow-main)", display: "flex", flexDirection: "column", gap: 10 }}>
                            <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 13 }}>Invite Code</div>
                            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                <input
                                    className="inp"
                                    type="number"
                                    min="1"
                                    value={inviteExpiresInDays}
                                    onChange={(event) => setInviteExpiresInDays(event.target.value)}
                                    style={{ maxWidth: 130, paddingLeft: 16 }}
                                />
                                <button
                                    className="action-btn"
                                    onClick={handleGenerateInviteCode}
                                    disabled={inviteLoading}
                                    style={{ borderColor: "var(--text-accent)33", background: "var(--text-accent)11", color: "var(--text-accent)" }}
                                >
                                    {inviteLoading ? "Yaratilmoqda..." : "Invite code yaratish"}
                                </button>
                            </div>

                            {inviteError && <div style={{ color: "#ef4444", fontSize: 11 }}>{inviteError}</div>}
                            {actionMessage && <div style={{ color: "#22c55e", fontSize: 11 }}>{actionMessage}</div>}

                            {inviteData?.inviteCode && (
                                <div style={{ background: "var(--bg-input)", border: "1px solid var(--border-main)", borderRadius: 10, padding: 10, color: "var(--text-main)", fontSize: 11, display: "flex", flexDirection: "column", gap: 6 }}>
                                    <div>
                                        <strong>Code:</strong> {inviteData.inviteCode}
                                    </div>
                                    <div>
                                        <strong>Expires:</strong> {formatDateTime(inviteData.expiresAt)}
                                    </div>
                                    <button
                                        className="action-btn"
                                        onClick={handleCopyInviteCode}
                                        style={{ width: "fit-content", borderColor: "var(--border-main)", background: "transparent", color: "var(--text-main)" }}
                                    >
                                        Copy
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : null}

                    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 13, padding: 12, boxShadow: "var(--shadow-main)", display: "flex", flexDirection: "column", gap: 10 }}>
                        <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 13 }}>Memberlar</div>

                        {!isLeader && (
                            <div style={{ color: "var(--text-dim)", fontSize: 12 }}>
                                Memberlar ro'yxati faqat group leader uchun mavjud.
                            </div>
                        )}

                        {isLeader && membersLoading && (
                            <div style={{ color: "var(--text-dim)", fontSize: 12 }}>Memberlar yuklanmoqda...</div>
                        )}

                        {isLeader && !membersLoading && membersError && (
                            <div style={{ color: "#ef4444", fontSize: 12 }}>{membersError}</div>
                        )}

                        {isLeader && !membersLoading && !membersError && members.length === 0 && (
                            <div style={{ color: "var(--text-dim)", fontSize: 12 }}>Bu groupda hali memberlar yo'q.</div>
                        )}

                        {isLeader && !membersLoading && !membersError && members.length > 0 && (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
                                    <thead>
                                        <tr style={{ background: "var(--bg-input)" }}>
                                            {["Name", "Surname", "Email", "Global Role", "Membership Role", "Status", "Joined At"].map((head) => (
                                                <th
                                                    key={head}
                                                    style={{
                                                        padding: "8px 10px",
                                                        textAlign: "left",
                                                        fontSize: 10,
                                                        fontWeight: 700,
                                                        color: "var(--text-dim)",
                                                        textTransform: "uppercase",
                                                        letterSpacing: "0.07em",
                                                    }}
                                                >
                                                    {head}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {members.map((member) => (
                                            <tr key={member.id} className="data-row">
                                                <td style={{ padding: "10px", color: "var(--text-main)", fontSize: 11 }}>{member.name}</td>
                                                <td style={{ padding: "10px", color: "var(--text-dim)", fontSize: 11 }}>{member.surname}</td>
                                                <td style={{ padding: "10px", color: "var(--text-dim)", fontSize: 11 }}>{member.email}</td>
                                                <td style={{ padding: "10px", color: "var(--text-dim)", fontSize: 11 }}>{member.globalRole}</td>
                                                <td style={{ padding: "10px", color: "var(--text-dim)", fontSize: 11 }}>{member.membershipRole}</td>
                                                <td style={{ padding: "10px", color: "var(--text-dim)", fontSize: 11 }}>{member.status}</td>
                                                <td style={{ padding: "10px", color: "var(--text-dim)", fontSize: 11 }}>{formatDateTime(member.joinedAt)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
