import axios from "axios";

/**
 * Xác định Base URL tự động theo môi trường thực thi:
 * - Server (SSR / Server Components trong Docker / Node.js):
 *   Dùng BACKEND_INTERNAL_URL (mặc định: http://backend:8080) để kết nối qua mạng nội bộ Docker.
 * - Client (Trình duyệt người dùng):
 *   Dùng NEXT_PUBLIC_BACKEND_URL (mặc định: http://localhost:8080/api/) để kết nối từ trình duyệt.
 */
export function getApiBaseUrl(): string {
  const isServer = typeof window === "undefined";
  const rawUrl = isServer
    ? process.env.BACKEND_INTERNAL_URL ||
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      "http://localhost:8080"
    : process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

  let cleaned = rawUrl.trim().replace(/\/+$/, "");
  if (!cleaned.endsWith("/api")) {
    cleaned += "/api";
  }
  return `${cleaned}/`;
}

const instance = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // gửi/nhận HttpOnly Cookie chứa Refresh Token
});

// Request Interceptor
instance.interceptors.request.use(
  function (config) {
    // Cập nhật baseURL động theo ngữ cảnh Server vs Client
    config.baseURL = getApiBaseUrl();

    console.log("[AXIOS REQUEST]", {
      baseURL: config.baseURL,
      url: config.url,
      fullUrl: `${(config.baseURL || "").replace(/\/?$/, "/")}${(config.url || "").replace(/^\/+/, "")}`,
      method: config.method,
    });

    if (typeof window !== "undefined") {
      const token = localStorage.getItem("access_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    } else {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  function (error) {
    return Promise.reject(error);
  }
);

// Response Interceptor
instance.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/refresh")
    ) {
      originalRequest._retry = true;
      try {
        const refreshEndpoint = `${getApiBaseUrl()}auth/refresh`;
        const res = await axios.post(
          refreshEndpoint,
          {},
          { withCredentials: true }
        );

        const newAccessToken = res.data?.accessToken || res.data?.data?.accessToken;

        if (typeof window !== "undefined" && newAccessToken) {
          localStorage.setItem("access_token", newAccessToken);
        }

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return instance(originalRequest);
      } catch (refreshError) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("access_token");
          if (window.location.pathname !== "/login") {
            window.location.href = "/login";
          }
        }
        return Promise.reject(refreshError);
      }
    }

    const backendError = error.response?.data || {
      message: error.message || "An unexpected error occurred",
      status: error.response?.status || 500,
      code: error.code || "UNKNOWN_ERROR",
    };
    console.error("[AXIOS ERROR]", {
      url: error.config?.url,
      httpStatus: error.response?.status,
      axiosCode: error.code,
      axiosMessage: error.message,
      data: error.response?.data,
    });
    return Promise.reject(backendError);
  }
);

export default instance;
