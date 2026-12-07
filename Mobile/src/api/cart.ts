import axiosClient from "@/api/axiosClient";
import {
  CartResponse,
  CartItemResponse,
  CartItemRequest,
  CartCountResponse,
  CartData,
  CartItem,
  formatCartItemVariant,
} from "@/types/cart";

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };

function extractErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  if (typeof err === "object") {
    const obj = err as Record<string, unknown>;
    if (typeof obj.message === "string" && obj.message.trim()) {
      return obj.message;
    }
    if (typeof obj.error === "string" && obj.error.trim()) {
      return obj.error;
    }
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

export async function getCartApi(): Promise<ApiResponse<CartResponse>> {
  try {
    const res = await axiosClient.get<CartResponse>("cart");
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    return {
      ok: false,
      error: extractErrorMessage(
        err,
        "Không thể tải giỏ hàng. Vui lòng đăng nhập hoặc thử lại."
      ),
      status: extractStatus(err),
    };
  }
}

export async function addItemToCartApi(
  request: CartItemRequest
): Promise<ApiResponse<CartResponse>> {
  try {
    const res = await axiosClient.post<CartResponse>("cart/items", request);
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    return {
      ok: false,
      error: extractErrorMessage(err, "Không thể thêm sản phẩm vào giỏ hàng."),
      status: extractStatus(err),
    };
  }
}

export async function updateCartItemQuantityApi(
  cartItemId: number,
  soluong: number
): Promise<ApiResponse<CartResponse>> {
  try {
    const res = await axiosClient.patch<CartResponse>(
      `cart/items/${cartItemId}`,
      { soluong }
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    return {
      ok: false,
      error: extractErrorMessage(err, "Không thể cập nhật số lượng sản phẩm."),
      status: extractStatus(err),
    };
  }
}

export async function removeCartItemApi(
  cartItemId: number
): Promise<ApiResponse<CartResponse>> {
  try {
    const res = await axiosClient.delete<CartResponse>(
      `cart/items/${cartItemId}`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    return {
      ok: false,
      error: extractErrorMessage(err, "Không thể xóa sản phẩm khỏi giỏ hàng."),
      status: extractStatus(err),
    };
  }
}

export async function clearCartApi(): Promise<ApiResponse<CartResponse>> {
  try {
    const res = await axiosClient.delete<CartResponse>("cart");
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    return {
      ok: false,
      error: extractErrorMessage(err, "Không thể dọn sạch giỏ hàng."),
      status: extractStatus(err),
    };
  }
}

export async function getCartCountApi(): Promise<ApiResponse<CartCountResponse>> {
  try {
    const res = await axiosClient.get<CartCountResponse>("cart/count");
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    return {
      ok: false,
      error: extractErrorMessage(err, "Không thể lấy số lượng giỏ hàng."),
      status: extractStatus(err),
    };
  }
}

export function mapCartItemResponseToCartItem(item: CartItemResponse): CartItem {
  return {
    id: item.id,
    cartItemId: item.id,
    maPhienBanSp: item.maPhienBanSp,
    name: item.productName || "Sản phẩm",
    variant: formatCartItemVariant(item),
    sku: `SKU: PB-${item.maPhienBanSp}`,
    image: item.image || "",
    price: item.price ?? 0,
    quantity: item.soluong,
    subtotal: item.subtotal ?? (item.price ?? 0) * item.soluong,
    inStock: true,
  };
}

export function mapCartResponseToCartData(cart: CartResponse): CartData {
  return {
    items: (cart.items || []).map(mapCartItemResponseToCartItem),
    shippingFee: cart.feeShip ?? 0,
    discount: 0,
    totalPrice: cart.totalPrice ?? 0,
    totalItems: cart.totalItems ?? 0,
  };
}

export async function getCartData(): Promise<ApiResponse<CartData>> {
  const res = await getCartApi();
  if (!res.ok) {
    return { ok: false, error: res.error, status: res.status };
  }
  return { ok: true, data: mapCartResponseToCartData(res.data) };
}
