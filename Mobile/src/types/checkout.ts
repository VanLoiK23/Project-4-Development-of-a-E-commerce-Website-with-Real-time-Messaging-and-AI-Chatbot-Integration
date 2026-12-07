export type PaymentMethod = "MOMO" | "VNPAY" | "COD";

export type PaymentGatewayStatus = "PENDING" | "COMPLETED" | "FAILED";

export interface ShippingInfoResponse {
  id?: number | null;
  idKh?: number | null;
  hoVaTen?: string | null;
  email?: string | null;
  soDienThoai?: string | null;
  streetName?: string | null;
  district?: string | null;
  city?: string | null;
  country?: string | null;
  note?: string | null;
}

export interface DiscountItem {
  id: number;
  code: string;
  discountAmount: number;
  numberUsed: number;
  expirationDate: string;
  paymentLimit: number;
  description?: string | null;
  created?: string | null;
  trash?: string | null;
  deleteAt?: string | null;
  status?: number | null;
}

export interface CheckoutFormValues {
  city: string;
  firstName: string;
  lastName: string;
  district: string;
  streetName: string;
  email: string;
  phone: string;
  note: string;
}

export type CheckoutFormErrors = Partial<Record<keyof CheckoutFormValues, string>>;

export interface BuyNowCheckoutItem {
  maPhienBanSp: number;
  soluong: number;
  productId?: number;
  productName: string;
  productSlug?: string;
  image: string;
  price: number;
  ramLabel?: string;
  romLabel?: string;
  colorName?: string;
  stockQuantity?: number;
}

export interface CheckoutRequestPayload {
  infoAddress: {
    id?: number | null;
    idKh?: number | null;
    hoVaTen: string;
    email: string;
    soDienThoai: string;
    streetName: string;
    district: string;
    city: string;
    country?: string;
    note?: string;
  };
  cartRequest?: {
    id: number;
    idkh?: number;
  } | null;
  paymentMethod: PaymentMethod;
  codeDiscount: string;
  direct: boolean;
  cartItemRequest?: {
    maPhienBanSp: number;
    soluong: number;
  } | null;
}

export interface CheckoutResultResponse {
  orderId: number;
  codeCart: string;
  paymentMethod: string;
  totalAmount: number;
  paymentUrl?: string | null;
}

export interface OrderStatusResponse {
  id: number;
  thoiGian?: string | null;
  tongTien?: number | null;
  makh?: number | null;
  codeCart?: string | null;
  status?: number | null;
  statusPayment?: PaymentGatewayStatus | null;
  payment?: string | null;
  cartShipping?: number | null;
  discountCode?: number | null;
  save?: string | null;
  feeTransport?: number | null;
  feeback?: string | null;
  updatedAt?: string | null;
}

export interface OrderSnapshotItem {
  id: number;
  maPhienBanSp: number;
  productName: string;
  variantLabel: string;
  image: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface PendingOrderSnapshot {
  orderId: number;
  codeCart: string;
  paymentMethod: PaymentMethod;
  totalAmount: number;
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  discountCode: string;
  isDirect?: boolean;
  paymentUrl?: string | null;
  shippingInfo: {
    hoVaTen: string;
    email: string;
    soDienThoai: string;
    streetName: string;
    district: string;
    city: string;
    note?: string;
  };
  items: OrderSnapshotItem[];
  createdAt: string;
  expiresAt?: string;
}
