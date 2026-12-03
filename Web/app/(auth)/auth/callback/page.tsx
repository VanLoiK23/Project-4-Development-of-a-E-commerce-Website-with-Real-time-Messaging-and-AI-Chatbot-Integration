"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { exchangeGoogleLoginCode } from "@/api/auth";
import { useAuth } from "@/context/AuthContext";
import { getPostLoginRedirectUrl } from "@/lib/safe-redirect";

function GoogleLoginCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuth();
  const started = useRef(false);
  const [message, setMessage] = useState("Đang hoàn tất đăng nhập Google...");

  const code = searchParams.get("code");
  const error = searchParams.get("error");

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (error || !code) {
      const errorMessages: Record<string, string> = {
        account_locked: "Tài khoản của bạn đã bị khóa.",
        google_email_unverified: "Google chưa xác thực địa chỉ email này.",
        google_login_failed: "Không thể đăng nhập bằng Google. Vui lòng thử lại.",
        google_profile_invalid: "Không nhận được thông tin email hợp lệ từ Google.",
      };
      setMessage(errorMessages[error ?? ""] ?? "Phiên đăng nhập Google không hợp lệ.");
      return;
    }

    void (async () => {
      const result = await exchangeGoogleLoginCode(code);
      if (!result.ok) {
        setMessage(result.error.message);
        return;
      }

      setAuth({ isAuthenticated: true, user: result.data });

      let rawNext: string | null = null;
      try {
        rawNext = sessionStorage.getItem("google_login_next");
        sessionStorage.removeItem("google_login_next");
      } catch (storageError) {
        console.warn("Could not read the post-login destination:", storageError);
      }

      const destination = getPostLoginRedirectUrl(result.data.role, rawNext);
      if (destination === "/admin" || destination.startsWith("/admin/")) {
        window.location.replace(destination);
      } else {
        router.replace(destination);
      }
    })();
  }, [code, error, router, setAuth]);

  return (
    <main className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-xl font-semibold">Đăng nhập Google</h1>
      <p role="status">{message}</p>
      {(error || !code) && (
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => router.replace("/login")}
        >
          Quay lại đăng nhập
        </button>
      )}
    </main>
  );
}

export default function GoogleLoginCallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-[50vh] items-center justify-center px-6">
          Đang xử lý đăng nhập Google...
        </main>
      }
    >
      <GoogleLoginCallbackContent />
    </Suspense>
  );
}
