import { Platform } from "react-native";
import axiosClient from "@/api/axiosClient";
import type { ApiResponse } from "@/api/cart";
import type {
  CustomerCommentResponse,
  SaveCustomerCommentPayload,
  SaveCustomerCommentRequest,
} from "@/types/customer-order";

function extractCommentError(
  err: unknown,
  fallback: string
): { message: string; status?: number } {
  if (!err) return { message: fallback };
  if (typeof err === "string") return { message: err };
  if (typeof err === "object") {
    const obj = err as Record<string, unknown>;
    const status = typeof obj.status === "number" ? obj.status : undefined;

    if (status === 401) {
      return {
        message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
        status,
      };
    }
    if (status === 403) {
      return {
        message: "Bạn không có quyền đánh giá sản phẩm trong đơn hàng này.",
        status,
      };
    }
    if (status === 409) {
      return {
        message:
          typeof obj.message === "string" && obj.message.trim()
            ? obj.message
            : "Đánh giá đã tồn tại hoặc xung đột dữ liệu.",
        status,
      };
    }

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

export async function fetchExistingCustomerCommentApi(
  orderId: number,
  productVariantId: number
): Promise<ApiResponse<CustomerCommentResponse | null>> {
  try {
    const res = await axiosClient.get<CustomerCommentResponse | null | "">(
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

    if (Platform.OS === "web" && typeof Blob !== "undefined") {
      formData.append(
        "request",
        new Blob([JSON.stringify(requestBody)], { type: "application/json" })
      );
    } else {
      formData.append(
        "request",
        {
          string: JSON.stringify(requestBody),
          type: "application/json",
        } as unknown as Blob
      );
    }

    if (payload.file) {
      if (
        Platform.OS === "web" &&
        typeof File !== "undefined" &&
        payload.file instanceof File
      ) {
        formData.append("file", payload.file);
      } else if ("uri" in payload.file) {
        formData.append("file", {
          uri: payload.file.uri,
          name: payload.file.name || `review-${Date.now()}.jpg`,
          type: payload.file.type || "image/jpeg",
        } as unknown as Blob);
      }
    }

    const res = await axiosClient.post<CustomerCommentResponse>(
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
