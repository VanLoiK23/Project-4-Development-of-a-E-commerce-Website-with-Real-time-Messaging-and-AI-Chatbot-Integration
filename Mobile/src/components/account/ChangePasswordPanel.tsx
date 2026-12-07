import React, { type ComponentRef, useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { LockKeyhole } from "lucide-react-native";
import { changeAccountPassword } from "@/api/auth";
import { AuthAlert, AuthButton, AuthPasswordField } from "@/components/auth";
import { useAuth } from "@/context/AuthContext";
import { validatePassword, validatePasswordMatch } from "@/lib/validation";

export function ChangePasswordPanel() {
  const router = useRouter();
  const { auth, setAuth } = useAuth();
  const requiresCurrentPassword = auth.user?.hasPassword !== false;

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const newPasswordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmPasswordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const handleSubmit = async () => {
    const errors: typeof fieldErrors = {};

    if (requiresCurrentPassword && !currentPassword) {
      errors.currentPassword = "Vui lòng nhập mật khẩu hiện tại.";
    }

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      errors.newPassword = passwordError;
    }

    const confirmationError = validatePasswordMatch(
      newPassword,
      confirmPassword,
    );
    if (confirmationError) {
      errors.confirmPassword = confirmationError;
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFeedback(null);
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const result = await changeAccountPassword({
        currentPassword: requiresCurrentPassword ? currentPassword : undefined,
        newPassword,
      });

      if (result.ok) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        if (auth.user) {
          setAuth({
            ...auth,
            user: { ...auth.user, hasPassword: true },
          });
        }
        setFeedback({
          type: "success",
          message: "Mật khẩu đã được cập nhật thành công.",
        });
      } else {
        setFeedback({ type: "error", message: result.error.message });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Không thể cập nhật mật khẩu. Vui lòng thử lại.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
      <View className="flex-row items-start gap-3 border-b border-line pb-4">
        <View className="w-10 h-10 rounded-lg bg-surface-subtle items-center justify-center shrink-0">
          <LockKeyhole size={19} color="#1E1E24" strokeWidth={2} />
        </View>
        <View className="flex-1">
          <Text className="text-xl font-bold text-ink tracking-tight">
            Cập nhật mật khẩu
          </Text>
          <Text className="mt-1 text-sm leading-5 text-ink-2">
            Dùng mật khẩu mạnh và không dùng lại mật khẩu ở dịch vụ khác.
          </Text>
        </View>
      </View>

      <View className="mt-5 gap-4">
        {requiresCurrentPassword ? (
          <AuthPasswordField
            label="Mật khẩu hiện tại"
            placeholder="Nhập mật khẩu hiện tại"
            value={currentPassword}
            onChangeText={(text) => {
              setCurrentPassword(text);
              setFieldErrors((previous) => ({
                ...previous,
                currentPassword: undefined,
              }));
              if (feedback) setFeedback(null);
            }}
            error={fieldErrors.currentPassword}
            required
            disabled={isSaving}
            textContentType="password"
            autoComplete="current-password"
            returnKeyType="next"
            onSubmitEditing={() => newPasswordRef.current?.focus()}
          />
        ) : (
          <AuthAlert variant="info">
            Tài khoản đăng nhập bằng Google chưa có mật khẩu. Bạn có thể tạo mật
            khẩu mới mà không cần nhập mật khẩu hiện tại.
          </AuthAlert>
        )}

        <AuthPasswordField
          ref={newPasswordRef}
          label="Mật khẩu mới"
          placeholder="Nhập mật khẩu mới"
          hint="Tối thiểu 8 ký tự, gồm ít nhất một chữ cái và một chữ số."
          value={newPassword}
          onChangeText={(text) => {
            setNewPassword(text);
            setFieldErrors((previous) => ({
              ...previous,
              newPassword: undefined,
              confirmPassword: undefined,
            }));
            if (feedback) setFeedback(null);
          }}
          error={fieldErrors.newPassword}
          required
          disabled={isSaving}
          textContentType="newPassword"
          autoComplete="new-password"
          returnKeyType="next"
          onSubmitEditing={() => confirmPasswordRef.current?.focus()}
        />

        <AuthPasswordField
          ref={confirmPasswordRef}
          label="Nhập lại mật khẩu mới"
          placeholder="Nhập lại mật khẩu mới"
          value={confirmPassword}
          onChangeText={(text) => {
            setConfirmPassword(text);
            setFieldErrors((previous) => ({
              ...previous,
              confirmPassword: undefined,
            }));
            if (feedback) setFeedback(null);
          }}
          error={fieldErrors.confirmPassword}
          required
          disabled={isSaving}
          textContentType="newPassword"
          autoComplete="new-password"
          returnKeyType="done"
          onSubmitEditing={() => void handleSubmit()}
        />
      </View>

      {feedback ? (
        <AuthAlert
          variant={feedback.type === "success" ? "success" : "danger"}
          className="mt-4"
        >
          {feedback.message}
        </AuthAlert>
      ) : null}

      <View className="mt-5 border-t border-line pt-4 gap-3">
        <AuthButton
          variant="primary"
          loading={isSaving}
          onPress={() => void handleSubmit()}
        >
          {isSaving ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
        </AuthButton>

        <Pressable
          onPress={() => router.push("/(auth)/forgot-password")}
          accessibilityRole="link"
          className="self-start min-h-[36px] justify-center py-1"
        >
          <Text className="text-sm font-medium text-ink-2 underline">
            Quên mật khẩu?
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
