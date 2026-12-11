import { getAccount } from "@/api/auth";
import { getStoredAccessToken } from "@/lib/auth-token";
import { getApiBaseUrl } from "@/utils/axios.customize";

export type ChatSocketStatus = "idle" | "connecting" | "connected" | "offline";

export interface ChatSocketStatusInfo {
  /** Số lần thất bại liên tiếp hiện tại (0 khi đang ổn định). */
  attempt: number;
  /** Thông báo lỗi dễ hiểu (nếu có). */
  message: string | null;
}

export interface ChatSocketOptions {
  onStatus: (status: ChatSocketStatus, info: ChatSocketStatusInfo) => void;
  onMessage: (data: string) => void;
  onOpen?: (info: { reconnect: boolean }) => void;
}

export interface ChatSocketController {
  send: (payload: string) => boolean;
  reconnectNow: () => void;
  close: () => void;
}

const CONNECT_TIMEOUT_MS = 8000;
const PING_INTERVAL_MS = 30000;
const MAX_RECONNECT_DELAY_MS = 15000;

function getBackendRoot(): string {
  return getApiBaseUrl()
    .trim()
    .replace(/\/api\/?$/i, "")
    .replace(/\/+$/, "");
}

async function readAccessToken(): Promise<string | null> {
  const token = await getStoredAccessToken();
  if (typeof token !== "string" || !token.trim()) return null;
  return token.replace(/^Bearer\s+/i, "").trim();
}

