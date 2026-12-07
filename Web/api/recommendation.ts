import { Recommendation, RecommendationReason } from "@/types/home";
import { mapAspectName } from "@/api/products";
import { transformProductResponse } from "@/lib/adapters/product";
import axiosInstance from "@/utils/axios.customize";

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

const inFlightEvents = new Set<string>();

export function normalizeRecRequestId(
  requestId?: string | null
): string | null {
  if (!requestId) return null;
  const trimmed = requestId.trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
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
      const label = mapAspectName(rawAspect);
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
    const numericId = Number(idSp);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return { ok: false, error: "Invalid product id" };
    }

    const normalizedRequestId = normalizeRecRequestId(requestId);
    const dedupeKey = `${event}:${numericId}:${normalizedRequestId ?? "organic"}`;

    if (inFlightEvents.has(dedupeKey)) {
      return { ok: false, error: "Duplicate in-flight event" };
    }

    inFlightEvents.add(dedupeKey);
    try {
      const res = await axiosInstance.post(
        "rec/events",
        {
          idSp: numericId,
          event,
          requestId: normalizedRequestId,
        }
      );

      if (res.status >= 200 && res.status <= 204) {
        return { ok: true, data: true };
      }

      console.error(`Unexpected status: ${res.data.error} ${res.data.message}`);
      return { ok: false, error: `Unexpected status: ${res.status}` };
    } finally {
      inFlightEvents.delete(dedupeKey);
    }
  } catch (err: any) {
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
    const clampedK = Math.max(1, Math.min(20, Math.floor(k)));
    const res = await axiosInstance.get<BackendRecommendationResponse>("rec", {
      params: { k: clampedK }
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
    const status = err?.response?.status;
    return {
      ok: false,
      error: status
        ? `Unexpected status: ${status}`
        : err?.message || "Failed to fetch personalized recommendations",
    };
  }
}