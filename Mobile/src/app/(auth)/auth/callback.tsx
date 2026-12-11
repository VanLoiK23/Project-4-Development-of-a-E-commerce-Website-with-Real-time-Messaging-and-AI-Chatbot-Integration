import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { exchangeGoogleLoginCode } from "@/api/auth";
import { useAuth } from "@/context/AuthContext";
import { getPostLoginRoute } from "@/lib/auth-redirect";
import { AuthAlert, AuthBrandHeader, AuthButton } from "@/components/auth";

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  account_locked: "Tài khoản của bạn đã bị khóa.",
  google_email_unverified: "Google chưa xác thực địa chỉ email này.",
  google_login_failed: "Không thể đăng nhập bằng Google. Vui lòng thử lại.",
  google_profile_invalid: "Không nhận được thông tin email hợp lệ từ Google.",
};

export default function GoogleLoginCallbackScreen() {
  const router = useRouter();
  const { setSession } = useAuth();
  const params = useLocalSearchParams<{ code?: string; error?: string }>();
  const started = useRef(false);

  const [statusMessage, setStatusMessage] = useState(
    "Đang hoàn tất đăng nhập Google..."
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const code = typeof params.code === "string" ? params.code : undefined;
    const error = typeof params.error === "string" ? params.error : undefined;

    if (error || !code) {
      setErrorMessage(
        GOOGLE_ERROR_MESSAGES[error ?? ""] ??
          "Phiên đăng nhập Google không hợp lệ."
      );
      return;
    }

    void (async () => {
      const result = await exchangeGoogleLoginCode(code);
      if (!result.ok) {
        setErrorMessage(result.error.message);
        return;
      }

      await setSession(result.data);
      setStatusMessage("Đăng nhập thành công! Đang chuyển hướng...");
      const destination = getPostLoginRoute(result.data);
      router.replace(destination as never);
    })();
  }, [params.code, params.error, router, setSession]);

  return (
    <View className="flex-1 bg-canvas">
      <AuthBrandHeader
        onBackPress={() => router.replace("/(auth)/login")}
      />

      <View className="flex-1 items-center justify-center px-6">
        <View className="w-full max-w-[440px] bg-surface rounded-2xl border border-line p-6 items-center gap-4">
          <Text className="text-xl font-bold text-ink">Đăng nhập Google</Text>

          {errorMessage ? (
            <>
              <AuthAlert variant="danger" className="w-full">
                {errorMessage}
              </AuthAlert>
              <AuthButton
                variant="primary"
                onPress={() => router.replace("/(auth)/login")}
                className="w-full"
              >
                Quay lại đăng nhập
              </AuthButton>
            </>
          ) : (
            <View className="items-center gap-3 py-4">
              <ActivityIndicator size="large" color="#1E1E24" />
              <Text className="text-sm text-ink-2 text-center">
                {statusMessage}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