function getTokenExpiryMs(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const exp = (JSON.parse(atob(padded)) as { exp?: unknown }).exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

/**
 * Handshake WebSocket không đi qua axios interceptor nên không tự refresh token.
 * Trước mỗi lần kết nối: nếu token sắp hết hạn (hoặc vừa bị từ chối) thì gọi
 * GET auth/account để interceptor tự refresh, rồi đọc lại token mới nhất.
 */
export async function ensureFreshAccessToken(
  force: boolean
): Promise<string | null> {
  let token = await readAccessToken();
  const exp = token ? getTokenExpiryMs(token) : null;
  const expiringSoon = exp != null && exp - Date.now() < 30_000;

  if (!token || expiringSoon || force) {
    await getAccount(); // lỗi được bắt bên trong, trả về { ok: false }
    token = await readAccessToken();
  }
  return token;
}

/**
 * Danh sách URL thử lần lượt (xoay vòng sau mỗi lần thất bại):
 * 1. NEXT_PUBLIC_WS_URL  2. cùng origin với trang (cần proxy chuyển tiếp Upgrade)
 * 3. NEXT_PUBLIC_BACKEND_URL  4. dev local: thẳng backend :8080
 */
export function buildChatSocketUrls(token: string): string[] {
  const toWs = (root: string) =>
    root
      .trim()
      .replace(/^https:/i, "wss:")
      .replace(/^http:/i, "ws:")
      .replace(/\/+$/, "");
  const query = `?token=${encodeURIComponent(token)}`;
  const urls: string[] = [];

  const explicit = process.env.NEXT_PUBLIC_WS_URL;
  if (explicit?.trim()) {
    urls.push(`${toWs(explicit).replace(/\/ws\/chat$/i, "")}/ws/chat${query}`);
  }

  urls.push(`${toWs(getBackendRoot())}/ws/chat${query}`);

  const backend = process.env.NEXT_PUBLIC_BACKEND_URL;
  if (backend?.trim()) {
    urls.push(`${toWs(backend.replace(/\/api\/?$/i, ""))}/ws/chat${query}`);
  }

  if (
    typeof window !== "undefined" &&
    /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)
  ) {
    const scheme = window.location.protocol === "https:" ? "wss:" : "ws:";
    urls.push(`${scheme}//${window.location.hostname}:8080/ws/chat${query}`);
  }

  return Array.from(new Set(urls));
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

/**
 * Mở kết nối /ws/chat có tự động kết nối lại (backoff), refresh token và
 * heartbeat "ping". Trả về controller để gửi tin / đóng kết nối.
 */
export function openChatSocket(options: ChatSocketOptions): ChatSocketController {
  let disposed = false;
  let socket: WebSocket | null = null;
  let failures = 0;
  let forceRefresh = false;
  let hasOpened = false;
  let generation = 0;

  let connectTimer: ReturnType<typeof setTimeout> | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;

  const clearConnectTimer = () => {
    if (connectTimer) {
      clearTimeout(connectTimer);
      connectTimer = null;
    }
  };
  const clearReconnectTimer = () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };
  const clearPingTimer = () => {
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
  };

  const report = (status: ChatSocketStatus, message: string | null = null) => {
    if (!disposed) options.onStatus(status, { attempt: failures, message });
  };

  const scheduleReconnect = () => {
    if (disposed) return;
    clearReconnectTimer();
    // 1s, 1s, 2s, 4s, 8s, tối đa 15s
    const delay = Math.min(
      1000 * 2 ** Math.max(failures - 1, 0),
      MAX_RECONNECT_DELAY_MS
    );
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      void connect();
    }, delay);
  };

  const fail = (message: string | null) => {
    failures += 1;
    // Handshake bị từ chối (401/403) không có mã lỗi ở trình duyệt:
    // 2 lần đầu luôn refresh token trước khi thử lại.
    forceRefresh = failures <= 2;
    report("offline", message);
    scheduleReconnect();
  };

  const connect = async (): Promise<void> => {
    if (disposed) return;
    const myGeneration = ++generation;
    report("connecting");

    let token: string | null = null;
    try {
      token = await withTimeout(
        ensureFreshAccessToken(forceRefresh),
        10000,
        "Lấy access token quá thời gian chờ."
      );
    } catch (error) {
      console.error("[Chat] Token error:", error);
    }
    forceRefresh = false;

    if (disposed || myGeneration !== generation) return;

    if (!token) {
      fail("Không lấy được phiên đăng nhập. Vui lòng đăng nhập lại.");
      return;
    }

    const urls = buildChatSocketUrls(token);
    const url = urls[failures % urls.length];
    let opened = false;
    let ws: WebSocket;

    try {
      console.info(
        "[Chat] Connecting:",
        url.replace(/token=[^&]*/, "token=***"),
        `(lần ${failures + 1})`
      );
      ws = new WebSocket(url);
    } catch (error) {
      console.error("[Chat] Cannot create WebSocket:", error);
      fail("Không thể khởi tạo kết nối chat.");
      return;
    }

    socket = ws;

    connectTimer = setTimeout(() => {
      if (ws.readyState === WebSocket.CONNECTING) {
        console.error("[Chat] WebSocket handshake timeout.");
        ws.close();
      }
    }, CONNECT_TIMEOUT_MS);

    ws.onopen = () => {
      if (disposed || myGeneration !== generation) {
        ws.close();
        return;
      }
      opened = true;
      const reconnect = hasOpened;
      hasOpened = true;
      failures = 0;
      forceRefresh = false;
      clearConnectTimer();

      report("connected");

      clearPingTimer();
      pingTimer = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) ws.send("ping");
      }, PING_INTERVAL_MS);

      options.onOpen?.({ reconnect });
    };

    ws.onmessage = (event) => {
      if (disposed || myGeneration !== generation) return;
      const data = String(event.data);
      if (data === "pong") return;
      options.onMessage(data);
    };

    ws.onerror = () => {
      if (!disposed) console.error("[Chat] WebSocket error.");
    };

    ws.onclose = (event) => {
      clearConnectTimer();
      if (socket === ws) {
        socket = null;
        clearPingTimer();
      }
      if (disposed || myGeneration !== generation) return;

      console.warn("[Chat] WebSocket closed:", {
        code: event.code,
        reason: event.reason,
        opened,
      });

      if (opened) {
        // Đang ổn định rồi bị rớt (mạng, server restart, token hết hạn).
        failures = 0;
        forceRefresh = true;
        report("offline");
        scheduleReconnect();
        return;
      }

      fail(
        failures >= 1
          ? "Không kết nối được máy chủ chat. Vui lòng thử lại sau."
          : null
      );
    };
  };

  const onBrowserOnline = () => controller.reconnectNow();

  const controller: ChatSocketController = {
    send(payload) {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(payload);
        return true;
      }
      return false;
    },
    reconnectNow() {
      if (disposed) return;
      if (socket && socket.readyState === WebSocket.OPEN) return;
      clearReconnectTimer();
      clearConnectTimer();
      clearPingTimer();
      const stale = socket;
      socket = null;
      stale?.close();
      failures = 0;
      forceRefresh = true;
      void connect();
    },
    close() {
      if (disposed) return;
      disposed = true;
      generation += 1;
      clearConnectTimer();
      clearReconnectTimer();
      clearPingTimer();
      if (typeof window !== "undefined") {
        window.removeEventListener("online", onBrowserOnline);
      }
      const current = socket;
      socket = null;
      if (
        current &&
        (current.readyState === WebSocket.OPEN ||
          current.readyState === WebSocket.CONNECTING)
      ) {
        current.close();
      }
    },
  };

  if (typeof window !== "undefined") {
    window.addEventListener("online", onBrowserOnline);
  }
  void connect();

  return controller;
}