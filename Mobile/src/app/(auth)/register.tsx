import React, { ComponentRef, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlertCircle, Check } from "lucide-react-native";
import { sendOtpCheckEmail } from "@/api/auth";
import { savePendingRegistration } from "@/lib/auth-pending";
import {
  validateEmail,
  validateFirstName,
  validateGender,
  validateLastName,
  validateNgaySinh,
  validatePassword,
  validatePasswordMatch,
  validatePhoneVN,
  validateTerms,
} from "@/lib/validation";
import type { Gender } from "@/types/auth";
import {
  AuthAlert,
  AuthBrandHeader,
  AuthButton,
  AuthPasswordField,
  AuthStepper,
  AuthTextField,
  DatePickerField,
  PasswordRequirements,
  SocialLoginButtons,
} from "@/components/auth";

const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: "Nam", label: "Nam" },
  { value: "Nữ", label: "Nữ" },
  { value: "Khác", label: "Khác" },
];

type RegisterErrors = {
  lastName?: string | null;
  firstName?: string | null;
  email?: string | null;
  phone?: string | null;
  ngaySinh?: string | null;
  gender?: string | null;
  password?: string | null;
  confirmPassword?: string | null;
  acceptedTerms?: string | null;
  server?: string | null;
};

export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const firstNameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const phoneRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmPasswordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [formData, setFormData] = useState({
    lastName: "",
    firstName: "",
    email: "",
    phone: "",
    ngaySinh: "",
    gender: "" as Gender | "",
    password: "",
    confirmPassword: "",
    acceptedTerms: false,
  });

  const [errors, setErrors] = useState<RegisterErrors>({});
  const [statusFeedback, setStatusFeedback] = useState<{
    type: "info" | "success";
    message: string;
  } | null>(null);
  const [hasSubmittedOnce, setHasSubmittedOnce] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isTakenEmail, setIsTakenEmail] = useState(false);

  const validateAll = (): RegisterErrors => ({
    lastName: validateLastName(formData.lastName),
    firstName: validateFirstName(formData.firstName),
    email: validateEmail(formData.email),
    phone: formData.phone ? validatePhoneVN(formData.phone) : null,
    ngaySinh: validateNgaySinh(formData.ngaySinh),
    gender: validateGender(formData.gender),
    password: validatePassword(formData.password),
    confirmPassword: validatePasswordMatch(
      formData.password,
      formData.confirmPassword
    ),
    acceptedTerms: validateTerms(formData.acceptedTerms),
  });

  const handleBlur = (field: keyof typeof formData) => {
    if (field === "lastName") {
      setErrors((p) => ({
        ...p,
        lastName: validateLastName(formData.lastName),
      }));
    } else if (field === "firstName") {
      setErrors((p) => ({
        ...p,
        firstName: validateFirstName(formData.firstName),
      }));
    } else if (field === "email") {
      setErrors((p) => ({ ...p, email: validateEmail(formData.email) }));
    } else if (field === "phone") {
      setErrors((p) => ({
        ...p,
        phone: formData.phone ? validatePhoneVN(formData.phone) : null,
      }));
    } else if (field === "password") {
      setErrors((p) => ({
        ...p,
        password: validatePassword(formData.password),
      }));
    } else if (field === "confirmPassword") {
      setErrors((p) => ({
        ...p,
        confirmPassword: validatePasswordMatch(
          formData.password,
          formData.confirmPassword
        ),
      }));
    }
  };

  const handleChange = <K extends keyof typeof formData>(
    field: K,
    value: (typeof formData)[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setIsTakenEmail(false);
    if (!hasSubmittedOnce) return;

    if (field === "lastName") {
      setErrors((p) => ({
        ...p,
        lastName: validateLastName(value as string),
      }));
    } else if (field === "firstName") {
      setErrors((p) => ({
        ...p,
        firstName: validateFirstName(value as string),
      }));
    } else if (field === "email") {
      setErrors((p) => ({ ...p, email: validateEmail(value as string) }));
    } else if (field === "phone") {
      setErrors((p) => ({
        ...p,
        phone: (value as string) ? validatePhoneVN(value as string) : null,
      }));
    } else if (field === "ngaySinh") {
      setErrors((p) => ({
        ...p,
        ngaySinh: validateNgaySinh(value as string),
      }));
    } else if (field === "gender") {
      setErrors((p) => ({ ...p, gender: validateGender(value as string) }));
    } else if (field === "password") {
      setErrors((p) => ({
        ...p,
        password: validatePassword(value as string),
        confirmPassword: validatePasswordMatch(
          value as string,
          formData.confirmPassword
        ),
      }));
    } else if (field === "confirmPassword") {
      setErrors((p) => ({
        ...p,
        confirmPassword: validatePasswordMatch(
          formData.password,
          value as string
        ),
      }));
    } else if (field === "acceptedTerms") {
      setErrors((p) => ({
        ...p,
        acceptedTerms: validateTerms(value as boolean),
      }));
    }
  };

  const handleSubmit = async () => {
    setHasSubmittedOnce(true);
    setErrors({});
    setIsTakenEmail(false);
    setStatusFeedback(null);

    const validationErrors = validateAll();
    const hasError = Object.values(validationErrors).some(Boolean);

    if (hasError) {
      setErrors(validationErrors);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    setIsLoading(true);
    setStatusFeedback({
      type: "info",
      message: "Đang tiến hành xác nhận email... Vui lòng đợi trong giây lát.",
    });

    try {
      const res = await sendOtpCheckEmail({
        email: formData.email.trim(),
      });

      if (!res.ok) {
        setStatusFeedback(null);
        setIsLoading(false);
        if (res.error.code === "EMAIL_TAKEN") {
          setIsTakenEmail(true);
          setErrors({ email: res.error.message });
          scrollViewRef.current?.scrollTo({ y: 0, animated: true });
          return;
        }
        setErrors({
          server:
            res.error.message ||
            "Không thể gửi mã xác nhận đến email này. Vui lòng kiểm tra lại.",
        });
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
        return;
      }

      if (!res.data.isSuccess) {
        setStatusFeedback(null);
        setIsLoading(false);
        setErrors({
          server:
            "Không thể gửi mã xác nhận đến email này. Vui lòng thử lại sau.",
        });
        return;
      }

      await savePendingRegistration(formData.email, {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        ngaySinh: formData.ngaySinh,
        gender: formData.gender,
        password: formData.password,
      });

      setStatusFeedback({
        type: "success",
        message:
          "Mã xác thực đã được gửi tới email của bạn thành công! Đang chuyển đến trang xác thực...",
      });

      setTimeout(() => {
        setIsLoading(false);
        router.push({
          pathname: "/(auth)/verify-otp",
          params: { email: formData.email.trim().toLowerCase() },
        });
      }, 600);
    } catch {
      setStatusFeedback(null);
      setErrors({
        server:
          "Không thể kết nối đến máy chủ. Vui lòng kiểm tra đường truyền và thử lại.",
      });
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-canvas">
      <AuthBrandHeader
        rightActionLabel="Đăng nhập"
        onRightActionPress={() => router.replace("/(auth)/login")}
      />

      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingTop: 20,
          paddingBottom: Math.max(insets.bottom, 28),
        }}
      >
        <View className="w-full max-w-[520px] self-center bg-surface rounded-2xl border border-line p-5 gap-4">
          <View>
            <Text className="text-2xl font-bold text-ink tracking-tight">
              Tạo tài khoản
            </Text>
            <Text className="text-sm text-ink-2 mt-1">
              Chỉ 2 bước để đồng bộ sở thích cá nhân trên Phone Store.
            </Text>
          </View>

          <AuthStepper currentStep={1} className="mb-0" />

          {statusFeedback ? (
            <AuthAlert variant={statusFeedback.type}>
              {statusFeedback.message}
            </AuthAlert>
          ) : null}

          {errors.server ? (
            <AuthAlert variant="danger">{errors.server}</AuthAlert>
          ) : null}

          {isTakenEmail ? (
            <AuthAlert variant="warn">
              <View className="gap-1.5">
                <Text className="text-sm text-ink leading-5">
                  Email này đã được sử dụng. Bạn có muốn đăng nhập ngay không?
                </Text>
                <Pressable onPress={() => router.replace("/(auth)/login")}>
                  <Text className="text-sm font-semibold text-ink underline">
                    Đăng nhập ngay →
                  </Text>
                </Pressable>
              </View>
            </AuthAlert>
          ) : null}

          <View className="gap-3.5">
            {/* Họ + Tên */}
            <View className="flex-row gap-3">
              <View className="flex-1">
                <AuthTextField
                  label="Họ"
                  placeholder="Nguyễn"
                  value={formData.lastName}
                  onChangeText={(text) => handleChange("lastName", text)}
                  onBlur={() => handleBlur("lastName")}
                  error={errors.lastName}
                  required
                  autoComplete="family-name"
                  returnKeyType="next"
                  onSubmitEditing={() => firstNameRef.current?.focus()}
                  disabled={isLoading}
                />
              </View>
              <View className="flex-1">
                <AuthTextField
                  ref={firstNameRef}
                  label="Tên"
                  placeholder="Văn A"
                  value={formData.firstName}
                  onChangeText={(text) => handleChange("firstName", text)}
                  onBlur={() => handleBlur("firstName")}
                  error={errors.firstName}
                  required
                  autoComplete="given-name"
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                  disabled={isLoading}
                />
              </View>
            </View>

            {/* Email */}
            <AuthTextField
              ref={emailRef}
              label="Địa chỉ email"
              placeholder="ten@domain.com"
              value={formData.email}
              onChangeText={(text) => handleChange("email", text)}
              onBlur={() => handleBlur("email")}
              error={errors.email}
              required
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              returnKeyType="next"
              onSubmitEditing={() => phoneRef.current?.focus()}
              disabled={isLoading}
            />

            {/* Số điện thoại */}
            <AuthTextField
              ref={phoneRef}
              label="Số điện thoại"
              placeholder="0912 345 678"
              value={formData.phone}
              onChangeText={(text) => handleChange("phone", text)}
              onBlur={() => handleBlur("phone")}
              error={errors.phone}
              required
              keyboardType="phone-pad"
              autoComplete="tel"
              hint="Dạng 0xxxxxxxxx hoặc +84xxxxxxxxx"
              returnKeyType="next"
              disabled={isLoading}
            />

            {/* Ngày sinh */}
            <DatePickerField
              label="Ngày sinh"
              value={formData.ngaySinh}
              onChange={(isoDate) => handleChange("ngaySinh", isoDate)}
              error={errors.ngaySinh}
              required
              disabled={isLoading}
            />

            {/* Giới tính */}
            <View className="gap-1.5">
              <Text className="text-sm font-medium text-ink">
                Giới tính <Text className="text-danger">*</Text>
              </Text>
              <View className="flex-row gap-2.5">
                {GENDER_OPTIONS.map((opt) => {
                  const selected = formData.gender === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => handleChange("gender", opt.value)}
                      disabled={isLoading}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      className={`flex-1 min-h-[44px] rounded-md border items-center justify-center ${
                        selected
                          ? "bg-brand border-brand"
                          : errors.gender
                            ? "bg-surface border-danger"
                            : "bg-surface border-line active:bg-surface-subtle"
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          selected ? "text-ink-inverse" : "text-ink"
                        }`}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {errors.gender ? (
                <View className="flex-row items-start gap-1.5 mt-0.5">
                  <View className="mt-0.5">
                    <AlertCircle size={14} color="#B91C1C" strokeWidth={2} />
                  </View>
                  <Text className="flex-1 text-xs text-danger leading-4">
                    {errors.gender}
                  </Text>
                </View>
              ) : null}
            </View>

            <View className="gap-2">
              <AuthPasswordField
                ref={passwordRef}
                label="Mật khẩu"
                placeholder="Tối thiểu 8 ký tự"
                value={formData.password}
                onChangeText={(text) => handleChange("password", text)}
                onBlur={() => handleBlur("password")}
                error={errors.password}
                required
                textContentType="newPassword"
                returnKeyType="next"
                onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                disabled={isLoading}
              />
              {formData.password ? (
                <PasswordRequirements password={formData.password} />
              ) : null}
            </View>

            {/* Nhập lại mật khẩu */}
            <AuthPasswordField
              ref={confirmPasswordRef}
              label="Nhập lại mật khẩu"
              placeholder="Xác nhận lại mật khẩu"
              value={formData.confirmPassword}
              onChangeText={(text) => handleChange("confirmPassword", text)}
              onBlur={() => handleBlur("confirmPassword")}
              error={errors.confirmPassword}
              required
              textContentType="newPassword"
              returnKeyType="done"
              disabled={isLoading}
            />

            {/* Điều khoản */}
            <View className="pt-1 gap-1.5">
              <Pressable
                onPress={() =>
                  handleChange("acceptedTerms", !formData.acceptedTerms)
                }
                disabled={isLoading}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: formData.acceptedTerms }}
                className="flex-row items-start gap-3 py-1"
              >
                <View
                  className={`w-5 h-5 mt-0.5 rounded border items-center justify-center ${
                    formData.acceptedTerms
                      ? "bg-brand border-brand"
                      : errors.acceptedTerms
                        ? "bg-surface border-danger"
                        : "bg-surface border-line"
                  }`}
                >
                  {formData.acceptedTerms ? (
                    <Check size={14} color="#FFFFFF" strokeWidth={3} />
                  ) : null}
                </View>
                <Text className="flex-1 text-sm text-ink leading-5">
                  Tôi đồng ý với{" "}
                  <Text
                    onPress={() =>
                      Alert.alert(
                        "Điều khoản sử dụng",
                        "Khi sử dụng Phone Store, bạn cam kết cung cấp thông tin chính xác và tuân thủ các quy định mua bán của hệ thống."
                      )
                    }
                    className="font-semibold underline"
                  >
                    Điều khoản sử dụng
                  </Text>{" "}
                  và{" "}
                  <Text
                    onPress={() =>
                      Alert.alert(
                        "Chính sách bảo mật",
                        "Phone Store bảo mật thông tin cá nhân của bạn và chỉ sử dụng cho mục đích xác thực tài khoản và xử lý đơn hàng."
                      )
                    }
                    className="font-semibold underline"
                  >
                    Chính sách bảo mật
                  </Text>
                </Text>
              </Pressable>

              {errors.acceptedTerms ? (
                <View className="flex-row items-start gap-1.5 pl-8">
                  <View className="mt-0.5">
                    <AlertCircle size={14} color="#B91C1C" strokeWidth={2} />
                  </View>
                  <Text className="flex-1 text-xs text-danger leading-4">
                    {errors.acceptedTerms}
                  </Text>
                </View>
              ) : null}
            </View>

            <AuthButton
              variant="primary"
              loading={isLoading}
              onPress={() => void handleSubmit()}
              className="mt-1"
            >
              {isLoading
                ? "Đang gửi mã xác nhận..."
                : "Tiếp tục · Xác thực email"}
            </AuthButton>
          </View>

          <SocialLoginButtons
            termsNotice
            onError={(msg) => setErrors((p) => ({ ...p, server: msg }))}
          />

          <View className="flex-row items-center justify-center pt-1">
            <Text className="text-sm text-ink-2">Đã có tài khoản? </Text>
            <Pressable
              onPress={() => router.replace("/(auth)/login")}
              accessibilityRole="link"
            >
              <Text className="text-sm font-semibold text-ink underline">
                Đăng nhập
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
