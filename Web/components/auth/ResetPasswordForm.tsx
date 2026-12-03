"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PasswordField } from "@/components/ui/PasswordField";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { PasswordRequirements } from "@/components/auth/PasswordRequirements";
import { resetPassword } from "@/api/auth";
import { validatePassword, validatePasswordMatch } from "@/lib/validation";

interface ResetPasswordFormProps {
  token: string;
}

/**
 * Client Component ResetPasswordForm.
 * Validates new password with live requirements checklist and password match.
 * Submits { token, password } to POST /api/auth/reset-password and redirects to /login?reset=1.
 */
export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isTokenInvalid, setIsTokenInvalid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const pErr = validatePassword(password);
    const cErr = validatePasswordMatch(password, confirmPassword);

    setPasswordError(pErr);
    setConfirmError(cErr);

    if (pErr || cErr) return;

    setIsLoading(true);

    try {
      const res = await resetPassword({ token, password });

      if (!res.ok) {
        setServerError(res.error.message);
        if (res.error.code === "TOKEN_INVALID") {
          setIsTokenInvalid(true);
        }
        return;
      }

      router.push("/login?reset=1");
    } catch {
      setServerError("Không thể kết nối tới máy chủ. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isTokenInvalid) {
    return (
      <div className="w-full space-y-5 text-center">
        <Alert variant="danger">
          {serverError ||
            "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn (hiệu lực tối đa 15 phút)."}
        </Alert>

        <div className="space-y-2.5 pt-1">
          <Link href="/forgot-password" className="block w-full">
            <Button variant="primary" className="w-full">
              Yêu cầu liên kết mới
            </Button>
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-ink font-medium underline hover:text-ink-2"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Quay lại trang Đăng nhập</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      {serverError && <Alert variant="danger">{serverError}</Alert>}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <PasswordField
            id="reset-password"
            name="password"
            label="Mật khẩu mới"
            placeholder="Tối thiểu 8 ký tự"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordError) setPasswordError(null);
            }}
            onBlur={() => setPasswordError(validatePassword(password))}
            error={passwordError}
            required
            autoComplete="new-password"
            disabled={isLoading}
          />

          <PasswordRequirements password={password} />
        </div>

        <PasswordField
          id="reset-confirm-password"
          name="confirmPassword"
          label="Nhập lại mật khẩu mới"
          placeholder="Xác nhận mật khẩu"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (confirmError) setConfirmError(null);
          }}
          onBlur={() =>
            setConfirmError(validatePasswordMatch(password, confirmPassword))
          }
          error={confirmError}
          required
          autoComplete="new-password"
          disabled={isLoading}
        />

        <Button
          type="submit"
          variant="primary"
          className="w-full mt-2"
          loading={isLoading}
        >
          Lưu mật khẩu mới
        </Button>
      </form>

      <div className="text-center pt-2 text-sm text-ink-2">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs text-ink font-medium underline hover:text-ink-2"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Quay lại trang Đăng nhập</span>
        </Link>
      </div>
    </div>
  );
}
