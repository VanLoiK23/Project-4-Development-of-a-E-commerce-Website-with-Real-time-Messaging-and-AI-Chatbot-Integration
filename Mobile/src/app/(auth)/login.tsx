import React, { ComponentRef, useRef, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { login } from "@/api/auth";
import { useAuth } from "@/context/AuthContext";
import { savePendingRegistration } from "@/lib/auth-pending";
import { getPostLoginRoute } from "@/lib/auth-redirect";
import { validateEmail } from "@/lib/validation";
import {
  AuthAlert,
  AuthBrandHeader,
  AuthButton,
  AuthPasswordField,
  AuthTextField,
  SocialLoginButtons,
} from "@/components/auth";

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setSession } = useAuth();
  const params = useLocalSearchParams<{
    registered?: string;
    verified?: string;
    reset?: string;
    next?: string;
  }>();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<{
    type: "danger" | "warn";
    message: string;
    isLocked?: boolean;
    isNetwork?: boolean;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const isVerified = params.verified === "1";
  const isRegistered = params.registered === "1" || isVerified;
  const isReset = params.reset === "1";

  const handleBlurEmail = () => {
    setEmailError(validateEmail(email));
  };

  const handleSubmit = async () => {
    setServerError(null);

    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;

    if (!password) {
      setServerError({ type: "danger", message: "Vui lòng nhập mật khẩu." });
      passwordInputRef.current?.focus();
      return;
    }

    setIsLoading(true);

    try {
      const res = await login({ userNameOrEmail: email, password });

      if (res.ok) {
        await setSession(res.data);

        const destination = getPostLoginRoute(res.data, params.next);
        router.replace(destination as never);
        return;
      }

      if (res.error.code === "EMAIL_UNVERIFIED") {
        await savePendingRegistration(email);
        router.push({
          pathname: "/(auth)/verify-otp",
          params: { email: email.trim().toLowerCase() },
        });
        return;
      }

      if (res.error.code === "ACCOUNT_LOCKED") {
        setServerError({
          type: "warn",
          message: res.error.message,
          isLocked: true,
        });
        return;
      }

      if (res.error.code === "NETWORK_ERROR") {
        setServerError({
          type: "danger",
          message: res.error.message,
          isNetwork: true,
        });
        return;
      }

      setServerError({ type: "danger", message: res.error.message });
      setPassword("");
      setTimeout(() => {
        passwordInputRef.current?.focus();
      }, 50);
    } catch {
      setServerError({
        type: "danger",
        message: "Đã xảy ra sự cố không mong muốn. Vui lòng thử lại.",
        isNetwork: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-canvas">
      <AuthBrandHeader
        rightActionLabel="Đăng ký"
        onRightActionPress={() => router.replace("/(auth)/register")}
      />

      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingTop: 20,
          paddingBottom: Math.max(insets.bottom, 24),
        }}
      >
        <View className="w-full max-w-[480px] self-center bg-surface rounded-2xl border border-line p-5 gap-5">
          <View>
            <Text className="text-2xl font-bold text-ink tracking-tight">
              Đăng nhập
            </Text>
            <Text className="text-sm text-ink-2 mt-1">
              Chào mừng trở lại Phone Store! Đăng nhập để tiếp tục trải nghiệm.
            </Text>
          </View>

          {isRegistered ? (
            <AuthAlert variant="success">
              Tài khoản đã được đăng ký và xác thực thành công. Hãy đăng nhập để
              tiếp tục.
            </AuthAlert>
          ) : null}

          {isReset ? (
            <AuthAlert variant="success">
              Mật khẩu đã được đặt lại thành công. Hãy đăng nhập bằng mật khẩu
              mới.
            </AuthAlert>
          ) : null}

          {serverError ? (
            <AuthAlert variant={serverError.type}>
              <View className="gap-2">
                <Text className="text-sm text-ink leading-5">
                  {serverError.message}
                </Text>
                {serverError.isLocked ? (
                  <Pressable
                    onPress={() => router.push("/(auth)/forgot-password")}
                  >
                    <Text className="text-sm font-semibold text-ink underline">
                      Đặt lại mật khẩu ngay →
                    </Text>
                  </Pressable>
                ) : null}
                {serverError.isNetwork ? (
                  <Pressable onPress={() => void handleSubmit()}>
                    <Text className="text-sm font-semibold text-ink underline">
                      Thử lại ngay
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </AuthAlert>
          ) : null}

          <View className="gap-4">
            <AuthTextField
              label="Email hoặc tên đăng nhập"
              placeholder="ten@domain.com"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (emailError) setEmailError(null);
              }}
              onBlur={handleBlurEmail}
              error={emailError}
              required
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              autoComplete="email"
              returnKeyType="next"
              onSubmitEditing={() => passwordInputRef.current?.focus()}
              disabled={isLoading}
            />

            <View className="gap-1.5">
              <AuthPasswordField
                ref={passwordInputRef}
                label="Mật khẩu"
                placeholder="Nhập mật khẩu của bạn"
                value={password}
                onChangeText={setPassword}
                required
                textContentType="password"
                autoComplete="password"
                returnKeyType="done"
                onSubmitEditing={() => void handleSubmit()}
                disabled={isLoading}
              />
              <View className="items-end">
                <Pressable
                  onPress={() => router.push("/(auth)/forgot-password")}
                  accessibilityRole="link"
                  className="py-1"
                >
                  <Text className="text-xs font-medium text-ink-2 underline">
                    Quên mật khẩu?
                  </Text>
                </Pressable>
              </View>
            </View>

            <AuthButton
              variant="primary"
              loading={isLoading}
              onPress={() => void handleSubmit()}
              className="mt-1"
            >
              Đăng nhập
            </AuthButton>
          </View>

          <SocialLoginButtons
            onError={(msg) => setServerError({ type: "danger", message: msg })}
          />

          <View className="flex-row items-center justify-center pt-1">
            <Text className="text-sm text-ink-2">Chưa có tài khoản? </Text>
            <Pressable
              onPress={() => router.replace("/(auth)/register")}
              accessibilityRole="link"
            >
              <Text className="text-sm font-semibold text-ink underline">
                Đăng ký ngay
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
