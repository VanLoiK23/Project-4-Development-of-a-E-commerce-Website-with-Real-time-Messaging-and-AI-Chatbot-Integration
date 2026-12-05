export type AccountRole = "ADMIN" | "CUSTOMER" | "admin" | "customer";
export type AccountStatus = "ACTIVE" | "LOCKED" | "active" | "locked";
export type Gender = "MALE" | "FEMALE" | "OTHER" | "Nam" | "Nữ" | "Khác";

export interface LoginRequest {
  userNameOrEmail: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  ngaySinh: string; // ISO yyyy-MM-dd
  gender: Gender | string;
  password: string;
}

export interface UpdateAccountProfileRequest {
  fullName: string;
}

export interface ChangePasswordRequest {
  currentPassword?: string;
  newPassword: string;
}

export interface ValidateRequestDTO {
  email: string;
  otp?: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  expiresIn: number;
}

export interface AccountResponse {
  id: number;
  fullName: string;
  email: string;
  username: string;
  hasPassword: boolean;
  role: "ADMIN" | "CUSTOMER";
  status: "ACTIVE" | "LOCKED";
  createdAt: string | Date;
}

export interface LoginResponse {
  token: TokenResponse;
  user: AccountResponse;
}

export interface MessageResponse {
  message: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
}

export interface SendOtpResponse {
  isSuccess: boolean;
}

export interface VerifyOtpResponse {
  success: boolean;
}

export interface SuccessResponse {
  success: boolean;
}

export type ForgotPasswordResponse = SuccessResponse;
export type ResetPasswordResponse = SuccessResponse;

export interface BackendErrorResponse<T = string | Record<string, string>> {
  timestamp?: string;
  status?: number;
  error?: string;
  message: T;
}

export type AuthMode = "login" | "register";

export interface User {
  id: string | number;
  email: string;
  fullName: string;
  username?: string;
  hasPassword?: boolean;
  phone?: string;
  role: "customer" | "admin" | "ADMIN" | "CUSTOMER";
  status?: "ACTIVE" | "LOCKED" | "active" | "locked";
  emailVerified?: boolean;
  createdAt?: string | Date;
}

export interface AuthError {
  code:
    | "INVALID_CREDENTIALS"
    | "ACCOUNT_LOCKED"
    | "EMAIL_UNVERIFIED"
    | "EMAIL_TAKEN"
    | "OTP_INVALID"
    | "OTP_EXPIRED"
    | "OTP_ATTEMPTS_EXCEEDED"
    | "TOKEN_INVALID"
    | "TOKEN_EXPIRED"
    | "NETWORK_ERROR"
    | "VALIDATION_ERROR"
    | "USER_NOT_FOUND"
    | "UNKNOWN_ERROR";
  message: string;
  remainingAttempts?: number;
  lockDurationMinutes?: number;
  field?: string;
  validationErrors?: Record<string, string>;
}

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: AuthError };

export interface LoginParams {
  userNameOrEmail?: string;
  email?: string;
  password: string;
}

export interface RegisterParams extends Partial<RegisterRequest> {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  ngaySinh: string;
  gender: Gender | string;
  password: string;
  confirmPassword?: string;
  acceptedTerms?: boolean;
  fullName?: string;
}

export interface SendOtpParams {
  email: string;
  otp?: string;
}

export interface VerifyOtpParams {
  email: string;
  otp?: string;
  code?: string;
}

export interface ResendOtpParams {
  email: string;
}

export interface RequestResetParams {
  email: string;
}

export interface ResetPasswordParams {
  token: string;
  password: string;
}

export interface AuthProvider {
  id: "google";
  name: string;
  isDefault: boolean;
}
