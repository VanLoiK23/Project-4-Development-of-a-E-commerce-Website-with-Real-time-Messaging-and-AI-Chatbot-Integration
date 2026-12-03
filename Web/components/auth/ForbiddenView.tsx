import Link from "next/link";
import { Home, LogIn, ShieldAlert } from "lucide-react";
import { Icon } from "@/components/ui/Icon";

export function ForbiddenView() {
  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-16 text-ink">
      <div className="w-full max-w-lg rounded-2xl border border-line bg-surface p-8 text-center shadow-sm sm:p-10">
        <div className="mx-auto mb-5 inline-flex h-16 w-16 items-center justify-center rounded-full bg-danger-soft text-danger">
          <Icon icon={ShieldAlert} size={32} />
        </div>

        <p className="text-xs font-bold uppercase tracking-wider text-danger">
          HTTP 403 · Forbidden
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          403 – Không có quyền truy cập
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-2 sm:text-base">
          Bạn không có quyền truy cập vào khu vực quản trị. Chỉ tài khoản có vai
          trò quản trị viên (ADMIN) mới được phép truy cập đường dẫn này.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-medium text-ink-inverse transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Icon icon={Home} size={18} />
            <span>Về trang chủ</span>
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Icon icon={LogIn} size={18} />
            <span>Đăng nhập</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
