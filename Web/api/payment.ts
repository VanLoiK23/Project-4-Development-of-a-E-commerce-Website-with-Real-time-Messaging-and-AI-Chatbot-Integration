import axiosInstance from "@/utils/axios.customize";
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

/**
 * Lấy thông tin giao hàng gần nhất để điền sẵn ở form Checkout.
 * GET /api/payments/checkout/info
 */
export async function fetchCheckoutInfoApi(): Promise<
  ApiResponse<ShippingInfoResponse | null>
> {
  try {
    const res = await axiosInstance.get<ShippingInfoResponse | null>(
      "payments/checkout/info"
    );
    return { ok: true, data: res.data ?? null };
  } catch (err: unknown) {
    const status =
      typeof err === "object" && err !== null && "status" in err
        ? Number((err as { status?: number }).status)
        : undefined;
    return {
      ok: false,
      error: extractPaymentError(
        err,
        "Không thể tải thông tin giao hàng đã lưu."
      ),
      status,
    };
  }
}

/**
 * Lấy danh sách mã giảm giá đang hoạt động cho Checkout.
 * GET /api/payments/checkout/discounts
 */
export async function fetchCheckoutDiscountsApi(): Promise<
  ApiResponse<DiscountItem[]>
> {
  try {
    const res = await axiosInstance.get<DiscountItem[]>(
      "payments/checkout/discounts"
    );
    return { ok: true, data: Array.isArray(res.data) ? res.data : [] };
  } catch (err: unknown) {
    const status =
      typeof err === "object" && err !== null && "status" in err
        ? Number((err as { status?: number }).status)
        : undefined;
    return {
      ok: false,
      error: extractPaymentError(err, "Không thể tải danh sách mã giảm giá."),
      status,
    };
  }
}

/**
 * Gửi yêu cầu đặt hàng và khởi tạo thanh toán (COD / MoMo / VNPay).
 * POST /api/payments/checkout
 */
export async function submitCheckoutApi(
  payload: CheckoutRequestPayload
): Promise<ApiResponse<CheckoutResultResponse>> {
  try {
    const res = await axiosInstance.post<CheckoutResultResponse>(
      "payments/checkout",
      payload
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const status =
      typeof err === "object" && err !== null && "status" in err
        ? Number((err as { status?: number }).status)
        : undefined;
    return {
      ok: false,
      error: extractPaymentError(
        err,
        "Đặt hàng chưa thành công. Vui lòng kiểm tra lại thông tin và thử lại."
      ),
      status,
    };
  }
}

/**
 * Lấy trạng thái đơn hàng thực tế từ DB theo codeCart.
 * GET /api/payments/orders/code/{codeCart}/status
 */
export async function fetchOrderStatusByCodeApi(
  codeCart: string
): Promise<ApiResponse<OrderStatusResponse>> {
  try {
    const res = await axiosInstance.get<OrderStatusResponse>(
      `payments/orders/code/${encodeURIComponent(codeCart)}/status`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const status =
      typeof err === "object" && err !== null && "status" in err
        ? Number((err as { status?: number }).status)
        : undefined;
    return {
      ok: false,
      error: extractPaymentError(
        err,
        "Không thể kiểm tra trạng thái đơn hàng."
      ),
      status,
    };
  }
}
