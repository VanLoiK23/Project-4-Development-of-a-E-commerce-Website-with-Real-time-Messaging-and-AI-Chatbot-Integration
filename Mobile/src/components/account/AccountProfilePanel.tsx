import React, { useState } from "react";
import { Text, View } from "react-native";
import { updateAccountProfile } from "@/api/auth";
import { AuthAlert, AuthButton, AuthTextField } from "@/components/auth";
import { useAuth } from "@/context/AuthContext";

interface AccountProfilePanelProps {
  onSwitchToPassword: () => void;
}

export function AccountProfilePanel({
  onSwitchToPassword,
}: AccountProfilePanelProps) {
  const { auth, setAuth } = useAuth();
  const [draftFullName, setDraftFullName] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  if (!auth.isAuthenticated || !auth.user) {
    return null;
  }

  const savedFullName = auth.user.fullName ?? "";
  const fullName = draftFullName ?? savedFullName;
  const trimmedFullName = fullName.trim();
  const isUnchanged = trimmedFullName === savedFullName.trim();

  const roleLabel =
    String(auth.user.role).toLowerCase() === "admin"
      ? "Quản trị viên"
      : "Khách hàng";

  const handleSubmit = async () => {
    if (!trimmedFullName) {
      setFeedback({ type: "error", message: "Vui lòng nhập họ và tên." });
      return;
    }

    if (trimmedFullName.length > 100) {
      setFeedback({
        type: "error",
        message: "Họ và tên không được vượt quá 100 ký tự.",
      });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const result = await updateAccountProfile({ fullName: trimmedFullName });

      if (result.ok) {
        setAuth({ isAuthenticated: true, user: result.data });
        setDraftFullName(null);
        setFeedback({
          type: "success",
          message: "Thông tin cá nhân đã được cập nhật.",
        });
      } else {
        setFeedback({ type: "error", message: result.error.message });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Không thể cập nhật thông tin tài khoản. Vui lòng thử lại.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
      <View className="border-b border-line pb-4 gap-3">
        <View className="gap-1.5">
          <Text className="text-xl font-bold text-ink tracking-tight">
            Thông tin cá nhân
          </Text>
          <Text className="text-sm leading-5 text-ink-2">
            Cập nhật họ và tên của bạn. Email và tên đăng nhập không thể chỉnh
            sửa tại đây.
          </Text>
        </View>

        <View className="self-start rounded-full bg-surface-subtle px-3 py-1">
          <Text className="text-xs font-medium text-ink-2">
            Hồ sơ tài khoản
          </Text>
        </View>
      </View>

      <View className="mt-5 gap-4">
        <AuthTextField
          label="Họ và tên"
          placeholder="Nhập họ và tên"
          value={fullName}
          onChangeText={(text) => {
            setDraftFullName(text);
            if (feedback) setFeedback(null);
          }}
          maxLength={100}
          required
          disabled={isSaving}
          returnKeyType="done"
          onSubmitEditing={() => {
            if (!isSaving && !isUnchanged && trimmedFullName.length > 0) {
              void handleSubmit();
            }
          }}
        />

        <AuthTextField
          label="Email"
          value={auth.user.email || "Chưa cập nhật"}
          readOnly
        />

        <AuthTextField
          label="Tên đăng nhập"
          value={auth.user.username || "Chưa cập nhật"}
          readOnly
        />

        <AuthTextField label="Loại tài khoản" value={roleLabel} readOnly />
      </View>

      {feedback ? (
        <AuthAlert
          variant={feedback.type === "success" ? "success" : "danger"}
          className="mt-4"
        >
          {feedback.message}
        </AuthAlert>
      ) : null}

      <View className="mt-5 gap-3">
        <AuthButton
          variant="secondary"
          disabled={isSaving}
          onPress={onSwitchToPassword}
        >
          Đổi mật khẩu
        </AuthButton>

        <AuthButton
          variant="primary"
          loading={isSaving}
          disabled={isSaving || isUnchanged || !trimmedFullName}
          onPress={() => void handleSubmit()}
        >
          {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
        </AuthButton>
      </View>
    </View>
  );
}
