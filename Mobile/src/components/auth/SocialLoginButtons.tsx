import React, { useState } from "react";
import { Alert, Text, View } from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useRouter } from "expo-router";
import Svg, { Path } from "react-native-svg";
import { getSocialLoginUrl, loginWithSocial } from "@/api/auth";
import { AuthButton } from "./AuthButton";

export interface SocialLoginButtonsProps {
  termsNotice?: boolean;
  onError?: (message: string) => void;
}

function GoogleIcon({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.35 24 12 24z"
      />
      <Path
        fill="#FBBC05"
        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
      />
    </Svg>
  );
}

export function SocialLoginButtons({
  termsNotice = false,
  onError,
}: SocialLoginButtonsProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      const authUrl = getSocialLoginUrl("google");
      const redirectUrl = Linking.createURL("auth/callback");
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);

      if (result.type === "success" && result.url) {
        const parsed = Linking.parse(result.url);
        const code =
          typeof parsed.queryParams?.code === "string"
            ? parsed.queryParams.code
            : undefined;
        const error =
          typeof parsed.queryParams?.error === "string"
            ? parsed.queryParams.error
            : undefined;

        router.push({
          pathname: "/(auth)/auth/callback",
          params: {
            ...(code ? { code } : {}),
            ...(error ? { error } : {}),
          },
        });
      }
    } catch {
      try {
        await loginWithSocial("google");
      } catch {
        const msg =
          "Không thể mở trang đăng nhập Google. Vui lòng thử lại sau.";
        if (onError) {
          onError(msg);
        } else {
          Alert.alert("Đăng nhập Google", msg);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const showPolicyInfo = (title: string, message: string) => {
    Alert.alert(title, message);
  };

  return (
    <View className="w-full gap-3">
      <View className="flex-row items-center my-2">
        <View className="flex-1 h-[1px] bg-line" />
        <Text className="px-3 text-xs text-ink-3 uppercase tracking-wider font-medium">
          Hoặc tiếp tục với
        </Text>
        <View className="flex-1 h-[1px] bg-line" />
      </View>

      <AuthButton
        variant="secondary"
        loading={isLoading}
        onPress={handleGoogleLogin}
        accessibilityLabel="Đăng nhập với Google"
      >
        <View className="flex-row items-center justify-center gap-2.5">
          <GoogleIcon size={18} />
          <Text className="text-base font-medium text-ink">
            Đăng nhập với Google
          </Text>
        </View>
      </AuthButton>

      {termsNotice ? (
        <Text className="text-[11px] text-ink-3 text-center leading-4 mt-1">
          Bằng việc đăng nhập với Google, bạn đồng ý với{" "}
          <Text
            onPress={() =>
              showPolicyInfo(
                "Điều khoản sử dụng",
                "Khi sử dụng HVL Shop, bạn cam kết cung cấp thông tin chính xác và tuân thủ các quy định mua bán của hệ thống."
              )
            }
            className="text-ink underline font-medium"
          >
            Điều khoản sử dụng
          </Text>{" "}
          và{" "}
          <Text
            onPress={() =>
              showPolicyInfo(
                "Chính sách bảo mật",
                "HVL Shop bảo mật thông tin cá nhân của bạn và chỉ sử dụng cho mục đích xác thực tài khoản và xử lý đơn hàng."
              )
            }
            className="text-ink underline font-medium"
          >
            Chính sách bảo mật
          </Text>{" "}
          của chúng tôi.
        </Text>
      ) : null}
    </View>
  );
}
