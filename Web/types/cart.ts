export interface CartItemResponse {
  id: number;
  cartId: number;
  maPhienBanSp: number;
  soluong: number;
  productId?: number;
  productName?: string;
  image?: string;
  price?: number;
  ramLabel?: string;
  romLabel?: string;
  colorName?: string;
  subtotal?: number;
}

export interface CartResponse {
  id: number;
  idkh?: number;
  created_at?: string;
  updated_at?: string;
  status?: string;
  items: CartItemResponse[];
  totalItems: number;
  totalPrice: number;
  feeShip: number;
}

export interface CartItemRequest {
  maPhienBanSp: number;
  soluong: number;
}

export interface CartCountResponse {
  count: number;
}

// Frontend compatibility interfaces
export interface CartItem {
  id: string | number;
  cartItemId?: number;
  maPhienBanSp?: number;
  name: string;
  variant: string;
  sku?: string;
  image: string;
  price: number;
  quantity: number;
  subtotal?: number;
  inStock: boolean;
  stockLabel?: string;
}

export interface CartData {
  items: CartItem[];
  shippingFee: number;
  discount: number;
  totalPrice?: number;
  totalItems?: number;
}

export function formatCartItemVariant(item: CartItemResponse): string {
  const parts: string[] = [];
  if (item.colorName) parts.push(item.colorName);
  if (item.ramLabel && item.romLabel) {
    parts.push(`${item.ramLabel} / ${item.romLabel}`);
  } else if (item.romLabel) {
    parts.push(item.romLabel);
  } else if (item.ramLabel) {
    parts.push(item.ramLabel);
  }
  return parts.join(" · ") || "Tiêu chuẩn";
}
