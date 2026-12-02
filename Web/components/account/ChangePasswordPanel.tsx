"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { changeAccountPassword } from "@/api/auth";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useAuth } from "@/context/AuthContext";
import {
  validatePassword,
  validatePasswordMatch,
} from "@/lib/validation";

export function ChangePasswordPanel() {
  const { auth, isAppLoading, setAuth } = useAuth();
  const requiresCurrentPassword = auth.user?.hasPassword !== false;
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const errors: typeof fieldErrors = {};
    if (requiresCurrentPassword && !currentPassword) {
      errors.currentPassword = "Vui lòng nhập mật khẩu hiện tại.";
    }

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      errors.newPassword = passwordError;
    }

    const confirmationError = validatePasswordMatch(
      newPassword,
      confirmPassword
    );
    if (confirmationError) {
      errors.confirmPassword = confirmationError;
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFeedback(null);
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    const result = await changeAccountPassword({
      currentPassword: requiresCurrentPassword ? currentPassword : undefined,
      newPassword,
    });

    if (result.ok) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      if (auth.user) {
        setAuth({
          ...auth,
          user: { ...auth.user, hasPassword: true },
        });
      }
      setFeedback({
        type: "success",
        message: "Mật khẩu đã được cập nhật thành công.",
      });
    } else {
      setFeedback({ type: "error", message: result.error.message });
    }

    setIsSaving(false);
  }

  if (isAppLoading) {
    return (
      <section
        className="space-y-4 rounded-xl border border-line bg-surface p-5 shadow-sm sm:p-7"
        aria-label="Đang tải thông tin tài khoản"
        aria-busy="true"
      >
        <div className="h-6 w-48 animate-pulse rounded bg-surface-subtle" />
        <div className="h-11 animate-pulse rounded bg-surface-subtle" />
        <div className="h-11 animate-pulse rounded bg-surface-subtle" />
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-line bg-surface p-5 shadow-sm sm:p-7">
      <div className="flex items-start gap-3 border-b border-line pb-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-ink">
          <Icon icon={LockKeyhole} size={19} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-ink">Cập nhật mật khẩu</h2>
          <p className="mt-1 text-sm leading-6 text-ink-2">
            Dùng mật khẩu mạnh và không dùng lại mật khẩu ở dịch vụ khác.
          </p>
        </div>
      </div>

      <form
        className="mt-5 space-y-4"
        aria-label="Biểu mẫu đổi mật khẩu"
        onSubmit={handleSubmit}
      >
        {requiresCurrentPassword && (
          <TextField
            id="current-password"
            name="currentPassword"
            type="password"
            label="Mật khẩu hiện tại"
            placeholder="Nhập mật khẩu hiện tại"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => {
              setCurrentPassword(event.target.value);
              setFieldErrors((previous) => ({
                ...previous,
                currentPassword: undefined,
              }));
            }}
            error={fieldErrors.currentPassword}
            required
          />
        )}
        {!isAppLoading && auth.user?.hasPassword === false && (
          <p className="text-sm leading-6 text-ink-2" role="note">
            Tài khoản đăng nhập bằng Google chưa có mật khẩu. Bạn có thể tạo
            mật khẩu mới mà không cần nhập mật khẩu hiện tại.
          </p>
        )}
        <TextField
          id="new-password"
          name="newPassword"
          type="password"
          label="Mật khẩu mới"
          placeholder="Nhập mật khẩu mới"
          hint="Tối thiểu 8 ký tự, gồm ít nhất một chữ cái và một chữ số."
          autoComplete="new-password"
          value={newPassword}
          onChange={(event) => {
            setNewPassword(event.target.value);
            setFieldErrors((previous) => ({
              ...previous,
              newPassword: undefined,
              confirmPassword: undefined,
            }));
          }}
          error={fieldErrors.newPassword}
          minLength={8}
          required
        />
        <TextField
          id="confirm-password"
          name="confirmPassword"
          type="password"
          label="Nhập lại mật khẩu mới"
          placeholder="Nhập lại mật khẩu mới"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            setFieldErrors((previous) => ({
              ...previous,
              confirmPassword: undefined,
            }));
          }}
          error={fieldErrors.confirmPassword}
          required
        />

        {feedback && (
          <p
            className={`text-sm ${
              feedback.type === "success" ? "text-success" : "text-danger"
            }`}
            role={feedback.type === "error" ? "alert" : "status"}
          >
            {feedback.message}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/forgot-password"
            className="min-h-[44px] inline-flex items-center text-sm font-medium text-ink-2 underline underline-offset-4 hover:text-ink"
          >
            Quên mật khẩu?
          </Link>
          <Button
            type="submit"
            loading={isSaving}
            className="w-full sm:w-auto"
          >
            {isSaving ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
          </Button>
        </div>
      </form>
    </section>
  );
}
