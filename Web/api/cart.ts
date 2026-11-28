import { MOCK_CART } from "@/mocks/cart";
import { CartData } from "@/types/cart";

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

interface FetchCartOptions {
  state?: "loading" | "error" | "empty" | "default";
}

export async function getCartData(
  options: FetchCartOptions = {}
): Promise<ApiResponse<CartData>> {
  if (options.state === "error") {
    return {
      ok: false,
      error: "Không thể tải giỏ hàng. Vui lòng thử lại.",
    };
  }

  if (options.state === "empty") {
    return { ok: true, data: { ...MOCK_CART, items: [] } };
  }

  return { ok: true, data: MOCK_CART };
}
