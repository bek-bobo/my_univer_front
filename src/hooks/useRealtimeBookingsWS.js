import { useState, useEffect, useRef, useCallback } from "react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { ZONES } from "../data/zones.js";
import { USE_MOCK, WS_URL } from "../config/constants.js";
import { AUTH_CHANGED_EVENT, getAccessToken } from "../lib/authStorage.js";

const RECONNECT_DELAY_MS = 4500;
const BOOKING_RESPONSE_TIMEOUT_MS = 12000;

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

const toSockJsUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("ws://")) return "http://" + url.slice(5);
    if (url.startsWith("wss://")) return "https://" + url.slice(6);
    return url;
};

const parseMessageBody = (rawBody) => {
    if (typeof rawBody !== "string") return rawBody ?? null;
    const trimmed = rawBody.trim();
    if (!trimmed) return null;
    try {
        return JSON.parse(trimmed);
    } catch {
        return trimmed;
    }
};

const toMessageObject = (payload) => {
    if (!isObject(payload)) return null;
    if (isObject(payload.data)) return payload.data;
    return payload;
};

const toSnapshotIds = (payload) => {
    if (Array.isArray(payload)) return payload;
    const body = toMessageObject(payload);
    if (!body) return null;
    if (Array.isArray(body.bookedPlaceIds)) return body.bookedPlaceIds;
    if (body.type === "bookings" && Array.isArray(body.bookedPlaceIds)) return body.bookedPlaceIds;
    return null;
};

const toToggleUpdate = (payload) => {
    const body = toMessageObject(payload);
    if (!body || !body.placeId) return null;

    let isBooked = null;
    if (typeof body.booked === "boolean") isBooked = body.booked;
    if (typeof body.available === "boolean") isBooked = !body.available;
    if (typeof body.status === "string") {
        const upper = body.status.toUpperCase();
        if (["BOOKED", "ACTIVE", "RESERVED"].includes(upper)) isBooked = true;
        if (["FREE", "AVAILABLE", "RELEASED", "CANCELLED"].includes(upper)) isBooked = false;
    }
    return { placeId: body.placeId, isBooked };
};

const toBookingResponse = (payload) => {
    if (typeof payload === "string") {
        const lower = payload.toLowerCase();
        const success = !(lower.includes("error") || lower.includes("fail") || lower.includes("xato"));
        return { success, message: payload, placeId: null, raw: payload };
    }

    const body = toMessageObject(payload);
    if (!body) return { success: true, message: "", placeId: null, raw: payload };

    let success = true;
    if (typeof body.success === "boolean") success = body.success;
    else if (typeof body.status === "string") {
        const upper = body.status.toUpperCase();
        success = !["ERROR", "FAILED", "REJECTED", "DENIED"].includes(upper);
    } else if (body.error || body.errorCode) {
        success = false;
    }

    const placeId = body.placeId ?? payload?.placeId ?? null;
    const message = body.message || body.error || body.errorCode || "";

    return { success, message, placeId, raw: payload };
};

