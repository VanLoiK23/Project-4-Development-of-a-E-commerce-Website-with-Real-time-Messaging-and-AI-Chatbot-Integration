import axiosInstance from "@/utils/axios.customize";
import type { ApiResponse } from "@/api/cart";
import type {
  CustomerCommentResponse,
  SaveCustomerCommentPayload,
  SaveCustomerCommentRequest,
} from "@/types/customer-order";

function extractCommentError(err: unknown, fallback: string): { message: string; status?: number } {
  if (!err) return { message: fallback };
  if (typeof err === "string") return { message: err };
  if (typeof err === "object") {
    const obj = err as Record<string, unknown>;
    const status = typeof obj.status === "number" ? obj.status : undefined;
    if (typeof obj.message === "string" && obj.message.trim()) {
      return { message: obj.message, status };
    }
    if (typeof obj.error === "string" && obj.error.trim()) {
      return { message: obj.error, status };
    }
    if (
      obj.data &&
      typeof obj.data === "object" &&
      typeof (obj.data as Record<string, unknown>).message === "string"
    ) {
      return {
        message: (obj.data as Record<string, unknown>).message as string,
        status,
      };
    }
    return { message: fallback, status };
  }
  return { message: fallback };
}

/**
 * Kiểm tra đánh giá đã tồn tại cho sản phẩm trong đơn hàng
 * GET /api/customer/comments/exist?orderId={orderId}&productVariantId={variantId}
 */
export async function fetchExistingCustomerCommentApi(
  orderId: number,
  productVariantId: number
): Promise<ApiResponse<CustomerCommentResponse | null>> {
  try {
    const res = await axiosInstance.get<CustomerCommentResponse | null | "">(
      "customer/comments/exist",
      {
        params: {
          orderId,
          productVariantId,
        },
      }
    );

    const data =
      res.data && typeof res.data === "object" && "id" in res.data
        ? res.data
        : null;

    return { ok: true, data };
  } catch (err: unknown) {
    const { message, status } = extractCommentError(
      err,
      "Không thể kiểm tra đánh giá hiện có."
    );
    return { ok: false, error: message, status };
  }
}

/**
 * Tạo mới hoặc cập nhật đánh giá sản phẩm đã mua (multipart/form-data)
 * POST /api/customer/comments
 * - Part "request": JSON Blob { orderId, maphienbansp, rate, content, img }
 * - Part "file": MultipartFile (tùy chọn, nếu người dùng chọn ảnh mới)
 */
export async function saveCustomerCommentApi(
  payload: SaveCustomerCommentPayload
): Promise<ApiResponse<CustomerCommentResponse>> {
  try {
    const requestBody: SaveCustomerCommentRequest = {
      orderId: payload.orderId,
      maphienbansp: payload.maphienbansp,
      rate: payload.rate,
      content: payload.content,
      img: payload.img,
    };

    const formData = new FormData();
    formData.append(
      "request",
      new Blob([JSON.stringify(requestBody)], { type: "application/json" })
    );

    if (payload.file) {
      formData.append("file", payload.file);
    }

    const res = await axiosInstance.post<CustomerCommentResponse>(
      "customer/comments",
      formData
    );

    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const { message, status } = extractCommentError(
      err,
      "Không thể lưu đánh giá sản phẩm. Vui lòng thử lại."
    );
    return { ok: false, error: message, status };
  }
}
