import * as Linking from "expo-linking";
import axiosClient, { getApiBaseUrl } from "@/api/axiosClient";
import {
  clearAuthStorage,
  getStoredAccessToken,
  removeStoredAccessToken,
  setStoredAccessToken,
  setStoredUser,
} from "@/lib/auth-token";
import {
  AccountResponse,
  ApiResponse,
  AuthError,
  AuthProvider,
  BackendErrorResponse,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginParams,
  LoginRequest,
  LoginResponse,
  MessageResponse,
  RefreshTokenResponse,
  RegisterParams,
  RegisterRequest,
  RequestResetParams,
  ResendOtpParams,
  ResetPasswordParams,
  ResetPasswordRequest,
  SendOtpParams,
  SendOtpResponse,
  UpdateAccountProfileRequest,
  User,
  ValidateRequestDTO,
  VerifyOtpParams,
  VerifyOtpResponse,
} from "@/types/auth";

interface FetchApiError {
  status: number;
  data: BackendErrorResponse | string | null;
  message: string;
}

function toFetchApiError(axiosError: unknown): FetchApiError {
  const err = axiosError as Record<string, unknown> | null;

  if (err && typeof err === "object") {
    if ("status" in err || "message" in err) {
      return {
        status: typeof err.status === "number" ? err.status : 0,
        data: err as unknown as BackendErrorResponse,
        message:
          typeof err.message === "string" ? err.message : "Lỗi không xác định",
      };
    }

    if ("response" in err && err.response && typeof err.response === "object") {
      const response = err.response as {
        status?: number;
        data?: BackendErrorResponse | string | null;
      };
      const responseData = response.data;
      const responseMessage =
        responseData &&
        typeof responseData === "object" &&
        "message" in responseData &&
        typeof responseData.message === "string"
          ? responseData.message
          : undefined;

      return {
        status: response.status ?? 0,
        data: responseData ?? null,
        message:
          responseMessage ??
          (typeof err.message === "string"
            ? err.message
            : "Lỗi không xác định"),
      };
    }
  }

  return {
    status: 0,
    data: null,
    message:
      "Không thể kết nối tới máy chủ. Vui lòng kiểm tra đường truyền và thử lại.",
  };
}

async function fetchAuth<T>(
  endpoint: string,
  options: {
    method?: string;
    body?: string;
    headers?: Record<string, string>;
  } = {}
): Promise<T> {
  const path = endpoint.replace(/^\/+/, "");
  const method = (options.method || "GET").toLowerCase() as
    | "get"
    | "post"
    | "put"
    | "patch"
    | "delete";

  const extraConfig = {
    headers: options.headers ?? {},
    withCredentials: true,
  };

  try {
    let response;
    if (options.body !== undefined) {
      const bodyData = JSON.parse(options.body);
      response = await axiosClient[method]<T>(path, bodyData, extraConfig);
    } else {
      response = await (
        axiosClient[method] as (
          url: string,
          config: object
        ) => Promise<{ data: T }>
      )(path, extraConfig);
    }
    return response.data;
  } catch (axiosError: unknown) {
    throw toFetchApiError(axiosError);
  }
}

export async function getAccessToken(): Promise<string | null> {
  return getStoredAccessToken();
}

export async function setAccessToken(token: string): Promise<void> {
  await setStoredAccessToken(token);
}

export async function removeAccessToken(): Promise<void> {
  await removeStoredAccessToken();
}


export function toUser(account: AccountResponse): User {
  return {
    id: account.id,
    email: account.email,
    fullName: account.fullName,
    username: account.username,
    hasPassword: account.hasPassword,
    role: account.role.toLowerCase() as "admin" | "customer",
    status: account.status,
    createdAt: account.createdAt
      ? typeof account.createdAt === "string"
        ? account.createdAt
        : (account.createdAt as Date).toISOString()
      : undefined,
    emailVerified: account.status === "ACTIVE",
  };
}

