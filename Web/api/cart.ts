import axiosInstance from "@/utils/axios.customize";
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

/**
 * Trích xuất thông báo lỗi từ axios response hoặc error object
 */
function extractErrorMessage(err: any, fallback: string): string {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  if (err.message && typeof err.message === "string") return err.message;
  if (err.error && typeof err.error === "string") return err.error;
  if (err.data?.message && typeof err.data.message === "string") return err.data.message;
  return fallback;
}

/**
 * Lấy thông tin giỏ hàng hiện tại của người dùng
 * GET /api/cart
 */
export async function getCartApi(): Promise<ApiResponse<CartResponse>> {
  try {
    const res = await axiosInstance.get<CartResponse>("cart");
    return { ok: true, data: res.data };
  } catch (err: any) {
    return {
      ok: false,
      error: extractErrorMessage(err, "Không thể tải giỏ hàng. Vui lòng đăng nhập hoặc thử lại."),
      status: err?.status,
    };
  }
}

/**
 * Thêm sản phẩm vào giỏ hàng
 * POST /api/cart/items
 */
export async function addItemToCartApi(
  request: CartItemRequest
): Promise<ApiResponse<CartResponse>> {
  try {
    const res = await axiosInstance.post<CartResponse>("cart/items", request);
    return { ok: true, data: res.data };
  } catch (err: any) {
    return {
      ok: false,
      error: extractErrorMessage(err, "Không thể thêm sản phẩm vào giỏ hàng."),
      status: err?.status,
    };
  }
}

/**
 * Cập nhật số lượng của một sản phẩm trong giỏ hàng
 * PATCH /api/cart/items/{cartItemId}
 */
export async function updateCartItemQuantityApi(
  cartItemId: number,
  soluong: number
): Promise<ApiResponse<CartResponse>> {
  try {
    const res = await axiosInstance.patch<CartResponse>(`cart/items/${cartItemId}`, {
      soluong,
    });
    return { ok: true, data: res.data };
  } catch (err: any) {
    return {
      ok: false,
      error: extractErrorMessage(err, "Không thể cập nhật số lượng sản phẩm."),
      status: err?.status,
    };
  }
}

/**
 * Xóa một sản phẩm khỏi giỏ hàng
 * DELETE /api/cart/items/{cartItemId}
 */
export async function removeCartItemApi(
  cartItemId: number
): Promise<ApiResponse<CartResponse>> {
  try {
    const res = await axiosInstance.delete<CartResponse>(`cart/items/${cartItemId}`);
    return { ok: true, data: res.data };
  } catch (err: any) {
    return {
      ok: false,
      error: extractErrorMessage(err, "Không thể xóa sản phẩm khỏi giỏ hàng."),
      status: err?.status,
    };
  }
}

/**
 * Xóa toàn bộ sản phẩm trong giỏ hàng
 * DELETE /api/cart
 */
export async function clearCartApi(): Promise<ApiResponse<CartResponse>> {
  try {
    const res = await axiosInstance.delete<CartResponse>("cart");
    return { ok: true, data: res.data };
  } catch (err: any) {
    return {
      ok: false,
      error: extractErrorMessage(err, "Không thể dọn sạch giỏ hàng."),
      status: err?.status,
    };
  }
}

/**
 * Đếm tổng số lượng sản phẩm trong giỏ hàng
 * GET /api/cart/count
 */
export async function getCartCountApi(): Promise<ApiResponse<CartCountResponse>> {
  try {
    const res = await axiosInstance.get<CartCountResponse>("cart/count");
    return { ok: true, data: res.data };
  } catch (err: any) {
    return {
      ok: false,
      error: extractErrorMessage(err, "Không thể lấy số lượng giỏ hàng."),
      status: err?.status,
    };
  }
}

/**
 * Chuyển đổi CartItemResponse thành CartItem cho giao diện
 */
export function mapCartItemResponseToCartItem(item: CartItemResponse): CartItem {
  return {
    id: item.id,
    cartItemId: item.id,
    maPhienBanSp: item.maPhienBanSp,
    name: item.productName || "Sản phẩm",
    variant: formatCartItemVariant(item),
    sku: `SKU: PB-${item.maPhienBanSp}`,
    image: item.image || "/images/placeholder-phone.webp",
    price: item.price ?? 0,
    quantity: item.soluong,
    subtotal: item.subtotal ?? (item.price ?? 0) * item.soluong,
    inStock: true,
  };
}

/**
 * Chuyển đổi CartResponse thành CartData cho CartView
 */
export function mapCartResponseToCartData(cart: CartResponse): CartData {
  return {
    items: (cart.items || []).map(mapCartItemResponseToCartItem),
    shippingFee: 0,
    discount: 0,
    totalPrice: cart.totalPrice ?? 0,
    totalItems: cart.totalItems ?? 0,
  };
}

/**
 * Lấy dữ liệu giỏ hàng dưới dạng CartData cho các component dùng CartData
 */
export async function getCartData(): Promise<ApiResponse<CartData>> {
  const res = await getCartApi();
  if (!res.ok) {
    return { ok: false, error: res.error, status: res.status };
  }
  return { ok: true, data: mapCartResponseToCartData(res.data) };
}
