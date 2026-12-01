"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";

export function AccountProfilePanel() {
  const { auth, isAppLoading } = useAuth();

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
            Thông tin hồ sơ hiện được cung cấp bởi tài khoản đăng nhập.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-full bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-2">
          Chỉ xem
        </span>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <TextField
          id="account-full-name"
          label="Họ và tên"
          value={auth.user.fullName || "Chưa cập nhật"}
          readOnly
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

      <div className="mt-5 rounded-lg border border-line bg-canvas px-4 py-3">
        <p className="text-sm font-medium text-ink">Chưa thể chỉnh sửa hồ sơ</p>
        <p className="mt-1 text-sm leading-6 text-ink-2">
          Giao diện quản lý tài khoản đã sẵn sàng. Chức năng lưu thay đổi sẽ
          được bổ sung khi có API cập nhật hồ sơ.
        </p>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Link
          href="/account/change-password"
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-line px-4 py-2 text-base font-medium text-ink transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Đổi mật khẩu
        </Link>
        <Button type="button" disabled className="w-full sm:w-auto">
          Lưu thay đổi
        </Button>
      </div>
    </section>
  );
}
