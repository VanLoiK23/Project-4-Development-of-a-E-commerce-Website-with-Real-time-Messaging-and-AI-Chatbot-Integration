import React, { ComponentRef, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft } from "lucide-react-native";
import { resetPassword, verifyResetToken } from "@/api/auth";
import { validatePassword, validatePasswordMatch } from "@/lib/validation";
import {
  AuthAlert,
  AuthBrandHeader,
  AuthButton,
  AuthPasswordField,
  AuthTextField,
  PasswordRequirements,
} from "@/components/auth";

function extractResetToken(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const queryMatch = trimmed.match(/[?&]token=([^&#]+)/i);
  if (queryMatch?.[1]) {
    try {
      return decodeURIComponent(queryMatch[1]).trim();
    } catch {
      return queryMatch[1].trim();
    }
  }

  const pathMatch = trimmed.match(/\/reset-password\/([^/?#]+)/i);
  if (pathMatch?.[1]) {
    try {
      return decodeURIComponent(pathMatch[1]).trim();
    } catch {
      return pathMatch[1].trim();
    }
  }

  return trimmed;
}

export default function ResetPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ token?: string; email?: string }>();

  const initialToken =
    typeof params.token === "string" ? extractResetToken(params.token) : "";
  const hasRouteToken = typeof params.token === "string";

  const confirmPasswordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [tokenInput, setTokenInput] = useState(initialToken);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isTokenInvalid, setIsTokenInvalid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!hasRouteToken) return;
    let active = true;
    void (async () => {
      const check = await verifyResetToken(initialToken);
      if (active && !check.ok) {
        setIsTokenInvalid(true);
        setServerError(check.error.message);
      }
    })();
    return () => {
      active = false;
    };
  }, [hasRouteToken, initialToken]);

  const handleSubmit = async () => {
    setServerError(null);

    const normalizedToken = extractResetToken(tokenInput);
    const tErr = !normalizedToken
      ? "Vui lòng nhập mã / token đặt lại mật khẩu từ email"
      : null;
    const pErr = validatePassword(password);
    const cErr = validatePasswordMatch(password, confirmPassword);

    setTokenError(tErr);
    setPasswordError(pErr);
    setConfirmError(cErr);

    if (tErr || pErr || cErr) return;

    setIsLoading(true);

    try {
      const res = await resetPassword({ token: normalizedToken, password });

      if (!res.ok) {
        setServerError(res.error.message);
        if (res.error.code === "TOKEN_INVALID") {
          setIsTokenInvalid(true);
        }
        return;
      }

      router.replace({
        pathname: "/(auth)/login",
        params: { reset: "1" },
      });
    } catch {
      setServerError("Không thể kết nối tới máy chủ. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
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
              {isTokenInvalid
                ? "Liên kết không hợp lệ"
                : "Đặt lại mật khẩu mới"}
            </Text>
            <Text className="text-sm text-ink-2 text-center mt-1.5 leading-5">
              {isTokenInvalid
                ? "Chúng tôi không thể xác thực yêu cầu đặt lại mật khẩu này."
                : "Hãy tạo mật khẩu an toàn mới cho tài khoản của bạn."}
            </Text>
          </View>

          {isTokenInvalid ? (
            <View className="items-center gap-4">
              <AuthAlert variant="danger" className="w-full">
                {serverError ||
                  "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn (hiệu lực tối đa 15 phút)."}
              </AuthAlert>

              <AuthButton
                variant="primary"
                className="w-full"
                onPress={() => router.replace("/(auth)/forgot-password")}
              >
                Yêu cầu liên kết mới
              </AuthButton>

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
          ) : (
            <View className="gap-4">
              {params.email ? (
                <AuthAlert variant="info">
                  Đang đặt lại mật khẩu cho email{" "}
                  <Text className="font-semibold text-ink">
                    {params.email}
                  </Text>
                  . Hãy dán mã token hoặc đường dẫn trong email vào ô bên dưới.
                </AuthAlert>
              ) : null}

              {serverError ? (
                <AuthAlert variant="danger">{serverError}</AuthAlert>
              ) : null}

              {!hasRouteToken ? (
                <AuthTextField
                  label="Mã / Liên kết đặt lại mật khẩu"
                  placeholder="Dán token hoặc link từ email"
                  value={tokenInput}
                  onChangeText={(text) => {
                    setTokenInput(text);
                    if (tokenError) setTokenError(null);
                  }}
                  error={tokenError}
                  required
                  autoCapitalize="none"
                  autoCorrect={false}
                  hint="Có thể dán nguyên đường dẫn .../reset-password/<token> từ email"
                  disabled={isLoading}
                />
              ) : null}

              <View className="gap-2">
                <AuthPasswordField
                  label="Mật khẩu mới"
                  placeholder="Tối thiểu 8 ký tự"
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (passwordError) setPasswordError(null);
                  }}
                  onBlur={() => setPasswordError(validatePassword(password))}
                  error={passwordError}
                  required
                  textContentType="newPassword"
                  returnKeyType="next"
                  onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                  disabled={isLoading}
                />

                <PasswordRequirements password={password} />
              </View>

              <AuthPasswordField
                ref={confirmPasswordRef}
                label="Nhập lại mật khẩu mới"
                placeholder="Xác nhận mật khẩu"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  if (confirmError) setConfirmError(null);
                }}
                onBlur={() =>
                  setConfirmError(
                    validatePasswordMatch(password, confirmPassword)
                  )
                }
                error={confirmError}
                required
                textContentType="newPassword"
                returnKeyType="done"
                onSubmitEditing={() => void handleSubmit()}
                disabled={isLoading}
              />

              <AuthButton
                variant="primary"
                loading={isLoading}
                onPress={() => void handleSubmit()}
                className="mt-1"
              >
                Lưu mật khẩu mới
              </AuthButton>

              <View className="items-center pt-1">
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
          )}
        </View>
      </ScrollView>
    </View>
  );
}
