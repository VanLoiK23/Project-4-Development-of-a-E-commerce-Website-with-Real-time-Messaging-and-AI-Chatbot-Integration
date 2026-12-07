const DEFAULT_SERVER_ORIGIN = "http://192.168.1.81:8080";

export function resolveServerOrigin(): string {
  const raw = process.env.EXPO_PUBLIC_API_URL || DEFAULT_SERVER_ORIGIN;
  return raw.trim().replace(/\/api\/?$/, "").replace(/\/+$/, "");
}

export function resolveMediaUrl(
  rawUrl?: string | null,
  fallbackFolder = "/images"
): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "";

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }

  const origin = resolveServerOrigin();
  // nếu url bắt đầu bằng đường dẫn tương đối
  if (trimmed.startsWith("/")) {
    return `${origin}${trimmed}`;
  }

  const folder = fallbackFolder.startsWith("/")
    ? fallbackFolder
    : `/${fallbackFolder}`;
  return `${origin}${folder.replace(/\/+$/, "")}/${trimmed}`;
}