function toAuthError(error: unknown): AuthError {
  const err = error as FetchApiError;

  if (!err || typeof err !== "object" || !("status" in err)) {
    return {
      code: "NETWORK_ERROR",
      message:
        "Không thể kết nối tới máy chủ. Vui lòng kiểm tra đường truyền và thử lại.",
    };
  }

  const status = err.status ?? 0;
  const rawData = err.data;

  const rawMessage =
    rawData && typeof rawData === "object"
      ? rawData.message
      : typeof rawData === "string"
        ? rawData
        : err.message;

  const backendMessage =
    typeof rawMessage === "string"
      ? rawMessage
      : rawMessage && typeof rawMessage === "object"
        ? Object.values(rawMessage).join("; ")
        : "Đã xảy ra lỗi không xác định. Vui lòng thử lại.";

  const validationErrors =
    rawMessage && typeof rawMessage === "object"
      ? (rawMessage as Record<string, string>)
      : undefined;

  let errorCode: AuthError["code"] = "UNKNOWN_ERROR";
  let userMessage = backendMessage;

  if (status === 0) {
    errorCode = "NETWORK_ERROR";
    userMessage =
      "Không thể kết nối tới máy chủ. Vui lòng kiểm tra đường truyền và thử lại.";
  } else if (status === 406 || status === 401) {
    errorCode = "INVALID_CREDENTIALS";
    userMessage =
      backendMessage ||
      "Email/username hoặc mật khẩu không chính xác. Vui lòng thử lại.";
  } else if (status === 423) {
    errorCode = "ACCOUNT_LOCKED";
    userMessage =
      backendMessage ||
      "Tài khoản của bạn đã bị tạm khóa. Vui lòng liên hệ hỗ trợ hoặc đặt lại mật khẩu.";
  } else if (status === 400) {
    const lower = backendMessage.toLowerCase();

    if (
      lower.includes("email") &&
      (lower.includes("exist") || lower.includes("đã tồn tại"))
    ) {
      errorCode = "EMAIL_TAKEN";
      userMessage = "Email này đã được đăng ký tài khoản.";
    } else if (lower.includes("otp") || lower.includes("mã xác thực")) {
      errorCode = "OTP_INVALID";
    } else if (lower.includes("token") || lower.includes("expired")) {
      errorCode = "TOKEN_INVALID";
      userMessage =
        "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn (hiệu lực tối đa 15 phút).";
    } else if (lower.includes("not found")) {
      errorCode = "USER_NOT_FOUND";
      userMessage = "Không tìm thấy tài khoản nào phù hợp với yêu cầu này.";
    } else if (validationErrors) {
      errorCode = "VALIDATION_ERROR";
      const firstVal = Object.values(validationErrors)[0];
      userMessage =
        (typeof firstVal === "string" ? firstVal : null) ||
        "Dữ liệu không hợp lệ.";
    } else {
      errorCode = "VALIDATION_ERROR";
    }
  } else if (status === 404) {
    const lower = backendMessage.toLowerCase();

    if (lower.includes("refresh")) {
      errorCode = "TOKEN_EXPIRED";
      userMessage = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
    } else if (lower.includes("not found")) {
      errorCode = "USER_NOT_FOUND";
    }
  }

  return {
    code: errorCode,
    message: userMessage,
    validationErrors,
  };
}

export async function login(
  params: LoginParams
): Promise<ApiResponse<User>> {
  const credential = (
    params.userNameOrEmail ??
    params.email ??
    ""
  ).trim();

  const payload: LoginRequest = {
    userNameOrEmail: credential,
    password: params.password,
  };

  try {
    const data = await fetchAuth<LoginResponse>("auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (data.token?.accessToken) {
      await setAccessToken(data.token.accessToken);
    }

    const user = toUser(data.user);
    await setStoredUser(user);

    return {
      ok: true,
      data: user,
    };
  } catch (error) {
    return { ok: false, error: toAuthError(error) };
  }
}

export async function register(
  params: RegisterParams
): Promise<ApiResponse<{ email: string; account: AccountResponse }>> {
  const payload: RegisterRequest = {
    firstName: params.firstName.trim(),
    lastName: params.lastName.trim(),
    phone: params.phone.trim(),
    email: params.email.trim(),
    ngaySinh: params.ngaySinh,
    gender: params.gender,
    password: params.password,
  };

  try {
    const data = await fetchAuth<AccountResponse>("auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return {
      ok: true,
      data: {
        email: data.email,
        account: data,
      },
    };
  } catch (error) {
    return { ok: false, error: toAuthError(error) };
  }
}

export async function sendOtpCheckEmail(
  params: ValidateRequestDTO | SendOtpParams
): Promise<ApiResponse<SendOtpResponse>> {
  const payload: ValidateRequestDTO = {
    email: params.email.trim(),
    otp: params.otp,
  };

  try {
    const data = await fetchAuth<SendOtpResponse>("auth/send-otp-check-email", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: toAuthError(error) };
  }
}

export async function resendOtp(
  params: ResendOtpParams
): Promise<ApiResponse<{ resent: boolean }>> {
  const res = await sendOtpCheckEmail({
    email: params.email,
  });

  if (!res.ok) {
    return { ok: false, error: res.error };
  }

  return {
    ok: true,
    data: { resent: res.data.isSuccess },
  };
}

