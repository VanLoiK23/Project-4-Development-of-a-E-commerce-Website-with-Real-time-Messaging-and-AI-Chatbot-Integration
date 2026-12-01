import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";

export function ChangePasswordPanel() {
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

      <div
        role="note"
        className="mt-5 rounded-lg border border-info/20 bg-info-soft px-4 py-3 text-sm leading-6 text-ink"
      >
        Giao diện đổi mật khẩu hiện chưa kết nối API. Chưa có thay đổi nào được
        lưu.
      </div>

      <form className="mt-5 space-y-4" aria-label="Biểu mẫu đổi mật khẩu">
        <TextField
          id="current-password"
          name="currentPassword"
          type="password"
          label="Mật khẩu hiện tại"
          placeholder="Nhập mật khẩu hiện tại"
          autoComplete="current-password"
          disabled
        />
        <TextField
          id="new-password"
          name="newPassword"
          type="password"
          label="Mật khẩu mới"
          placeholder="Nhập mật khẩu mới"
          hint="Khi chức năng được kết nối, mật khẩu cần tối thiểu 8 ký tự, gồm chữ và số."
          autoComplete="new-password"
          disabled
        />
        <TextField
          id="confirm-password"
          name="confirmPassword"
          type="password"
          label="Nhập lại mật khẩu mới"
          placeholder="Nhập lại mật khẩu mới"
          autoComplete="new-password"
          disabled
        />

        <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/forgot-password"
            className="min-h-[44px] inline-flex items-center text-sm font-medium text-ink-2 underline underline-offset-4 hover:text-ink"
          >
            Quên mật khẩu?
          </Link>
          <Button type="submit" disabled className="w-full sm:w-auto">
            Cập nhật mật khẩu
          </Button>
        </div>
      </form>
    </section>
  );
}
