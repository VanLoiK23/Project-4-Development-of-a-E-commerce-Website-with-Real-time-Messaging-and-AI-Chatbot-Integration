const INTERNAL_WEBVIEW_SCHEMES = ["about:", "javascript:", "blob:", "data:"];

function safeDecode(value: string): string {
  const normalized = value.replace(/\+/g, " ");
  try {
    return decodeURIComponent(normalized);
  } catch {
    return normalized;
  }
}

function stripQueryAndHash(rawUrl: string): string {
  const idxQuery = rawUrl.indexOf("?");
  const idxHash = rawUrl.indexOf("#");
  let end = rawUrl.length;
  if (idxQuery !== -1) end = Math.min(end, idxQuery);
  if (idxHash !== -1) end = Math.min(end, idxHash);
  return rawUrl.slice(0, end);
}

function normalizeBaseUrl(rawUrl: string): string {
  return stripQueryAndHash(rawUrl).replace(/\/+$/, "").toLowerCase();
}

function extractPathname(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.pathname.toLowerCase();
  } catch {
    const withoutQuery = stripQueryAndHash(rawUrl);
    const schemeEnd = withoutQuery.indexOf("://");
    const pathStart =
      schemeEnd !== -1
        ? withoutQuery.indexOf("/", schemeEnd + 3)
        : withoutQuery.indexOf("/");
    if (pathStart === -1) return "/";
    return withoutQuery.slice(pathStart).toLowerCase();
  }
}

export function isHttpOrHttpsUrl(rawUrl: string): boolean {
  return /^https?:\/\//i.test(rawUrl.trim());
}

export function isInternalWebViewUrl(rawUrl: string): boolean {
  const lower = rawUrl.trim().toLowerCase();
  return INTERNAL_WEBVIEW_SCHEMES.some((scheme) => lower.startsWith(scheme));
}

export function extractUrlQueryParams(rawUrl: string): Record<string, string> {
  const params: Record<string, string> = {};
  const trimmed = rawUrl.trim();
  const queryStart = trimmed.indexOf("?");
  if (queryStart === -1) return params;

  const hashStart = trimmed.indexOf("#", queryStart);
  const queryString =
    hashStart === -1
      ? trimmed.slice(queryStart + 1)
      : trimmed.slice(queryStart + 1, hashStart);

  if (!queryString) return params;

  for (const pair of queryString.split("&")) {
    if (!pair) continue;
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) {
      const key = safeDecode(pair).trim();
      if (key) params[key] = "";
      continue;
    }
    const key = safeDecode(pair.slice(0, eqIndex)).trim();
    const value = safeDecode(pair.slice(eqIndex + 1));
    if (key) {
      params[key] = value;
    }
  }

  return params;
}

export function extractExpectedReturnUrl(
  paymentUrl?: string | null
): string | null {
  if (!paymentUrl) return null;
  const query = extractUrlQueryParams(paymentUrl);
  const candidate =
    query.vnp_ReturnUrl || query.redirectUrl || query.returnUrl || "";
  const trimmed = candidate.trim();
  return isHttpOrHttpsUrl(trimmed) ? trimmed : null;
}

export function isPaymentResultUrl(
  rawUrl: string,
  expectedReturnUrl?: string | null
): boolean {
  const trimmed = rawUrl.trim();
  if (!isHttpOrHttpsUrl(trimmed)) return false;

  const pathname = extractPathname(trimmed);
  if (
    pathname === "/payment/result" ||
    pathname.startsWith("/payment/result/") ||
    pathname.endsWith("/payment/result")
  ) {
    return true;
  }

  if (expectedReturnUrl && isHttpOrHttpsUrl(expectedReturnUrl)) {
    const targetBase = normalizeBaseUrl(trimmed);
    const expectedBase = normalizeBaseUrl(expectedReturnUrl);
    if (
      targetBase === expectedBase ||
      targetBase.startsWith(`${expectedBase}/`)
    ) {
      return true;
    }
  }

  return false;
}

export function extractAndroidIntentFallbackUrl(
  intentUrl: string
): string | null {
  const match = intentUrl.match(/;S\.browser_fallback_url=([^;]+)/i);
  if (!match?.[1]) return null;
  const decoded = safeDecode(match[1]).trim();
  return isHttpOrHttpsUrl(decoded) ? decoded : null;
}

export function inferGatewayDisplayName(
  method?: string | null,
  url?: string | null
): string {
  const upperMethod = (method || "").toUpperCase();
  const lowerUrl = (url || "").toLowerCase();
  if (upperMethod.startsWith("MOMO") || lowerUrl.includes("momo.vn")) {
    return "Cổng thanh toán MoMo";
  }
  if (upperMethod === "VNPAY" || lowerUrl.includes("vnpay")) {
    return "Cổng thanh toán VNPay";
  }
  return "Cổng thanh toán trực tuyến";
}

export function extractUrlHostLabel(rawUrl?: string | null): string {
  if (!rawUrl) return "";
  try {
    return new URL(rawUrl).host;
  } catch {
    const match = rawUrl.match(/^https?:\/\/([^/?#]+)/i);
    return match?.[1] || "";
  }
}
