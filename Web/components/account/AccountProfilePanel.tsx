"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { updateAccountProfile } from "@/api/auth";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";

export function AccountProfilePanel() {
  const { auth, isAppLoading, setAuth } = useAuth();
  const [fullName, setFullName] = useState(auth.user?.fullName ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    setFullName(auth.user?.fullName ?? "");
  }, [auth.user?.fullName]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedFullName = fullName.trim();

    if (!trimmedFullName) {
      setFeedback({ type: "error", message: "Vui lòng nhập họ và tên." });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    const result = await updateAccountProfile({ fullName: trimmedFullName });

    if (result.ok) {
      setAuth({ isAuthenticated: true, user: result.data });
      setFullName(result.data.fullName);
      setFeedback({
        type: "success",
        message: "Thông tin cá nhân đã được cập nhật.",
      });
    } else {
      setFeedback({ type: "error", message: result.error.message });
    }

    setIsSaving(false);
  }

  if (isAppLoading) {
    return (
      <div
        className="space-y-4 rounded-xl border border-line bg-surface p-5 sm:p-7"
        aria-label="Đang tải thông tin tài khoản"
        aria-busy="true"
      >
        <div className="h-6 w-48 animate-pulse rounded bg-surface-subtle" />
        <div className="h-11 animate-pulse rounded bg-surface-subtle" />
        <div className="h-11 animate-pulse rounded bg-surface-subtle" />
      </div>
    );
  }

  if (!auth.isAuthenticated || !auth.user) {
    return (
      <div className="rounded-xl border border-line bg-surface p-6 text-center sm:p-8">
        <h2 className="text-lg font-semibold text-ink">Bạn chưa đăng nhập</h2>
        <p className="mt-2 text-sm text-ink-2">
          Đăng nhập để xem thông tin tài khoản của bạn.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-md bg-brand px-4 py-2 text-base font-medium text-ink-inverse transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <section className="rounded-xl border border-line bg-surface p-5 shadow-sm sm:p-7">
      <div className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">Thông tin cá nhân</h2>
          <p className="mt-1 text-sm leading-6 text-ink-2">
            Cập nhật họ và tên của bạn. Email và tên đăng nhập không thể chỉnh
            sửa tại đây.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-full bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-2">
          Hồ sơ tài khoản
        </span>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <TextField
            id="account-full-name"
            label="Họ và tên"
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value);
              setFeedback(null);
            }}
            maxLength={100}
            required
          />
          <TextField
            id="account-email"
            label="Email"
            type="email"
            value={auth.user.email || "Chưa cập nhật"}
            readOnly
          />
          <TextField
            id="account-username"
            label="Tên đăng nhập"
            value={auth.user.username || "Chưa cập nhật"}
            readOnly
          />
          <TextField
            id="account-role"
            label="Loại tài khoản"
            value={
              auth.user.role.toLowerCase() === "admin"
                ? "Quản trị viên"
                : "Khách hàng"
            }
            readOnly
          />
        </div>

        {feedback && (
          <p
            className={`mt-4 text-sm ${
              feedback.type === "success" ? "text-success" : "text-danger"
            }`}
            role={feedback.type === "error" ? "alert" : "status"}
          >
            {feedback.message}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Link
            href="/account/change-password"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-line px-4 py-2 text-base font-medium text-ink transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Đổi mật khẩu
          </Link>
          <Button
            type="submit"
            disabled={isSaving || fullName.trim() === auth.user.fullName}
            loading={isSaving}
            className="w-full sm:w-auto"
          >
            {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
          </Button>
        </div>
      </form>
    </section>
  );
}
