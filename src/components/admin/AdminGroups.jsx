import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, api } from "../../services/api.js";

const initialForm = {
    name: "",
    code: "",
    description: "",
    groupPic: "",
};

const initialInviteData = {
    groupId: "",
    inviteCode: "",
    expiresAt: "",
};

const safeString = (value) => (typeof value === "string" ? value.trim() : "");

const toNumber = (value) => {
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
};

const normalizeRole = (value) => {
    const normalized = safeString(value).toUpperCase();
    if (!normalized) return "";
    return normalized.replace(/^ROLE_/, "");
};

const collectRoles = (bucket, value) => {
    if (!value) return;

    if (typeof value === "string") {
        const items = value.split(/[\s,]+/).filter(Boolean);
        items.forEach((item) => {
            const role = normalizeRole(item);
            if (role) bucket.add(role);
        });
        return;
    }

    if (Array.isArray(value)) {
        value.forEach((item) => collectRoles(bucket, item));
        return;
    }

    if (typeof value === "object") {
        collectRoles(bucket, value.role);
        collectRoles(bucket, value.authority);
        collectRoles(bucket, value.name);
        collectRoles(bucket, value.value);
        collectRoles(bucket, value.roles);
        collectRoles(bucket, value.authorities);
    }
};

const pickGlobalRole = (source) => {
    const bucket = new Set();
    collectRoles(bucket, source);
    if (bucket.has("ADMIN")) return "ADMIN";
    if (bucket.has("USER")) return "USER";
    const first = [...bucket][0];
    return first || "UNKNOWN";
};

const formatDateTime = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString("uz-UZ");
};

const resolveName = (person) => {
    if (!person || typeof person !== "object") return "";
    const fullName = safeString(person.fullName);
    if (fullName) return fullName;

    const name = safeString(person.name);
    const surname = safeString(person.surname);
    if (name && surname) return `${name} ${surname}`;
    if (name) return name;
    if (surname) return surname;

    return safeString(person.email);
};

const normalizeGroupsPayload = (payload) => {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.content)) return payload.content;
    if (Array.isArray(payload?.groups)) return payload.groups;
    if (Array.isArray(payload?.data)) return payload.data;
    return [];
};

const normalizeMembersPayload = (payload) => {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.members)) return payload.members;
    if (Array.isArray(payload?.content)) return payload.content;
    if (Array.isArray(payload?.data)) return payload.data;
    return [];
};

const normalizeGroup = (dto, index) => {
    const leaderObj =
        typeof dto?.leader === "object" && dto?.leader !== null
            ? dto.leader
            : typeof dto?.leaderUser === "object" && dto?.leaderUser !== null
              ? dto.leaderUser
              : null;
    const leaderName = resolveName(leaderObj) || safeString(dto?.leaderName) || safeString(dto?.leaderFullName) || "-";
    const memberCount = toNumber(dto?.memberCount ?? dto?.membersCount ?? dto?.usersCount);
    return {
        id: dto?.id ?? dto?.groupId ?? `group-${index + 1}`,
        name: safeString(dto?.name) || `Group ${index + 1}`,
        code: safeString(dto?.code ?? dto?.groupCode),
        description: safeString(dto?.description),
        groupPic: safeString(dto?.groupPic ?? dto?.pictureUrl ?? dto?.imageUrl),
        leaderId: dto?.leaderId ?? leaderObj?.id ?? leaderObj?.userId ?? "",
        leaderName,
        memberCount: memberCount !== null ? memberCount : Array.isArray(dto?.members) ? dto.members.length : null,
        raw: dto,
    };
};