/** Real vaqt band qilish (STOMP/SockJS yoki mock) */
export function useRealtimeBookingsWS(userId, setBooked) {
    const [wsStatus, setWsStatus] = useState("disconnected");
    const [authVersion, setAuthVersion] = useState(0);

    const clientRef = useRef(null);
    const reconnectTimerRef = useRef(null);
    const pendingByPlaceRef = useRef(new Map());
    const pendingQueueRef = useRef([]);

    const applyServer = useCallback(
        (ids) => {
            if (Array.isArray(ids)) setBooked(new Set(ids));
        },
        [setBooked]
    );

    const clearReconnectTimer = useCallback(() => {
        if (reconnectTimerRef.current) {
            clearTimeout(reconnectTimerRef.current);
            reconnectTimerRef.current = null;
        }
    }, []);

    const removePendingEntry = useCallback((entry) => {
        const bucket = pendingByPlaceRef.current.get(entry.placeId) || [];
        const nextBucket = bucket.filter((item) => item !== entry);
        if (nextBucket.length > 0) pendingByPlaceRef.current.set(entry.placeId, nextBucket);
        else pendingByPlaceRef.current.delete(entry.placeId);

        pendingQueueRef.current = pendingQueueRef.current.filter((item) => item !== entry);
        if (entry.timeoutId) clearTimeout(entry.timeoutId);
    }, []);

    const rejectAllPending = useCallback((message) => {
        pendingQueueRef.current.forEach((entry) => {
            if (entry.timeoutId) clearTimeout(entry.timeoutId);
            entry.reject(new Error(message));
        });
        pendingQueueRef.current = [];
        pendingByPlaceRef.current.clear();
    }, []);

    const resolvePending = useCallback((placeId, payload) => {
        let entry = null;
        if (placeId && pendingByPlaceRef.current.has(placeId)) {
            const bucket = pendingByPlaceRef.current.get(placeId) || [];
            entry = bucket[0] || null;
        }
        if (!entry) entry = pendingQueueRef.current[0] || null;
        if (!entry) return;
        removePendingEntry(entry);
        entry.resolve(payload);
    }, [removePendingEntry]);

    const rejectPending = useCallback((placeId, error) => {
        let entry = null;
        if (placeId && pendingByPlaceRef.current.has(placeId)) {
            const bucket = pendingByPlaceRef.current.get(placeId) || [];
            entry = bucket[0] || null;
        }
        if (!entry) entry = pendingQueueRef.current[0] || null;
        if (!entry) return;
        removePendingEntry(entry);
        entry.reject(error);
    }, [removePendingEntry]);

    const applyToggle = useCallback(
        ({ placeId, isBooked }) => {
            if (!placeId) return;
            setBooked((prev) => {
                const next = new Set(prev);
                if (isBooked === true) next.add(placeId);
                else if (isBooked === false) next.delete(placeId);
                else if (next.has(placeId)) next.delete(placeId);
                else next.add(placeId);
                return next;
            });
        },
        [setBooked]
    );

    useEffect(() => {
        const onAuthChanged = () => setAuthVersion((prev) => prev + 1);
        window.addEventListener(AUTH_CHANGED_EVENT, onAuthChanged);
        return () => window.removeEventListener(AUTH_CHANGED_EVENT, onAuthChanged);
    }, []);

    useEffect(() => {
        if (!userId) {
            return;
        }

        let alive = true;
        const allPlaceIds = Object.values(ZONES).flatMap((z) => z.places.map((p) => p.id));

        const disconnectClient = () => {
            clearReconnectTimer();
            const client = clientRef.current;
            clientRef.current = null;
            if (client) {
                try {
                    client.deactivate();
                } catch {
                    /* ignore */
                }
            }
        };

        if (USE_MOCK) {
            queueMicrotask(() => setWsStatus("connected"));
            const iv = setInterval(() => {
                if (!alive) return;
                setBooked((prev) => {
                    const n = new Set(prev);
                    const id = allPlaceIds[Math.floor(Math.random() * allPlaceIds.length)];
                    if (n.has(id)) n.delete(id);
                    else n.add(id);
                    return n;
                });
            }, 11000);
            return () => {
                alive = false;
                clearInterval(iv);
                rejectAllPending("Realtime booking stopped.");
            };
        }

        const connect = () => {
            const token = getAccessToken();
            if (!alive || !token) {
                setWsStatus("disconnected");
                disconnectClient();
                rejectAllPending("No access token for realtime booking.");
                return;
            }

            clearReconnectTimer();
            disconnectClient();

            const sockUrl = toSockJsUrl(WS_URL);
            const client = new Client({
                webSocketFactory: () => new SockJS(sockUrl),
                connectHeaders: {
                    Authorization: `Bearer ${token}`,
                },
                reconnectDelay: 0,
                onConnect: () => {
                    if (!alive) return;
                    setWsStatus("connected");

                    client.subscribe("/topic/place-updates", (frame) => {
                        const payload = parseMessageBody(frame.body);
                        const snapshot = toSnapshotIds(payload);
                        if (snapshot) {
                            applyServer(snapshot);
                            return;
                        }
                        const toggle = toToggleUpdate(payload);
                        if (toggle) applyToggle(toggle);
                    });

                    client.subscribe("/user/queue/booking-response", (frame) => {
                        const payload = parseMessageBody(frame.body);
                        const response = toBookingResponse(payload);

                        const snapshot = toSnapshotIds(payload);
                        if (snapshot) applyServer(snapshot);

                        const toggle = toToggleUpdate(payload);
                        if (toggle) applyToggle(toggle);

                        if (response.success) {
                            if (response.placeId) applyToggle({ placeId: response.placeId, isBooked: true });
                            resolvePending(response.placeId, response);
                        } else {
                            rejectPending(response.placeId, new Error(response.message || "Bron qilish muvaffaqiyatsiz."));
                        }
                    });
                },
                onStompError: (frame) => {
                    if (!alive) return;
                    setWsStatus("error");
                    rejectAllPending(frame.headers?.message || "STOMP broker xatosi.");
                },
                onWebSocketError: () => {
                    if (!alive) return;
                    setWsStatus("error");
                },
                onWebSocketClose: () => {
                    if (!alive) return;
                    setWsStatus("disconnected");
                    rejectAllPending("Realtime connection closed.");
                    if (getAccessToken()) {
                        clearReconnectTimer();
                        reconnectTimerRef.current = setTimeout(() => {
                            if (alive) connect();
                        }, RECONNECT_DELAY_MS);
                    }
                },
            });

            clientRef.current = client;
            try {
                client.activate();
            } catch {
                setWsStatus("error");
            }
        };

        connect();

        return () => {
            alive = false;
            disconnectClient();
            rejectAllPending("Realtime booking disconnected.");
        };
    }, [userId, authVersion, applyServer, applyToggle, setBooked, clearReconnectTimer, rejectAllPending, rejectPending, resolvePending]);

    const sendBooking = useCallback(
        (placeId) => {
            if (!placeId) return Promise.reject(new Error("placeId talab qilinadi."));

            if (USE_MOCK) {
                return Promise.resolve({ success: true, placeId, message: "Mock booking accepted." });
            }

            const client = clientRef.current;
            if (!client || !client.connected) {
                return Promise.reject(new Error("Jonli bron kanali ulanmagan."));
            }

            return new Promise((resolve, reject) => {
                const entry = {
                    placeId,
                    resolve,
                    reject,
                    timeoutId: setTimeout(() => {
                        rejectPending(placeId, new Error("Bron javobi kutilgan vaqtda kelmadi."));
                    }, BOOKING_RESPONSE_TIMEOUT_MS),
                };

                const bucket = pendingByPlaceRef.current.get(placeId) || [];
                pendingByPlaceRef.current.set(placeId, [...bucket, entry]);
                pendingQueueRef.current.push(entry);

                try {
                    client.publish({
                        destination: "/app/book-place",
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ placeId }),
                    });
                } catch (error) {
                    removePendingEntry(entry);
                    reject(error instanceof Error ? error : new Error("Bron yuborilmadi."));
                }
            });
        },
        [rejectPending, removePendingEntry]
    );

    return { wsStatus, sendBooking };
}
