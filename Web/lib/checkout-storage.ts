import {
  BuyNowCheckoutItem,
  CheckoutFormErrors,
  CheckoutFormValues,
  DiscountItem,
  OrderStatusResponse,
  PaymentGatewayStatus,
  PaymentMethod,
  PendingOrderSnapshot,
} from "@/types/checkout";
import { validateEmail, validatePhoneVN } from "@/lib/validation";

const PENDING_CHECKOUT_STORAGE_KEY = "hvl_pending_checkout_v1";
const LATEST_COD_ORDER_STORAGE_KEY = "hvl_latest_cod_order_v1";
const BUY_NOW_CHECKOUT_STORAGE_KEY = "hvl_buy_now_checkout_v1";

const DEFAULT_SHIPPING_FEE = 200_000;
const FREE_SHIPPING_MIN_SUBTOTAL = 5_000_000;

export const VIETNAM_CITIES: string[] = [
  "Hà Nội",
  "TP. Hồ Chí Minh",
  "Đà Nẵng",
  "Hải Phòng",
  "Cần Thơ",
  "Bình Dương",
  "Đồng Nai",
  "Khánh Hòa",
  "Thừa Thiên Huế",
  "Nghệ An",
  "Thanh Hóa",
  "Bắc Ninh",
  "Quảng Ninh",
  "Lâm Đồng",
  "Bà Rịa - Vũng Tàu",
];

/**
 * Splits a Vietnamese full name ("Phạm Đoan" or "Nguyễn Văn An") into
 * lastName ("Phạm" / "Nguyễn Văn") and firstName ("Đoan" / "An").
 */
export function splitVietnameseFullName(fullName?: string | null): {
  lastName: string;
  firstName: string;
} {
  const cleaned = (fullName || "").trim().replace(/\s+/g, " ");
  if (!cleaned) {
    return { lastName: "", firstName: "" };
  }
  const parts = cleaned.split(" ");
  if (parts.length === 1) {
    return { lastName: "", firstName: parts[0] };
  }
  const firstName = parts[parts.length - 1];
  const lastName = parts.slice(0, -1).join(" ");
  return { lastName, firstName };
}

export function combineFullName(lastName: string, firstName: string): string {
  return [lastName.trim(), firstName.trim()].filter(Boolean).join(" ");
}

/**
 * Validates all required checkout shipping fields.
 */
export function validateCheckoutForm(
  values: CheckoutFormValues
): CheckoutFormErrors {
  const errors: CheckoutFormErrors = {};

  if (!values.city.trim()) {
    errors.city = "Vui lòng chọn hoặc nhập Tỉnh / Thành phố";
  }

  if (!values.firstName.trim()) {
    errors.firstName = "Vui lòng nhập tên người nhận";
  }

  if (!values.lastName.trim()) {
    errors.lastName = "Vui lòng nhập họ người nhận";
  }

  if (!values.district.trim()) {
    errors.district = "Vui lòng nhập Quận / Huyện";
  }

  if (!values.streetName.trim()) {
    errors.streetName = "Vui lòng nhập địa chỉ nhận hàng chi tiết";
  }

  const emailErr = validateEmail(values.email);
  if (emailErr) {
    errors.email = emailErr;
  }

  if (!values.phone.trim()) {
    errors.phone = "Vui lòng nhập số điện thoại nhận hàng";
  } else {
    const phoneErr = validatePhoneVN(values.phone);
    if (phoneErr) {
      errors.phone = phoneErr;
    }
  }

  return errors;
}

/**
 * Checks whether a discount item from GET /api/payments/checkout/discounts
 * satisfies quantity, expiration, and minimum order amount rules.
 */
export function evaluateDiscountEligibility(
  discount: DiscountItem,
  subtotal: number
): { eligible: boolean; reason?: string } {
  if ((discount.numberUsed ?? 0) <= 0) {
    return { eligible: false, reason: "Đã hết lượt sử dụng" };
  }
  if (discount.expirationDate) {
    const exp = new Date(discount.expirationDate);
    if (!Number.isNaN(exp.getTime()) && exp.getTime() <= Date.now()) {
      return { eligible: false, reason: "Mã đã hết hạn" };
    }
  }
  const minOrder = discount.paymentLimit ?? 0;
  if (subtotal < minOrder) {
    return {
      eligible: false,
      reason: `Áp dụng cho đơn từ ${new Intl.NumberFormat("vi-VN").format(minOrder)} ₫`,
    };
  }
  return { eligible: true };
}

