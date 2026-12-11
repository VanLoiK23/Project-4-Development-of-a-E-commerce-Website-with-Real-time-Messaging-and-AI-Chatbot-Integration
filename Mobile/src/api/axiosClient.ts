import axios, {
  AxiosError,
  AxiosHeaders,
  InternalAxiosRequestConfig,
} from "axios";
import {
  clearAuthStorage,
  getStoredAccessToken,
  setStoredAccessToken,
} from "@/lib/auth-token";

const DEFAULT_LAN_API_URL = "http://192.168.1.81:8080";

export type UnauthorizedHandler = () => void | Promise<void>;

const unauthorizedHandlers = new Set<UnauthorizedHandler>();

export function registerUnauthorizedHandler(
  handler: UnauthorizedHandler
): () => void {
  unauthorizedHandlers.add(handler);
  return () => {
    unauthorizedHandlers.delete(handler);
  };
}

async function notifyUnauthorized(): Promise<void> {
  for (const handler of unauthorizedHandlers) {
    try {
      await handler();
    } catch (callbackError) {
    }
  }
}

export function getApiBaseUrl(): string {
  const rawUrl = process.env.EXPO_PUBLIC_API_URL || DEFAULT_LAN_API_URL;

  let cleaned = rawUrl.trim().replace(/\/+$/, "");
  if (!cleaned.endsWith("/api")) {
    cleaned += "/api";
  }
  return `${cleaned}/`;
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const axiosClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

axiosClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    config.baseURL = getApiBaseUrl();

    console.log("[AXIOS REQUEST]", {
      baseURL: config.baseURL,
      url: config.url,
      fullUrl: `${(config.baseURL || "").replace(/\/?$/, "/")}${(
        config.url || ""
      ).replace(/^\/+/, "")}`,
      method: config.method,
    });

    const token = await getStoredAccessToken();
    const headers = AxiosHeaders.from(config.headers);

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      headers.delete("Content-Type");
    } else {
      headers.set("Content-Type", "application/json");
    }

    config.headers = headers;
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

axiosClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError) => {
    console.log("🚨🚨🚨 AXIOS RESPONSE ERROR:", {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      response: error.response?.data,
    });

    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || "";

    const isRefreshRequest = requestUrl.includes("auth/refresh");
    const isLoginRequest = requestUrl.includes("auth/login");

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isRefreshRequest &&
      !isLoginRequest
    ) {
      originalRequest._retry = true;
      try {
        if (__DEV__) {
          console.log("[Auth] Refreshing token...");
        }

        const refreshEndpoint = `${getApiBaseUrl()}auth/refresh`;
        const res = await axios.post(
          refreshEndpoint,
          {},
          { withCredentials: true }
        );

        const newAccessToken =
          res.data?.accessToken || res.data?.data?.accessToken;

        if (__DEV__) {
          console.log("[Auth] Refreshing token...");
        }

        if (!newAccessToken) {
          throw new Error("Refresh response missing accessToken");
        }

        await setStoredAccessToken(newAccessToken);

        const retryHeaders = AxiosHeaders.from(originalRequest.headers);
        retryHeaders.set("Authorization", `Bearer ${newAccessToken}`);
        originalRequest.headers = retryHeaders;

        return axiosClient(originalRequest);
      } catch (refreshError) {
        await clearAuthStorage();
        await notifyUnauthorized();
        return Promise.reject(refreshError);
      }
    }

    if (status === 401 && !isLoginRequest) {
      await clearAuthStorage();
      await notifyUnauthorized();
    }

    const backendError = error.response?.data || {
      message: error.message || "An unexpected error occurred",
      status: error.response?.status || 500,
      code: error.code || "UNKNOWN_ERROR",
    };

    if (__DEV__) {
      console.error("[AXIOS ERROR]", {
        url: error.config?.url,
        httpStatus: error.response?.status,
        axiosCode: error.code,
        axiosMessage: error.message,
        data: error.response?.data,
      });
    }

    return Promise.reject(backendError);
  }
);

export default axiosClient;
