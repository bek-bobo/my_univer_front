import { useRef, useState } from "react";
import { ApiError, api } from "../../services/api.js";
import { getAccessToken, getUser } from "../../lib/authStorage.js";
import { isAdmin } from "../../lib/roles.js";

const formatVideoError = (error) => {
    if (!(error instanceof ApiError)) return error?.message || "Video amali bajarilmadi.";
    if (error.status === 401) return "Sessiya tugagan. Qayta kiring.";
    if (error.status === 403) return "Sizda video yuklash/o'chirish uchun ruxsat yo'q";
    if (error.status === 404) return "Video topilmadi.";
    if (error.status === 413) return "Video fayl hajmi juda katta";
    if (error.status === 400) return error.message || "Noto'g'ri video fayl yoki so'rov.";
    if (error.status === 500) return "Serverda xatolik yuz berdi. Keyinroq urinib ko'ring.";
    return error.message || "Video amali bajarilmadi.";
};

const formatBytes = (bytes) => {
    const size = Number(bytes);
    if (!Number.isFinite(size) || size < 1) return "0 B";
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    if (size < 1024 * 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    return `${(size / (1024 * 1024 * 1024)).toFixed(1)} GB`;
};

const formatDateTime = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString("uz-UZ");
};

const renderVideoCard = (video, { canManage, busyDeleteId, onDelete }) => (
    <div
        key={video.id}
        style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-main)",
            borderRadius: 12,
            padding: 12,
            boxShadow: "var(--shadow-main)",
            display: "flex",
            flexDirection: "column",
            gap: 10,
        }}
    >
        <div style={{ color: "var(--text-main)", fontWeight: 700, fontSize: 12 }}>{video.originalFileName || "Video"}</div>
        <div style={{ color: "var(--text-dim)", fontSize: 11, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            <div>ID: {video.id || "-"}</div>
            <div>Type: {video.contentType || "-"}</div>
            <div>Size: {formatBytes(video.sizeBytes)}</div>
            <div>Public: {video.publicAccess ? "Ha" : "Yo'q"}</div>
            <div style={{ gridColumn: "1 / -1" }}>Created: {formatDateTime(video.createdAt)}</div>
        </div>
        {video.id && (
            <video
                controls
                src={api.getVideoStreamUrl(video.id)}
                style={{
                    width: "100%",
                    borderRadius: 10,
                    border: "1px solid var(--border-main)",
                    background: "black",
                }}
            />
        )}
        {canManage && (
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                    className="action-btn"
                    onClick={() => onDelete(video.id)}
                    disabled={busyDeleteId === video.id}
                    style={{
                        borderColor: "#ef444433",
                        background: "#ef444411",
                        color: "#ef4444",
                    }}
                >
                    {busyDeleteId === video.id ? "O'chirilmoqda..." : "Delete"}
                </button>
            </div>
        )}
    </div>
);

export function AdminVideos() {
    const user = getUser() || {};
    const canManage = isAdmin(user, getAccessToken());
    const fileInputRef = useRef(null);

    const [selectedFile, setSelectedFile] = useState(null);
    const [publicAccess, setPublicAccess] = useState(true);
    const [metadataId, setMetadataId] = useState("");
    const [videos, setVideos] = useState([]);
    const [loadingUpload, setLoadingUpload] = useState(false);
    const [loadingMetadata, setLoadingMetadata] = useState(false);
    const [deleteId, setDeleteId] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    if (!canManage) {
        return (
            <div
                style={{
                    background: "#f59e0b11",
                    border: "1px solid #f59e0b33",
                    borderRadius: 11,
                    padding: "10px 12px",
                    color: "#f59e0b",
                    fontSize: 12,
                }}
            >
                Siz admin emassiz. Video boshqaruv oynasi yashirilgan.
            </div>
        );
    }

    const clearMessages = () => {
        setSuccessMessage("");
        setErrorMessage("");
    };

    const addOrReplaceVideo = (video) => {
        if (!video?.id) return;
        setVideos((prev) => [video, ...prev.filter((item) => item.id !== video.id)]);
    };

    const handleUpload = async () => {
        clearMessages();
        if (!selectedFile) {
            setErrorMessage("Video fayl tanlang.");
            return;
        }
        if (!selectedFile.type || !selectedFile.type.startsWith("video/")) {
            setErrorMessage("Faqat video fayl yuklash mumkin.");
            return;
        }

        setLoadingUpload(true);
        try {
            const uploaded = await api.uploadVideo(selectedFile, { publicAccess });
            addOrReplaceVideo(uploaded);
            setMetadataId(uploaded.id || "");
            setSelectedFile(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
            setSuccessMessage("Video muvaffaqiyatli yuklandi.");
        } catch (error) {
            setErrorMessage(formatVideoError(error));
        } finally {
            setLoadingUpload(false);
        }
    };

    const handleFetchMetadata = async () => {
        clearMessages();
        const trimmed = metadataId.trim();
        if (!trimmed) {
            setErrorMessage("Metadata uchun video ID kiriting.");
            return;
        }

        setLoadingMetadata(true);
        try {
            const metadata = await api.getVideoMetadata(trimmed);
            addOrReplaceVideo(metadata);
            setSuccessMessage("Video metadata olindi.");
        } catch (error) {
            setErrorMessage(formatVideoError(error));
        } finally {
            setLoadingMetadata(false);
        }
    };

    const handleDelete = async (id) => {
        clearMessages();
        if (!id) {
            setErrorMessage("Video ID topilmadi.");
            return;
        }

        setDeleteId(id);
        try {
            await api.deleteVideo(id);
            setVideos((prev) => prev.filter((video) => video.id !== id));
            setSuccessMessage("Video o'chirildi.");
        } catch (error) {
            setErrorMessage(formatVideoError(error));
        } finally {
            setDeleteId("");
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
                <div style={{ color: "var(--text-main)", fontWeight: 800, fontSize: 13 }}>Video Upload (Admin)</div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="video/*"
                        onChange={(event) => {
                            clearMessages();
                            setSelectedFile(event.target.files?.[0] || null);
                        }}
                        style={{ color: "var(--text-main)", fontSize: 12 }}
                    />
                    <label style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-dim)", fontSize: 12 }}>
                        <input
                            type="checkbox"
                            checked={publicAccess}
                            onChange={(event) => {
                                clearMessages();
                                setPublicAccess(event.target.checked);
                            }}
                        />
                        Public access
                    </label>
                    <button
                        className="action-btn"
                        onClick={handleUpload}
                        disabled={loadingUpload}
                        style={{
                            borderColor: "var(--text-accent)33",
                            background: "var(--text-accent)11",
                            color: "var(--text-accent)",
                        }}
                    >
                        {loadingUpload ? "Yuklanmoqda..." : "Upload"}
                    </button>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                    <input
                        className="inp"
                        placeholder="Video ID orqali metadata olish"
                        value={metadataId}
                        onChange={(event) => {
                            clearMessages();
                            setMetadataId(event.target.value);
                        }}
                        style={{ maxWidth: 300 }}
                    />
                    <button
                        className="action-btn"
                        onClick={handleFetchMetadata}
                        disabled={loadingMetadata}
                        style={{
                            borderColor: "var(--border-main)",
                            background: "var(--bg-input)",
                            color: "var(--text-main)",
                        }}
                    >
                        {loadingMetadata ? "Yuklanmoqda..." : "Get metadata"}
                    </button>
                </div>

                {successMessage && <div style={{ color: "#22c55e", fontSize: 11 }}>{successMessage}</div>}
                {errorMessage && <div style={{ color: "#ef4444", fontSize: 11 }}>{errorMessage}</div>}
            </div>

            {videos.length === 0 ? (
                <div
                    style={{
                        background: "var(--bg-card)",
                        border: "1px solid var(--border-main)",
                        borderRadius: 12,
                        padding: 14,
                        color: "var(--text-dim)",
                        fontSize: 12,
                    }}
                >
                    Hozircha video yo'q. Yuklashdan keyin metadata va preview shu yerda ko'rinadi.
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(270px,1fr))", gap: 10 }}>
                    {videos.map((video) =>
                        renderVideoCard(video, {
                            canManage,
                            busyDeleteId: deleteId,
                            onDelete: handleDelete,
                        })
                    )}
                </div>
            )}
        </div>
    );
}