const normalizeMember = (dto, index) => {
    const nestedUser = typeof dto?.user === "object" && dto?.user !== null ? dto.user : {};
    const name = safeString(dto?.name ?? nestedUser.name);
    const surname = safeString(dto?.surname ?? nestedUser.surname);
    const fallbackName = resolveName(nestedUser);
    const globalRole = pickGlobalRole([
        dto?.globalRole,
        dto?.role,
        dto?.authority,
        dto?.authorities,
        nestedUser.role,
        nestedUser.roles,
        nestedUser.authority,
        nestedUser.authorities,
    ]);
    return {
        userId: dto?.userId ?? dto?.id ?? nestedUser.id ?? nestedUser.userId ?? `member-${index + 1}`,
        name: name || fallbackName || "-",
        surname: surname || "-",
        email: safeString(dto?.email ?? nestedUser.email) || "-",
        globalRole,
        membershipRole: normalizeRole(dto?.membershipRole ?? dto?.groupRole ?? dto?.roleInGroup) || "MEMBER",
        status: safeString(dto?.status ?? dto?.memberStatus ?? dto?.membershipStatus).toUpperCase() || "ACTIVE",
        joinedAtRaw: dto?.joinedAt ?? dto?.createdAt ?? dto?.membershipCreatedAt,
    };
};

const normalizeLeaderCandidate = (dto, index) => {
    const role = pickGlobalRole([dto?.role, dto?.roles, dto?.authority, dto?.authorities]);
    const fullName = resolveName(dto);
    return {
        id: dto?.id ?? dto?.userId ?? `user-${index + 1}`,
        name: fullName || `User ${index + 1}`,
        email: safeString(dto?.email) || "-",
        role,
    };
};

const normalizeInvitePayload = (payload, groupId) => ({
    groupId: String(groupId),
    inviteCode: safeString(payload?.inviteCode ?? payload?.code ?? payload?.token),
    expiresAt: payload?.expiresAt ?? payload?.expiryDate ?? payload?.expiredAt ?? "",
});

const formatGroupError = (error, fallback = "Group amali bajarilmadi.") => {
    if (!(error instanceof ApiError)) return error?.message || fallback;
    if (error.status === 401) return "Sessiya tugagan. Qayta kiring.";
    if (error.status === 403) return "Sizda group boshqarish uchun ruxsat yo'q.";
    if (error.status === 404) return "Group yoki user topilmadi.";
    if (error.status === 409) return error.message || "Konflikt mavjud.";
    if (error.status === 410) return error.message || "Invite code muddati tugagan.";
    if (error.status === 500) return "Serverda xatolik yuz berdi. Keyinroq urinib ko'ring.";
    return error.message || fallback;
};

const buildGroupPayload = (form) => {
    const payload = {
        name: safeString(form.name),
    };
    const code = safeString(form.code);
    const description = safeString(form.description);
    const groupPic = safeString(form.groupPic);
    if (code) payload.code = code;
    if (description) payload.description = description;
    if (groupPic) payload.groupPic = groupPic;
    return payload;
};