export function savePendingOrderSnapshot(snapshot: PendingOrderSnapshot): void {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(snapshot);
  try {
    window.sessionStorage.setItem(PENDING_CHECKOUT_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota / privacy errors
  }
  try {
    window.localStorage.setItem(PENDING_CHECKOUT_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function readPendingOrderSnapshot(): PendingOrderSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const fromSession = window.sessionStorage.getItem(PENDING_CHECKOUT_STORAGE_KEY);
    if (fromSession) {
      return JSON.parse(fromSession) as PendingOrderSnapshot;
    }
  } catch {
    // Ignore parse/access errors
  }
  try {
    const fromLocal = window.localStorage.getItem(PENDING_CHECKOUT_STORAGE_KEY);
    if (fromLocal) {
      return JSON.parse(fromLocal) as PendingOrderSnapshot;
    }
  } catch {
    // Ignore parse/access errors
  }
  return null;
}

export function clearPendingOrderSnapshot(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(PENDING_CHECKOUT_STORAGE_KEY);
  } catch {
    // Ignore
  }
  try {
    window.localStorage.removeItem(PENDING_CHECKOUT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function saveLatestCodOrderSnapshot(snapshot: PendingOrderSnapshot): void {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(snapshot);
  try {
    window.sessionStorage.setItem(LATEST_COD_ORDER_STORAGE_KEY, serialized);
  } catch {
    // Ignore
  }
  try {
    window.localStorage.setItem(LATEST_COD_ORDER_STORAGE_KEY, serialized);
  } catch {
    // Ignore
  }
}

export function readLatestCodOrderSnapshot(): PendingOrderSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const fromSession = window.sessionStorage.getItem(LATEST_COD_ORDER_STORAGE_KEY);
    if (fromSession) {
      return JSON.parse(fromSession) as PendingOrderSnapshot;
    }
  } catch {
    // Ignore
  }
  try {
    const fromLocal = window.localStorage.getItem(LATEST_COD_ORDER_STORAGE_KEY);
    if (fromLocal) {
      return JSON.parse(fromLocal) as PendingOrderSnapshot;
    }
  } catch {
    // Ignore
  }
  return null;
}

export function saveBuyNowItem(item: BuyNowCheckoutItem): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      BUY_NOW_CHECKOUT_STORAGE_KEY,
      JSON.stringify(item)
    );
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function readBuyNowItem(): BuyNowCheckoutItem | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(BUY_NOW_CHECKOUT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BuyNowCheckoutItem;
    if (
      !parsed ||
      typeof parsed.maPhienBanSp !== "number" ||
      typeof parsed.soluong !== "number" ||
      parsed.soluong <= 0
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearBuyNowItem(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(BUY_NOW_CHECKOUT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function estimateDirectShippingFee(subtotalAfterDiscount: number): number {
  if (subtotalAfterDiscount >= FREE_SHIPPING_MIN_SUBTOTAL) {
    return 0;
  }
  return DEFAULT_SHIPPING_FEE;
}

export function formatPaymentMethodLabel(method?: string | null): string {
  switch ((method || "").toUpperCase()) {
    case "MOMO":
    case "MOMO_ATM":
    case "MOMO_VISA":
    case "MOMO_CC":
      return "Ví điện tử MoMo";
    case "VNPAY":
      return "VNPay / Thẻ ngân hàng";
    case "COD":
      return "Thanh toán khi nhận hàng (COD)";
    default:
      return method || "Thanh toán trực tuyến";
  }
}

export function normalizePaymentMethod(method?: string | null): PaymentMethod {
  const upper = (method || "").toUpperCase();
  if (upper.startsWith("MOMO")) return "MOMO";
  if (upper === "VNPAY") return "VNPAY";
  return "COD";
}

function mapVnpResponseCodeReason(code: string): string {
  switch (code) {
    case "07":
      return "Giao dịch bị nghi ngờ gian lận hoặc bất thường.";
    case "09":
      return "Thẻ/tài khoản chưa đăng ký dịch vụ Internet Banking.";
    case "10":
      return "Xác thực thông tin thẻ/tài khoản không đúng quá 3 lần.";
    case "11":
      return "Đã hết thời gian chờ thanh toán (15 phút). Đơn hàng đã tự động hủy và hoàn lại tồn kho.";
    case "12":
      return "Thẻ hoặc tài khoản ngân hàng của bạn đang bị khóa.";
    case "13":
      return "Sai mật khẩu xác thực giao dịch (OTP).";
    case "24":
      return "Bạn đã hủy giao dịch thanh toán trên cổng thanh toán.";
    case "51":
      return "Tài khoản không đủ số dư để thực hiện thanh toán.";
    case "65":
      return "Tài khoản đã vượt quá hạn mức giao dịch trong ngày.";
    case "75":
      return "Ngân hàng thanh toán đang bảo trì.";
    case "79":
      return "Nhập sai mật khẩu thanh toán quá số lần quy định.";
    default:
      return `Giao dịch không thành công (mã phản hồi: ${code}).`;
  }
}

function mapMomoResultCodeReason(code: string): string {
  switch (code) {
    case "1001":
      return "Tài khoản MoMo không đủ số dư để thanh toán.";
    case "1002":
      return "Giao dịch bị từ chối bởi nhà phát hành phương thức thanh toán.";
    case "1003":
      return "Giao dịch đã bị hủy.";
    case "1004":
      return "Giao dịch vượt quá hạn mức thanh toán của người dùng.";
    case "1005":
      return "Liên kết thanh toán hoặc mã QR đã hết hạn (15 phút).";
    case "1006":
      return "Bạn đã từ chối xác nhận thanh toán trên ví MoMo.";
    default:
      return `Thanh toán qua MoMo chưa hoàn tất (mã lỗi: ${code}).`;
  }
}

export interface InterpretedPaymentOutcome {
  status: PaymentGatewayStatus;
  title: string;
  description: string;
  failureReason?: string;
}

/**
 * Resolves the authoritative order payment status from backend status response
 * and gateway redirect query parameters.
 */
export function interpretPaymentOutcome(
  orderStatus: OrderStatusResponse | null,
  queryParams: URLSearchParams
): InterpretedPaymentOutcome {
  const vnpCode = queryParams.get("vnp_ResponseCode");
  const vnpTxnStatus = queryParams.get("vnp_TransactionStatus");
  const momoResultCode = queryParams.get("resultCode");

  if (orderStatus?.statusPayment === "COMPLETED") {
    return {
      status: "COMPLETED",
      title: "Thanh toán thành công!",
      description:
        "Đơn hàng của bạn tại HVL Shop đã được xác nhận thanh toán và đang được chuẩn bị để giao.",
    };
  }

  if (orderStatus?.statusPayment === "FAILED") {
    let reason =
      "Giao dịch thanh toán không thành công hoặc đã quá thời hạn giữ đơn 15 phút.";
    if (vnpCode && vnpCode !== "00") {
      reason = mapVnpResponseCodeReason(vnpCode);
    } else if (momoResultCode && momoResultCode !== "0") {
      reason = mapMomoResultCodeReason(momoResultCode);
    }
    return {
      status: "FAILED",
      title: "Thanh toán chưa thành công",
      description:
        "Đơn hàng chưa được thanh toán. Hệ thống đã khôi phục tồn kho và mã giảm giá (nếu có).",
      failureReason: reason,
    };
  }

  // Fallback when PhieuXuatResponse does not expose statusPayment directly
  // or while statusPayment is still PENDING
  if (vnpCode) {
    if (vnpCode === "00" && (!vnpTxnStatus || vnpTxnStatus === "00")) {
      return {
        status: orderStatus?.statusPayment === "PENDING" ? "PENDING" : "COMPLETED",
        title:
          orderStatus?.statusPayment === "PENDING"
            ? "Đang chờ xác nhận từ hệ thống"
            : "Thanh toán thành công!",
        description:
          orderStatus?.statusPayment === "PENDING"
            ? "Cổng thanh toán đã ghi nhận giao dịch. Hệ thống đang chờ IPN cập nhật trạng thái đơn hàng."
            : "Đơn hàng của bạn tại HVL Shop đã được thanh toán thành công qua cổng thanh toán.",
      };
    }

    return {
      status: "FAILED",
      title: "Thanh toán không thành công",
      description:
        "Giao dịch đã bị hủy hoặc không được cổng thanh toán phê duyệt.",
      failureReason: mapVnpResponseCodeReason(vnpCode),
    };
  }

  if (momoResultCode !== null) {
    if (momoResultCode === "0") {
      return {
        status: orderStatus?.statusPayment === "PENDING" ? "PENDING" : "COMPLETED",
        title:
          orderStatus?.statusPayment === "PENDING"
            ? "Đang chờ xác nhận từ ví MoMo"
            : "Thanh toán thành công!",
        description:
          orderStatus?.statusPayment === "PENDING"
            ? "Ví MoMo đã ghi nhận giao dịch. Hệ thống đang chờ xác nhận hoàn tất đơn hàng."
            : "Đơn hàng của bạn tại HVL Shop đã được thanh toán thành công qua ví MoMo.",
      };
    }

    return {
      status: "FAILED",
      title: "Thanh toán qua MoMo thất bại",
      description: "Giao dịch trên ví MoMo không hoàn tất hoặc đã bị hủy.",
      failureReason: mapMomoResultCodeReason(momoResultCode),
    };
  }

  return {
    status: "PENDING",
    title: "Đơn hàng đang chờ thanh toán",
    description:
      "Hệ thống chưa nhận được xác nhận thanh toán cuối cùng. Vui lòng kiểm tra lại sau giây lát hoặc thực hiện thanh toán lại.",
  };
}
