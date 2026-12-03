import Link from "next/link";
import { SimpleAuthCard } from "@/components/auth/SimpleAuthCard";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { DevHint } from "@/components/auth/DevHint";
import { verifyResetToken } from "@/api/auth";

interface ResetPasswordViewProps {
  token?: string | null;
}

/**
 * Loading skeleton for reset-password routes.
 */
export function ResetPasswordLoading() {
  return (
    <div className="w-full max-w-[440px] mx-auto">
      <SimpleAuthCard
        title="Đặt lại mật khẩu mới"
        description="Đang xác thực liên kết bảo mật..."
      >
        <div className="space-y-4">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      </SimpleAuthCard>
    </div>
  );
}

/**
 * Shared Server Component view for both /reset-password/[token] and /reset-password?token=...
 */
export async function ResetPasswordView({ token }: ResetPasswordViewProps) {
  const normalizedToken = token?.trim() ?? "";
  const res = await verifyResetToken(normalizedToken);

  if (!res.ok) {
    return (
      <div className="w-full max-w-[440px] mx-auto">
        <SimpleAuthCard
          title="Liên kết không hợp lệ"
          description="Chúng tôi không thể xác thực yêu cầu đặt lại mật khẩu này."
        >
          <div className="space-y-5 text-center">
            <Alert variant="danger">
              Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn (hiệu lực
              tối đa 15 phút).
            </Alert>
            <div className="pt-2 space-y-2.5">
              <Link href="/forgot-password" className="block w-full">
                <Button variant="primary" className="w-full">
                  Yêu cầu liên kết mới
                </Button>
              </Link>
              <Link
                href="/login"
                className="inline-block text-sm font-medium text-ink-2 hover:text-ink underline"
              >
                Quay lại trang Đăng nhập
              </Link>
            </div>
          </div>
        </SimpleAuthCard>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[440px] mx-auto space-y-4">
      <SimpleAuthCard
        title="Đặt lại mật khẩu mới"
        description="Hãy tạo mật khẩu an toàn mới cho tài khoản của bạn."
      >
        <ResetPasswordForm token={normalizedToken} />
      </SimpleAuthCard>
      <DevHint />
    </div>
  );
}
