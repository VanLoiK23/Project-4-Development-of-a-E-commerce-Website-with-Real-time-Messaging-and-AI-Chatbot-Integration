import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, MailCheck } from "lucide-react-native";
import { requestPasswordReset } from "@/api/auth";
import { validateEmail } from "@/lib/validation";
import {
  AuthAlert,
  AuthBrandHeader,
  AuthButton,
  AuthTextField,
  ResendCountdown,
} from "@/components/auth";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setServerError(null);

    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;

    setIsLoading(true);

    try {
      const res = await requestPasswordReset({ email });
      if (!res.ok) {
        setServerError(res.error.message);
        return;
      }
      setIsSubmitted(true);
    } catch {
      setServerError("Không thể kết nối tới máy chủ. Vui lòng thử lại sau.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setServerError(null);
    try {
      const res = await requestPasswordReset({ email });
      if (!res.ok) {
        setServerError(res.error.message);
      }
    } catch {
      setServerError("Không thể gửi lại email lúc này. Vui lòng thử lại.");
    }
  };

  return (
    <View className="flex-1 bg-canvas">
      <AuthBrandHeader />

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
              Quên mật khẩu
            </Text>
            <Text className="text-sm text-ink-2 text-center mt-1.5 leading-5">
              Nhập địa chỉ email đăng ký để nhận liên kết đặt lại mật khẩu an
              toàn.
            </Text>
          </View>

          {isSubmitted ? (
            <View className="items-center gap-4">
              <View className="w-12 h-12 rounded-full bg-success-soft items-center justify-center">
                <MailCheck size={24} color="#15803D" strokeWidth={2} />
              </View>

              <View className="items-center gap-2">
                <Text className="text-base font-semibold text-ink text-center">
                  Kiểm tra hộp thư của bạn
                </Text>
                <Text className="text-sm text-ink-2 text-center leading-5">
                  Nếu email{" "}
                  <Text className="font-semibold text-ink">{email.trim()}</Text>{" "}
                  có tài khoản trên hệ thống, chúng tôi đã gửi một liên kết đặt
                  lại mật khẩu.
                </Text>
                <Text className="text-xs text-ink-3 text-center">
                  Liên kết có hiệu lực trong vòng 15 phút.
                </Text>
              </View>

              {serverError ? (
                <AuthAlert variant="danger" className="w-full">
                  {serverError}
                </AuthAlert>
              ) : null}

              <ResendCountdown onResend={handleResend} />

              <AuthButton
                variant="primary"
                className="w-full mt-1"
                onPress={() =>
                  router.push({
                    pathname: "/(auth)/reset-password",
                    params: { email: email.trim() },
                  })
                }
              >
                Nhập mã / Token đặt lại mật khẩu
              </AuthButton>

              <View className="w-full pt-3 border-t border-line items-center gap-2">
                <Text className="text-xs text-ink-3 text-center leading-4">
                  Không thấy email? Hãy kiểm tra hòm thư rác (Spam) hoặc tìm
                  kiếm từ khóa &quot;Phone Store&quot;.
                </Text>
                <Pressable
                  onPress={() => router.replace("/(auth)/login")}
                  className="flex-row items-center gap-1.5 py-1"
                >
                  <ArrowLeft size={14} color="#1E1E24" strokeWidth={2} />
                  <Text className="text-xs font-medium text-ink underline">
                    Quay lại trang Đăng nhập
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View className="gap-4">
              {serverError ? (
                <AuthAlert variant="danger">{serverError}</AuthAlert>
              ) : null}

              <AuthTextField
                label="Địa chỉ email đã đăng ký"
                placeholder="ten@domain.com"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (emailError) setEmailError(null);
                }}
                onBlur={() => setEmailError(validateEmail(email))}
                error={emailError}
                required
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                returnKeyType="done"
                onSubmitEditing={() => void handleSubmit()}
                disabled={isLoading}
              />

              <AuthButton
                variant="primary"
                loading={isLoading}
                onPress={() => void handleSubmit()}
              >
                Gửi liên kết đặt lại mật khẩu
              </AuthButton>

              <View className="flex-row items-center justify-center pt-1">
                <Text className="text-sm text-ink-2">Nhớ lại mật khẩu? </Text>
                <Pressable onPress={() => router.replace("/(auth)/login")}>
                  <Text className="text-sm font-semibold text-ink underline">
                    Đăng nhập ngay
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
