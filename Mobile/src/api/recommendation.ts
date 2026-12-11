import axiosClient from "@/api/axiosClient";
import { transformProductResponse } from "@/lib/adapters/product";
import { getStoredAccessToken } from "@/lib/auth-token";
import { Recommendation, RecommendationReason } from "@/types/home";

export type RecEventType = "click" | "add_to_cart" | "save";

export interface LogRecEventInput {
  idSp: number | string;
  event: RecEventType;
  requestId?: string | null;
  isAuthenticated: boolean;
  userRole?: string | null;
}

interface BackendReasonResponse {
  aspect?: string;
  contribution?: number;
  aspectKey?: string;
  text?: string;
}

interface BackendRecommendedItem {
  idSp?: number;
  score?: number;
  reasons?: BackendReasonResponse[];
  product?: unknown;
}

interface BackendRecommendationResponse {
  requestId?: string;
  sessionId?: string | null;
  cfg?: string | null;
  items?: BackendRecommendedItem[];
}

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DEDUP_COOLDOWN_MS = 2000;
const inFlightEvents = new Set<string>();
const recentEventTimestamps = new Map<string, number>();

export function normalizeRecRequestId(
  requestId?: string | null
): string | null {
  if (!requestId) return null;
  const trimmed = requestId.trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

function isAdminRole(userRole?: string | null): boolean {
  return Boolean(userRole && userRole.trim().toUpperCase() === "ADMIN");
}

function mapAspectLabel(code: string): string {
  if (!code) return "Tổng quan";
  const upper = code.trim().toUpperCase();
  if (upper.startsWith("AUDIO")) return "Tính năng";
  switch (upper) {
    case "SCREEN":
      return "Màn hình";
    case "PERFORMANCE":
      return "Hiệu suất";
    case "BATTERY":
      return "Pin";
    case "CAMERA":
      return "Camera";
    case "DESIGN":
      return "Thiết kế";
    case "STORAGE":
      return "Bộ nhớ";
    case "PRICE":
      return "Giá bán";
    case "FEATURES":
      return "Tính năng";
    case "GENERAL":
      return "Tổng quan";
    default:
      return code;
  }
}

function computeMatchPercent(rawScore: unknown): number {
  const score = Number(rawScore);
  if (!Number.isFinite(score) || score <= 0) return 0;
  if (score <= 1) {
    return Math.max(1, Math.min(100, Math.round(score * 100)));
  }
  if (score <= 5) {
    return Math.max(1, Math.min(100, Math.round((score / 5) * 100)));
  }
  return Math.max(1, Math.min(100, Math.round(score)));
}

function mapReasons(
  reasons?: BackendReasonResponse[]
): RecommendationReason[] {
  if (!Array.isArray(reasons) || reasons.length === 0) return [];

  return reasons
    .map((reason) => {
      if (reason.text) {
        return {
          aspectKey: reason.aspectKey || reason.aspect || "general",
          text: reason.text,
        };
      }
      const rawAspect = reason.aspect || reason.aspectKey || "";
      if (!rawAspect) return null;
      const label = mapAspectLabel(rawAspect);
      return {
        aspectKey: rawAspect.toLowerCase(),
        text: `Nổi bật về ${label}`,
      };
    })
    .filter((item): item is RecommendationReason => item !== null);
}

export async function logRecommendationEvent({
  idSp,
  event,
  requestId,
  isAuthenticated,
  userRole,
}: LogRecEventInput): Promise<ApiResponse<boolean>> {
  try {
    if (!isAuthenticated || isAdminRole(userRole)) {
      return { ok: false, error: "User is not eligible to log rec events" };
    }

    const token = await getStoredAccessToken();
    if (!token) {
      return { ok: false, error: "Missing auth token" };
    }

    const numericId = Number(idSp);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return { ok: false, error: "Invalid product id" };
    }

    const normalizedRequestId = normalizeRecRequestId(requestId);
    const dedupeKey = `${event}:${numericId}:${normalizedRequestId ?? "organic"}`;
    const now = Date.now();
    const lastSentAt = recentEventTimestamps.get(dedupeKey);

    if (inFlightEvents.has(dedupeKey)) {
      return { ok: false, error: "Duplicate in-flight event" };
    }
    if (lastSentAt !== undefined && now - lastSentAt < DEDUP_COOLDOWN_MS) {
      return { ok: false, error: "Duplicate cooldown event" };
    }

    inFlightEvents.add(dedupeKey);
    recentEventTimestamps.set(dedupeKey, now);
    try {
      const res = await axiosClient.post("rec/events", {
        idSp: numericId,
        event,
        requestId: normalizedRequestId,
      });

      if (res.status >= 200 && res.status <= 204) {
        return { ok: true, data: true };
      }

      if (__DEV__) {
        console.warn("[Rec] Unexpected status logging event:", res.status);
      }
      return { ok: false, error: `Unexpected status: ${res.status}` };
    } finally {
      inFlightEvents.delete(dedupeKey);
    }
  } catch (err: any) {
    if (__DEV__) {
      console.warn(
        "[Rec] Failed to log recommendation event:",
        err?.message || err
      );
    }
    return {
      ok: false,
      error: err?.message || "Failed to log recommendation event",
    };
  }
}

export async function fetchPersonalizedRecommendations(
  k = 8
): Promise<ApiResponse<Recommendation[]>> {
  try {
    const token = await getStoredAccessToken();
    if (!token) {
      return { ok: false, error: "Not authenticated" };
    }

    const clampedK = Math.max(1, Math.min(20, Math.floor(k)));
    const res = await axiosClient.get<BackendRecommendationResponse>("rec", {
      params: { k: clampedK },
    });

    if (res.status < 200 || res.status >= 300) {
      return { ok: false, error: `Unexpected status: ${res.status}` };
    }

    const data = res.data;
    const requestId = normalizeRecRequestId(data?.requestId) ?? undefined;
    const items = Array.isArray(data?.items) ? data.items : [];

    const recommendations: Recommendation[] = [];
    for (const item of items) {
      if (!item?.product) continue;
      try {
        recommendations.push({
          requestId,
          product: transformProductResponse(item.product),
          matchPercent: computeMatchPercent(item.score),
          reasons: mapReasons(item.reasons),
        });
      } catch {
      }
    }

    return { ok: true, data: recommendations };
  } catch (err: any) {
    const status = err?.status ?? err?.response?.status;
    if (__DEV__) {
      console.warn(
        "[Rec] Failed to fetch personalized recommendations:",
        err?.message || status || err
      );
    }
    return {
      ok: false,
      error: status
        ? `Unexpected status: ${status}`
        : err?.message || "Failed to fetch personalized recommendations",
    };
  }
}