export function AdminGroups() {
    const [groups, setGroups] = useState([]);
    const [groupsLoading, setGroupsLoading] = useState(true);
    const [groupsError, setGroupsError] = useState("");

    const [form, setForm] = useState(initialForm);
    const [editingGroupId, setEditingGroupId] = useState("");
    const [savingGroup, setSavingGroup] = useState(false);
    const [deletingGroupId, setDeletingGroupId] = useState("");

    const [selectedGroupId, setSelectedGroupId] = useState("");
    const [membersOpen, setMembersOpen] = useState(false);
    const [members, setMembers] = useState([]);
    const [membersLoading, setMembersLoading] = useState(false);
    const [membersError, setMembersError] = useState("");
    const [removingMemberId, setRemovingMemberId] = useState("");

    const [leaderCandidates, setLeaderCandidates] = useState([]);
    const [leaderUsersLoading, setLeaderUsersLoading] = useState(false);
    const [leaderUsersError, setLeaderUsersError] = useState("");
    const [selectedLeaderUserId, setSelectedLeaderUserId] = useState("");
    const [assigningLeader, setAssigningLeader] = useState(false);

    const [inviteData, setInviteData] = useState(initialInviteData);
    const [inviteExpiresInDays, setInviteExpiresInDays] = useState("7");
    const [inviteLoading, setInviteLoading] = useState(false);
    const [inviteError, setInviteError] = useState("");

    const [actionMessage, setActionMessage] = useState("");
    const [actionError, setActionError] = useState("");

    const selectedGroup = useMemo(
        () => groups.find((group) => String(group.id) === String(selectedGroupId)) || null,
        [groups, selectedGroupId]
    );

    const clearActionState = () => {
        setActionMessage("");
        setActionError("");
    };

    const loadGroups = useCallback(async () => {
        setGroupsLoading(true);
        setGroupsError("");
        try {
            const payload = await api.getGroups();
            const normalized = normalizeGroupsPayload(payload).map(normalizeGroup);
            setGroups(normalized);
            setSelectedGroupId((currentGroupId) => {
                if (currentGroupId && !normalized.some((group) => String(group.id) === String(currentGroupId))) {
                    setMembers([]);
                    setMembersOpen(false);
                    setInviteData(initialInviteData);
                    return "";
                }
                return currentGroupId;
            });
        } catch (error) {
            setGroups([]);
            setGroupsError(formatGroupError(error, "Grouplarni yuklab bo'lmadi."));
        } finally {
            setGroupsLoading(false);
        }
    }, []);

    const loadLeaderCandidates = useCallback(async () => {
        setLeaderUsersLoading(true);
        setLeaderUsersError("");
        try {
            const users = await api.getUsers();
            const normalized = users.map(normalizeLeaderCandidate).filter((candidate) => candidate.role === "USER");
            setLeaderCandidates(normalized);
        } catch (error) {
            setLeaderCandidates([]);
            setLeaderUsersError(formatGroupError(error, "Leader tanlash uchun users ro'yxatini yuklab bo'lmadi."));
        } finally {
            setLeaderUsersLoading(false);
        }
    }, []);

    const loadMembers = useCallback(async (groupId) => {
        if (!groupId) return;
        setMembersLoading(true);
        setMembersError("");
        try {
            const payload = await api.getGroupMembers(groupId);
            const normalized = normalizeMembersPayload(payload).map(normalizeMember);
            setMembers(normalized);
        } catch (error) {
            setMembers([]);
            setMembersError(formatGroupError(error, "Group memberlarini yuklab bo'lmadi."));
        } finally {
            setMembersLoading(false);
        }
    }, []);

    useEffect(() => {
        loadGroups();
        loadLeaderCandidates();
    }, [loadGroups, loadLeaderCandidates]);

    const handleFormInput = (key) => (event) => {
        clearActionState();
        setForm((prev) => ({ ...prev, [key]: event.target.value }));
    };

    const resetForm = () => {
        setForm(initialForm);
        setEditingGroupId("");
    };

    const startCreate = () => {
        clearActionState();
        resetForm();
    };

    const startEdit = (group) => {
        clearActionState();
        setEditingGroupId(String(group.id));
        setForm({
            name: group.name || "",
            code: group.code || "",
            description: group.description || "",
            groupPic: group.groupPic || "",
        });
    };

    const handleSaveGroup = async () => {
        clearActionState();
        const payload = buildGroupPayload(form);
        if (!payload.name) {
            setActionError("Group nomi majburiy.");
            return;
        }

        setSavingGroup(true);
        try {
            if (editingGroupId) {
                await api.updateGroup(editingGroupId, payload);
                setActionMessage("Group muvaffaqiyatli yangilandi.");
            } else {
                await api.createGroup(payload);
                setActionMessage("Group muvaffaqiyatli yaratildi.");
            }

            resetForm();
            await loadGroups();
        } catch (error) {
            setActionError(formatGroupError(error, "Groupni saqlab bo'lmadi."));
        } finally {
            setSavingGroup(false);
        }
    };

    const handleDeleteGroup = async (group) => {
        clearActionState();
        const approved = window.confirm(`${group.name} groupini o'chirishni tasdiqlaysizmi?`);
        if (!approved) return;

        setDeletingGroupId(String(group.id));
        try {
            await api.deleteGroup(group.id);
            setActionMessage("Group o'chirildi.");
            if (String(selectedGroupId) === String(group.id)) {
                setSelectedGroupId("");
                setMembers([]);
                setMembersOpen(false);
                setInviteData(initialInviteData);
            }
            await loadGroups();
        } catch (error) {
            setActionError(formatGroupError(error, "Groupni o'chirib bo'lmadi."));
        } finally {
            setDeletingGroupId("");
        }
    };

    const handleOpenMembers = async (group) => {
        clearActionState();
        setSelectedGroupId(String(group.id));
        setMembersOpen(true);
        await loadMembers(group.id);
    };

    const handleOpenLeaderAction = async (group) => {
        clearActionState();
        setSelectedGroupId(String(group.id));
        setSelectedLeaderUserId("");
        if (!leaderCandidates.length && !leaderUsersLoading) {
            await loadLeaderCandidates();
        }
    };

    const handleAssignLeader = async () => {
        if (!selectedGroup) return;
        if (!selectedLeaderUserId) {
            setActionError("Leader uchun USER tanlang.");
            return;
        }

        clearActionState();
        setAssigningLeader(true);
        try {
            await api.assignGroupLeader(selectedGroup.id, selectedLeaderUserId);
            setActionMessage("Leader muvaffaqiyatli biriktirildi.");
            await loadGroups();
            if (membersOpen) {
                await loadMembers(selectedGroup.id);
            }
        } catch (error) {
            setActionError(formatGroupError(error, "Leaderni biriktirib bo'lmadi."));
        } finally {
            setAssigningLeader(false);
        }
    };

    const handleOpenInviteAction = (group) => {
        clearActionState();
        setSelectedGroupId(String(group.id));
        setInviteError("");
        setInviteData(initialInviteData);
    };

    const handleGenerateInviteCode = async () => {
        if (!selectedGroup) return;
        clearActionState();
        setInviteError("");
        setInviteLoading(true);
        const days = Number(inviteExpiresInDays);
        const safeDays = Number.isFinite(days) && days > 0 ? Math.floor(days) : 7;

        try {
            const payload = await api.generateGroupInviteCode(selectedGroup.id, { expiresInDays: safeDays });
            const normalized = normalizeInvitePayload(payload, selectedGroup.id);
            setInviteData(normalized);
            setActionMessage("Invite code yaratildi.");
        } catch (error) {
            setInviteData(initialInviteData);
            setInviteError(formatGroupError(error, "Invite code yaratib bo'lmadi."));
        } finally {
            setInviteLoading(false);
        }
    };

    const handleCopyInviteCode = async () => {
        if (!inviteData.inviteCode) return;
        clearActionState();
        try {
            await navigator.clipboard.writeText(inviteData.inviteCode);
            setActionMessage("Invite code nusxalandi.");
        } catch {
            setActionError("Invite code ni nusxalashda xatolik yuz berdi.");
        }
    };

    const handleRemoveMember = async (member) => {
        if (!selectedGroup) return;

        if (member.membershipRole === "LEADER") {
            setMembersError("Leaderni avval almashtiring.");
            return;
        }

        setMembersError("");
        setRemovingMemberId(String(member.userId));
        try {
            await api.removeGroupMember(selectedGroup.id, member.userId);
            setActionMessage("Member groupdan olib tashlandi.");
            await Promise.all([loadMembers(selectedGroup.id), loadGroups()]);
        } catch (error) {
            setMembersError(formatGroupError(error, "Memberni groupdan o'chirib bo'lmadi."));
        } finally {
            setRemovingMemberId("");
        }
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div
                style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border-main)",
                    borderRadius: 13,
                    padding: 12,
                    boxShadow: "var(--shadow-main)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                }}
            >
                <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 13 }}>
                    {editingGroupId ? "Groupni yangilash" : "Yangi group yaratish"}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 8 }}>
                    <input className="inp" placeholder="Name (required)" value={form.name} onChange={handleFormInput("name")} />
                    <input className="inp" placeholder="Code (optional)" value={form.code} onChange={handleFormInput("code")} />
                    <input className="inp" placeholder="Description (optional)" value={form.description} onChange={handleFormInput("description")} />
                    <input className="inp" placeholder="Group Pic URL (optional)" value={form.groupPic} onChange={handleFormInput("groupPic")} />
                </div>

                <div style={{ display: "flex", gap: 7 }}>
                    <button
                        className="action-btn"
                        disabled={savingGroup}
                        onClick={handleSaveGroup}
                        style={{
                            borderColor: "var(--text-accent)33",
                            background: "var(--text-accent)11",
                            color: "var(--text-accent)",
                        }}
                    >
                        {savingGroup ? "Saqlanmoqda..." : editingGroupId ? "Yangilash" : "Yaratish"}
                    </button>
                    {editingGroupId && (
                        <button
                            className="action-btn"
                            onClick={startCreate}
                            style={{
                                borderColor: "var(--border-main)",
                                background: "var(--bg-input)",
                                color: "var(--text-dim)",
                            }}
                        >
                            Bekor qilish
                        </button>
                    )}
                </div>

                {actionMessage && <div style={{ color: "#22c55e", fontSize: 11 }}>{actionMessage}</div>}
                {actionError && <div style={{ color: "#ef4444", fontSize: 11 }}>{actionError}</div>}
            </div>

            <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-main)", borderRadius: 14, overflow: "hidden", boxShadow: "var(--shadow-main)" }}>
                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 980 }}>
                        <thead>
                            <tr style={{ background: "var(--bg-input)" }}>
                                {["Name", "Code", "Description", "Leader", "Members", "Actions"].map((head) => (
                                    <th
                                        key={head}
                                        style={{
                                            padding: "8px 15px",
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
                            {groupsLoading && (
                                <tr>
                                    <td colSpan={6} style={{ padding: "14px 15px", color: "var(--text-dim)", fontSize: 11 }}>
                                        Loading groups...
                                    </td>
                                </tr>
                            )}

                            {!groupsLoading && groupsError && (
                                <tr>
                                    <td colSpan={6} style={{ padding: "12px 15px", color: "#ef4444", fontSize: 11 }}>
                                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                                            <span>{groupsError}</span>
                                            <button
                                                type="button"
                                                className="action-btn"
                                                onClick={loadGroups}
                                                style={{ borderColor: "#ef444455", color: "#ef4444", background: "transparent" }}
                                            >
                                                Qayta urinish
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            )}

                            {!groupsLoading && !groupsError && groups.length === 0 && (
                                <tr>
                                    <td colSpan={6} style={{ padding: "14px 15px", color: "var(--text-dim)", fontSize: 11 }}>
                                        Hozircha group mavjud emas.
                                    </td>
                                </tr>
                            )}

                            {!groupsLoading &&
                                !groupsError &&
                                groups.map((group) => (
                                    <tr key={group.id} className="data-row">
                                        <td style={{ padding: "12px 15px", color: "var(--text-main)", fontSize: 12, fontWeight: 700 }}>{group.name}</td>
                                        <td style={{ padding: "12px 15px", color: "var(--text-dim)", fontSize: 11 }}>{group.code || "-"}</td>
                                        <td style={{ padding: "12px 15px", color: "var(--text-dim)", fontSize: 11 }}>{group.description || "-"}</td>
                                        <td style={{ padding: "12px 15px", color: "var(--text-dim)", fontSize: 11 }}>{group.leaderName || "-"}</td>
                                        <td style={{ padding: "12px 15px", color: "var(--text-dim)", fontSize: 11 }}>
                                            {group.memberCount !== null ? group.memberCount : "-"}
                                        </td>
                                        <td style={{ padding: "10px 15px" }}>
                                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                                <button
                                                    className="action-btn"
                                                    onClick={() => startEdit(group)}
                                                    style={{
                                                        borderColor: "var(--text-accent)33",
                                                        background: "var(--text-accent)11",
                                                        color: "var(--text-accent)",
                                                    }}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    className="action-btn"
                                                    disabled={deletingGroupId === String(group.id)}
                                                    onClick={() => handleDeleteGroup(group)}
                                                    style={{ borderColor: "#ef444433", background: "#ef444411", color: "#ef4444" }}
                                                >
                                                    {deletingGroupId === String(group.id) ? "Deleting..." : "Delete"}
                                                </button>
                                                <button
                                                    className="action-btn"
                                                    onClick={() => handleOpenMembers(group)}
                                                    style={{ borderColor: "var(--border-main)", background: "var(--bg-input)", color: "var(--text-main)" }}
                                                >
                                                    Members
                                                </button>
                                                <button
                                                    className="action-btn"
                                                    onClick={() => handleOpenLeaderAction(group)}
                                                    style={{ borderColor: "var(--border-main)", background: "var(--bg-input)", color: "var(--text-main)" }}
                                                >
                                                    Assign Leader
                                                </button>
                                                <button
                                                    className="action-btn"
                                                    onClick={() => handleOpenInviteAction(group)}
                                                    style={{ borderColor: "var(--border-main)", background: "var(--bg-input)", color: "var(--text-main)" }}
                                                >
                                                    Invite Code
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {selectedGroup && (
                <div
                    style={{
                        background: "var(--bg-card)",
                        border: "1px solid var(--border-main)",
                        borderRadius: 13,
                        padding: 12,
                        boxShadow: "var(--shadow-main)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                    }}
                >
                    <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 13 }}>
                        Tanlangan group: {selectedGroup.name}
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 10 }}>
                        <div style={{ border: "1px solid var(--border-main)", borderRadius: 10, padding: 10, background: "var(--bg-input)" }}>
                            <div style={{ color: "var(--text-main)", fontWeight: 700, fontSize: 12, marginBottom: 7 }}>Leader biriktirish</div>
                            {leaderUsersLoading ? (
                                <div style={{ color: "var(--text-dim)", fontSize: 11 }}>Users yuklanmoqda...</div>
                            ) : (
                                <>
                                    <select
                                        className="inp"
                                        value={selectedLeaderUserId}
                                        onChange={(event) => setSelectedLeaderUserId(event.target.value)}
                                        style={{ paddingLeft: 16 }}
                                    >
                                        <option value="">USER tanlang</option>
                                        {leaderCandidates.map((candidate) => (
                                            <option key={candidate.id} value={candidate.id}>
                                                {candidate.name} ({candidate.email}) - {candidate.role}
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        className="action-btn"
                                        onClick={handleAssignLeader}
                                        disabled={assigningLeader || !selectedLeaderUserId}
                                        style={{
                                            marginTop: 8,
                                            borderColor: "var(--text-accent)33",
                                            background: "var(--text-accent)11",
                                            color: "var(--text-accent)",
                                        }}
                                    >
                                        {assigningLeader ? "Biriktirilmoqda..." : "Leaderni biriktirish"}
                                    </button>
                                    {leaderUsersError && <div style={{ marginTop: 6, color: "#ef4444", fontSize: 11 }}>{leaderUsersError}</div>}
                                    {!leaderUsersError && !leaderCandidates.length && (
                                        <div style={{ marginTop: 6, color: "var(--text-dim)", fontSize: 11 }}>
                                            Leader uchun USER roli bilan foydalanuvchi topilmadi.
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        <div style={{ border: "1px solid var(--border-main)", borderRadius: 10, padding: 10, background: "var(--bg-input)" }}>
                            <div style={{ color: "var(--text-main)", fontWeight: 700, fontSize: 12, marginBottom: 7 }}>Invite code</div>
                            <div style={{ display: "flex", gap: 7, alignItems: "center" }}>
                                <input
                                    className="inp"
                                    type="number"
                                    min="1"
                                    value={inviteExpiresInDays}
                                    onChange={(event) => setInviteExpiresInDays(event.target.value)}
                                    style={{ maxWidth: 120, paddingLeft: 16 }}
                                />
                                <button
                                    className="action-btn"
                                    onClick={handleGenerateInviteCode}
                                    disabled={inviteLoading}
                                    style={{
                                        borderColor: "var(--text-accent)33",
                                        background: "var(--text-accent)11",
                                        color: "var(--text-accent)",
                                    }}
                                >
                                    {inviteLoading ? "Yaratilmoqda..." : "Generate"}
                                </button>
                            </div>
                            {inviteError && <div style={{ marginTop: 6, color: "#ef4444", fontSize: 11 }}>{inviteError}</div>}
                            {inviteData.inviteCode && String(inviteData.groupId) === String(selectedGroup.id) && (
                                <div style={{ marginTop: 8, color: "var(--text-main)", fontSize: 11, display: "flex", flexDirection: "column", gap: 6 }}>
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
                    </div>

                    <div style={{ border: "1px solid var(--border-main)", borderRadius: 10, overflow: "hidden" }}>
                        <div style={{ padding: "9px 11px", background: "var(--bg-input)", borderBottom: "1px solid var(--border-main)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                            <div style={{ color: "var(--text-main)", fontWeight: 700, fontSize: 12 }}>Group members</div>
                            <button
                                className="action-btn"
                                onClick={async () => {
                                    setMembersOpen(true);
                                    await loadMembers(selectedGroup.id);
                                }}
                                style={{ borderColor: "var(--border-main)", background: "transparent", color: "var(--text-main)" }}
                            >
                                Refresh
                            </button>
                        </div>

                        {!membersOpen && (
                            <div style={{ padding: "12px", color: "var(--text-dim)", fontSize: 11 }}>
                                Membersni ko'rish uchun "Members" tugmasidan foydalaning.
                            </div>
                        )}

                        {membersOpen && membersLoading && (
                            <div style={{ padding: "12px", color: "var(--text-dim)", fontSize: 11 }}>Members yuklanmoqda...</div>
                        )}

                        {membersOpen && !membersLoading && membersError && (
                            <div style={{ padding: "12px", color: "#ef4444", fontSize: 11 }}>{membersError}</div>
                        )}

                        {membersOpen && !membersLoading && !membersError && members.length === 0 && (
                            <div style={{ padding: "12px", color: "var(--text-dim)", fontSize: 11 }}>
                                Bu groupda hali memberlar yo'q.
                            </div>
                        )}

                        {membersOpen && !membersLoading && !membersError && members.length > 0 && (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>
                                    <thead>
                                        <tr style={{ background: "var(--bg-input)" }}>
                                            {["Name", "Surname", "Email", "Global Role", "Membership Role", "Status", "Joined", "Action"].map((head) => (
                                                <th
                                                    key={head}
                                                    style={{
                                                        padding: "8px 11px",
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
                                        {members.map((member) => {
                                            const isLeader = member.membershipRole === "LEADER";
                                            const isRemoving = removingMemberId === String(member.userId);
                                            return (
                                                <tr key={member.userId} className="data-row">
                                                    <td style={{ padding: "10px 11px", color: "var(--text-main)", fontSize: 11 }}>{member.name}</td>
                                                    <td style={{ padding: "10px 11px", color: "var(--text-dim)", fontSize: 11 }}>{member.surname}</td>
                                                    <td style={{ padding: "10px 11px", color: "var(--text-dim)", fontSize: 11 }}>{member.email}</td>
                                                    <td style={{ padding: "10px 11px", color: "var(--text-dim)", fontSize: 11 }}>{member.globalRole}</td>
                                                    <td style={{ padding: "10px 11px", color: "var(--text-dim)", fontSize: 11 }}>{member.membershipRole}</td>
                                                    <td style={{ padding: "10px 11px", color: "var(--text-dim)", fontSize: 11 }}>{member.status}</td>
                                                    <td style={{ padding: "10px 11px", color: "var(--text-dim)", fontSize: 11 }}>
                                                        {formatDateTime(member.joinedAtRaw)}
                                                    </td>
                                                    <td style={{ padding: "10px 11px" }}>
                                                        <button
                                                            className="action-btn"
                                                            disabled={isLeader || isRemoving}
                                                            onClick={() => handleRemoveMember(member)}
                                                            title={isLeader ? "Leaderni avval almashtiring." : "Memberni o'chirish"}
                                                            style={{
                                                                borderColor: isLeader ? "var(--border-main)" : "#ef444433",
                                                                background: isLeader ? "var(--bg-input)" : "#ef444411",
                                                                color: isLeader ? "var(--text-dim)" : "#ef4444",
                                                            }}
                                                        >
                                                            {isLeader
                                                                ? "Leaderni avval almashtiring."
                                                                : isRemoving
                                                                  ? "O'chirilmoqda..."
                                                                  : "Remove"}
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
