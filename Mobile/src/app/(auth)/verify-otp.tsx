import React, { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft } from "lucide-react-native";
import { register, resendOtp, verifyOtp } from "@/api/auth";
import {
  clearPendingRegistration,
  getPendingRegistration,
} from "@/lib/auth-pending";
import { maskEmail } from "@/lib/formatters";
import type { RegisterRequest } from "@/types/auth";
import {
  AuthAlert,
  AuthBrandHeader,
  AuthButton,
  AuthStepper,
  OtpInput,
  OtpInputHandle,
  ResendCountdown,
} from "@/components/auth";

export default function VerifyOtpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ email?: string }>();
  const otpInputRef = useRef<OtpInputHandle>(null);

  const [email, setEmail] = useState(
    typeof params.email === "string" ? params.email : ""
  );
  const [pendingRegisterData, setPendingRegisterData] =
    useState<RegisterRequest | null>(null);
  const [isCheckingStorage, setIsCheckingStorage] = useState(true);

  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "danger" | "warn" | "success" | "info";
    message: string;
    isNetwork?: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const pending = await getPendingRegistration();
      if (!active) return;

      const resolvedEmail =
        (typeof params.email === "string" && params.email.trim()) ||
        pending.email;

      if (!resolvedEmail) {
        router.replace("/(auth)/register");
        return;
      }

      setEmail(resolvedEmail);
      setPendingRegisterData(pending.registerData);
      setIsCheckingStorage(false);
    })();

    return () => {
      active = false;
    };
  }, [params.email, router]);

  const handleVerify = async (codeToVerify?: string) => {
    const finalCode = codeToVerify ?? code;
    if (finalCode.length !== 6 || isLoading || isLocked) return;

    setFeedback(null);
    setIsLoading(true);

    try {
      const res = await verifyOtp({ email, otp: finalCode });

      if (!res.ok) {
        if (res.error.code === "OTP_ATTEMPTS_EXCEEDED") {
          setIsLocked(true);
          setCode("");
          setFeedback({
            type: "warn",
            message: res.error.message,
          });
          setIsLoading(false);
          return;
        }

        if (res.error.code === "OTP_EXPIRED") {
          setFeedback({
            type: "danger",
            message: res.error.message,
          });
          setIsLoading(false);
          return;
        }

        if (res.error.code === "NETWORK_ERROR") {
          setFeedback({
            type: "danger",
            message: res.error.message,
            isNetwork: true,
          });
          setIsLoading(false);
          return;
        }

        setCode("");
        setFeedback({
          type: "danger",
          message: res.error.message,
        });
        setTimeout(() => {
          otpInputRef.current?.focus();
        }, 50);
        setIsLoading(false);
        return;
      }

      const pending = await getPendingRegistration();
      const registerPayload = pendingRegisterData ?? pending.registerData;

      if (!registerPayload) {
        await clearPendingRegistration();
        setFeedback({
          type: "success",
          message:
            "Xác thực email thành công! Đang chuyển hướng sang trang Đăng nhập...",
        });
        setTimeout(() => {
          router.replace({
            pathname: "/(auth)/login",
            params: { verified: "1" },
          });
        }, 800);
        return;
      }

      setFeedback({
        type: "info",
        message: "Xác thực email thành công! Đang tiến hành tạo tài khoản...",
      });

      const registerRes = await register(registerPayload);

      if (!registerRes.ok) {
        setFeedback({
          type: "danger",
          message:
            registerRes.error.message ||
            "Đăng ký tài khoản không thành công. Vui lòng thử lại.",
          isNetwork: registerRes.error.code === "NETWORK_ERROR",
        });
        setIsLoading(false);
        return;
      }

      await clearPendingRegistration();

      setFeedback({
        type: "success",
        message:
          "Đăng ký thành công! Đang chuyển hướng sang trang Đăng nhập...",
      });

      setTimeout(() => {
        router.replace({
          pathname: "/(auth)/login",
          params: { registered: "1" },
        });
      }, 900);
    } catch {
      setFeedback({
        type: "danger",
        message: "Không thể kết nối tới máy chủ. Vui lòng thử lại.",
        isNetwork: true,
      });
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setFeedback({
      type: "info",
      message: "Đang tiến hành gửi lại mã xác thực...",
    });

    try {
      const res = await resendOtp({ email });
      if (res.ok) {
        setIsLocked(false);
        setCode("");
        setFeedback({
          type: "success",
          message: "Mã xác thực mới đã được gửi tới email của bạn.",
        });
        setTimeout(() => {
          otpInputRef.current?.focus();
        }, 50);
      } else {
        setFeedback({
          type: "danger",
          message: res.error.message,
          isNetwork: res.error.code === "NETWORK_ERROR",
        });
      }
    } catch {
      setFeedback({
        type: "danger",
        message: "Lỗi kết nối khi gửi lại mã. Vui lòng thử lại.",
        isNetwork: true,
      });
    }
  };

  if (isCheckingStorage && !email) {
    return (
      <View className="flex-1 bg-canvas">
        <AuthBrandHeader />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-canvas">
      <AuthBrandHeader
        onBackPress={() => router.replace("/(auth)/register")}
      />

      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: Math.max(insets.bottom, 24),
        }}
      >
        <View className="w-full max-w-[440px] self-center bg-surface rounded-2xl border border-line p-6 gap-5">
          <View className="items-center">
            <Text className="text-2xl font-bold text-ink text-center">
              Xác thực email
            </Text>
            <Text className="text-sm text-ink-2 text-center mt-1.5 leading-5">
              Bước cuối cùng để hoàn tất đăng ký và bảo vệ tài khoản của bạn.
            </Text>
          </View>

          <AuthStepper currentStep={2} className="mb-0" />

          <View className="items-center gap-1">
            <Text className="text-sm text-ink-2 text-center">
              Chúng tôi đã gửi mã gồm 6 chữ số tới:
            </Text>
            <Text className="text-base font-semibold text-ink font-mono">
              {maskEmail(email)}
            </Text>
            <Text className="text-xs text-ink-3">
              Mã có hiệu lực trong vòng 5 phút
            </Text>
          </View>

          {feedback ? (
            <AuthAlert variant={feedback.type}>
              <View className="gap-2">
                <Text className="text-sm text-ink leading-5">
                  {feedback.message}
                </Text>
                {feedback.isNetwork ? (
                  <Pressable onPress={() => void handleVerify()}>
                    <Text className="text-sm font-semibold text-ink underline">
                      Thử lại ngay
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </AuthAlert>
          ) : null}

          <View className="gap-5">
            <OtpInput
              ref={otpInputRef}
              value={code}
              onChange={(val) => {
                setCode(val);
                if (feedback && feedback.type === "danger") setFeedback(null);
              }}
              onComplete={(completedCode) => void handleVerify(completedCode)}
              disabled={isLoading || isLocked}
              error={Boolean(feedback && feedback.type === "danger")}
            />

            <AuthButton
              variant="primary"
              disabled={code.length !== 6 || isLocked}
              loading={isLoading}
              onPress={() => void handleVerify()}
            >
              Xác nhận
            </AuthButton>
          </View>

          <ResendCountdown onResend={handleResend} disabled={isLoading} />

          <View className="pt-3 border-t border-line items-center gap-2">
            <Pressable
              onPress={() => router.replace("/(auth)/register")}
              className="flex-row items-center gap-1.5 py-1"
            >
              <ArrowLeft size={14} color="#5A5D68" strokeWidth={2} />
              <Text className="text-xs font-medium text-ink-2 underline">
                Đổi địa chỉ email khác
              </Text>
            </Pressable>
            <Text className="text-[11px] text-ink-3 text-center leading-4">
              Không thấy email? Hãy kiểm tra thư mục rác (Spam / Junk) hoặc đợi
              hết thời gian để gửi lại.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
