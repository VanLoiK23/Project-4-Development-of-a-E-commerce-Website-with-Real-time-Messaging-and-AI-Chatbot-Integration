import axiosClient from "@/api/axiosClient";
import type { ApiResponse } from "@/api/cart";
import type {
  CheckoutRequestPayload,
  CheckoutResultResponse,
  DiscountItem,
  OrderStatusResponse,
  ShippingInfoResponse,
} from "@/types/checkout";

function extractPaymentError(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  if (typeof err === "object") {
    const obj = err as Record<string, unknown>;
    if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
    if (typeof obj.error === "string" && obj.error.trim()) return obj.error;
    if (
      obj.data &&
      typeof obj.data === "object" &&
      typeof (obj.data as Record<string, unknown>).message === "string"
    ) {
      return (obj.data as Record<string, unknown>).message as string;
    }
  }
  return fallback;
}

function extractStatus(err: unknown): number | undefined {
  if (typeof err === "object" && err !== null && "status" in err) {
    const num = Number((err as { status?: unknown }).status);
    return Number.isFinite(num) ? num : undefined;
  }
  return undefined;
}

export async function fetchCheckoutInfoApi(): Promise<
  ApiResponse<ShippingInfoResponse | null>
> {
  try {
    const res = await axiosClient.get<ShippingInfoResponse | null>(
      "payments/checkout/info"
    );
    return { ok: true, data: res.data ?? null };
  } catch (err: unknown) {
    return {
      ok: false,
      error: extractPaymentError(
        err,
        "Không thể tải thông tin giao hàng đã lưu."
      ),
      status: extractStatus(err),
    };
  }
}

export async function fetchCheckoutDiscountsApi(): Promise<
  ApiResponse<DiscountItem[]>
> {
  try {
    const res = await axiosClient.get<DiscountItem[]>(
      "payments/checkout/discounts"
    );
    return { ok: true, data: Array.isArray(res.data) ? res.data : [] };
  } catch (err: unknown) {
    return {
      ok: false,
      error: extractPaymentError(err, "Không thể tải danh sách mã giảm giá."),
      status: extractStatus(err),
    };
  }
}

export async function submitCheckoutApi(
  payload: CheckoutRequestPayload
): Promise<ApiResponse<CheckoutResultResponse>> {
  try {
    const res = await axiosClient.post<CheckoutResultResponse>(
      "payments/checkout",
      payload
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    return {
      ok: false,
      error: extractPaymentError(
        err,
        "Đặt hàng chưa thành công. Vui lòng kiểm tra lại thông tin và thử lại."
      ),
      status: extractStatus(err),
    };
  }
}

export async function fetchOrderStatusByCodeApi(
  codeCart: string
): Promise<ApiResponse<OrderStatusResponse>> {
  try {
    const res = await axiosClient.get<OrderStatusResponse>(
      `payments/orders/code/${encodeURIComponent(codeCart)}/status`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    return {
      ok: false,
      error: extractPaymentError(
        err,
        "Không thể kiểm tra trạng thái đơn hàng."
      ),
      status: extractStatus(err),
    };
  }
}