export async function verifyOtp(
  params: VerifyOtpParams
): Promise<ApiResponse<{ verified: boolean }>> {
  const otpValue = (params.otp ?? params.code ?? "").trim();

  if (!otpValue) {
    return {
      ok: false,
      error: {
        code: "OTP_INVALID",
        message: "Vui lòng nhập đầy đủ mã xác thực 6 số.",
      },
    };
  }

  const payload: ValidateRequestDTO = {
    email: params.email.trim(),
    otp: otpValue,
  };

  try {
    const data = await fetchAuth<VerifyOtpResponse>("auth/verify-otp", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (!data.success) {
      return {
        ok: false,
        error: {
          code: "OTP_INVALID",
          message:
            "Mã xác thực không đúng hoặc đã hết hạn. Vui lòng thử lại.",
        },
      };
    }

    return {
      ok: true,
      data: { verified: true },
    };
  } catch (error) {
    return { ok: false, error: toAuthError(error) };
  }
}

export async function requestPasswordReset(
  params: RequestResetParams | ForgotPasswordRequest
): Promise<ApiResponse<{ sent: boolean }>> {
  const payload: ForgotPasswordRequest = {
    email: params.email.trim(),
  };

  try {
    const data = await fetchAuth<{ success: boolean }>("auth/forgot-password", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return {
      ok: true,
      data: { sent: data.success },
    };
  } catch (error) {
    return { ok: false, error: toAuthError(error) };
  }
}

export async function verifyResetToken(
  token?: string | null
): Promise<ApiResponse<{ valid: boolean }>> {
  if (!token || token.trim().length === 0) {
    return {
      ok: false,
      error: {
        code: "TOKEN_INVALID",
        message:
          "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.",
      },
    };
  }

  return {
    ok: true,
    data: { valid: true },
  };
}

export async function resetPassword(
  params: ResetPasswordParams
): Promise<ApiResponse<{ success: boolean }>> {
  const payload: ResetPasswordRequest = {
    token: params.token.trim(),
    password: params.password,
  };

  try {
    const data = await fetchAuth<{ success: boolean }>("auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (!data?.success) {
      return {
        ok: false,
        error: {
          code: "TOKEN_INVALID",
          message:
            "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn (hiệu lực tối đa 15 phút).",
        },
      };
    }

    return {
      ok: true,
      data: { success: true },
    };
  } catch (error) {
    return { ok: false, error: toAuthError(error) };
  }
}

export async function getAccount(): Promise<ApiResponse<AccountResponse>> {
  try {
    const data = await fetchAuth<AccountResponse>("auth/account", {
      method: "GET",
    });

    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: toAuthError(error) };
  }
}

export async function updateAccountProfile(
  params: UpdateAccountProfileRequest
): Promise<ApiResponse<User>> {
  try {
    const data = await fetchAuth<AccountResponse>("auth/account/profile", {
      method: "PUT",
      body: JSON.stringify(params),
    });

    const user = toUser(data);
    await setStoredUser(user);

    return { ok: true, data: user };
  } catch (error) {
    return { ok: false, error: toAuthError(error) };
  }
}

export async function changeAccountPassword(
  params: ChangePasswordRequest
): Promise<ApiResponse<{ updated: boolean }>> {
  try {
    await fetchAuth<MessageResponse>("auth/account/password", {
      method: "PUT",
      body: JSON.stringify({
        newPassword: params.newPassword,
        ...(params.currentPassword
          ? { currentPassword: params.currentPassword }
          : {}),
      }),
    });

    return { ok: true, data: { updated: true } };
  } catch (error) {
    return { ok: false, error: toAuthError(error) };
  }
}

export async function logout(): Promise<void> {
  try {
    await fetchAuth<MessageResponse>("auth/logout", {
      method: "POST",
      body: JSON.stringify({}),
    });
  } catch (error) {
    console.warn("Logout API error:", error);
  } finally {
    await clearAuthStorage();
  }
}

export async function refreshAccessToken(): Promise<
  ApiResponse<RefreshTokenResponse>
> {
  try {
    const data = await fetchAuth<RefreshTokenResponse>("auth/refresh", {
      method: "POST",
      body: JSON.stringify({}),
    });

    if (data.accessToken) {
      await setAccessToken(data.accessToken);
    }

    return { ok: true, data };
  } catch (error) {
    await clearAuthStorage();
    return { ok: false, error: toAuthError(error) };
  }
}

export async function getAuthProviders(): Promise<AuthProvider[]> {
  return [
    {
      id: "google",
      name: "Google",
      isDefault: true,
    },
  ];
}

export function getSocialLoginUrl(providerId: AuthProvider["id"]): string {
  const backendRoot = getApiBaseUrl().replace(/\/api\/?$/, "");
  return `${backendRoot}/oauth2/authorization/${providerId}`;
}

export async function loginWithSocial(
  providerId: AuthProvider["id"]
): Promise<void> {
  const url = getSocialLoginUrl(providerId);
  await Linking.openURL(url);
}

export async function exchangeGoogleLoginCode(
  code: string
): Promise<ApiResponse<User>> {
  try {
    const data = await fetchAuth<LoginResponse>("auth/oauth2/exchange", {
      method: "POST",
      body: JSON.stringify({ code }),
    });

    if (data.token?.accessToken) {
      await setAccessToken(data.token.accessToken);
    }

    const user = toUser(data.user);
    await setStoredUser(user);

    return { ok: true, data: user };
  } catch (error) {
    return { ok: false, error: toAuthError(error) };
  }
}
