"use client";

import React, { useEffect, useState } from "react";
import { UserPlus, UserRoundCog, X } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";
import {
  createAdminAccountApi,
  updateAdminAccountApi,
} from "@/api/admin-accounts";
import { validateEmail, validatePassword } from "@/lib/validation";
import type { UserRequestPayload, UserResponse } from "@/types/admin-account";

export interface AdminAccountFormModalProps {
  isOpen: boolean;
  mode: "create" | "edit";
  account: UserResponse | null;
  onClose: () => void;
  onSuccess: (saved: UserResponse, mode: "create" | "edit") => void;
}

interface FormValues {
  name: string;
  username: string;
  email: string;
  phone: string;
  ngaySinh: string;
  gender: string;
  password: string;
}

type FormFieldKey = keyof FormValues;

/**
 * Converts backend "dd/MM/yyyy" or ISO date string into HTML date input format "yyyy-MM-dd".
 */
function toDateInputValue(rawDate?: string | null): string {
  if (!rawDate) return "";
  const trimmed = rawDate.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const ddmmyyyy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (ddmmyyyy) {
    const [, day, month, year] = ddmmyyyy;
    return `${year}-${month}-${day}`;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }

  return "";
}

function getInitialValues(
  mode: "create" | "edit",
  account: UserResponse | null
): FormValues {
  if (mode === "edit" && account) {
    return {
      name: account.name ?? "",
      username: account.username ?? "",
      email: account.email ?? "",
      phone: account.phone ?? "",
      ngaySinh: toDateInputValue(account.ngaySinh),
      gender: account.gender ?? "",
      password: "",
    };
  }

  return {
    name: "",
    username: "",
    email: "",
    phone: "",
    ngaySinh: "",
    gender: "",
    password: "",
  };
}

export function AdminAccountFormModal({
  isOpen,
  mode,
  account,
  onClose,
  onSuccess,
}: AdminAccountFormModalProps) {
  if (!isOpen) return null;

  return (
    <AdminAccountFormModalContent
      key={`${mode}-${account?.id ?? "new"}`}
      mode={mode}
      account={account}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

interface AdminAccountFormModalContentProps {
  mode: "create" | "edit";
  account: UserResponse | null;
  onClose: () => void;
  onSuccess: (saved: UserResponse, mode: "create" | "edit") => void;
}

function AdminAccountFormModalContent({
  mode,
  account,
  onClose,
  onSuccess,
}: AdminAccountFormModalContentProps) {
  const [values, setValues] = useState<FormValues>(() =>
    getInitialValues(mode, account)
  );
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<FormFieldKey, string>>
  >({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSubmitting, onClose]);

  const updateField = (field: FormFieldKey, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (serverError) {
      setServerError(null);
    }
  };

  const validateClient = (): boolean => {
    const errors: Partial<Record<FormFieldKey, string>> = {};

    const trimmedName = values.name.trim();
    if (!trimmedName) {
      errors.name = "Họ tên không được để trống";
    } else if (trimmedName.length > 100) {
      errors.name = "Họ tên tối đa 100 ký tự";
    }

    const trimmedUsername = values.username.trim();
    if (!trimmedUsername) {
      errors.username = "Username không được để trống";
    } else if (trimmedUsername.length > 255) {
      errors.username = "Username tối đa 255 ký tự";
    }

    const emailErr = validateEmail(values.email);
    if (emailErr) {
      errors.email = emailErr;
    }

    const trimmedPhone = values.phone.trim();
    if (trimmedPhone && !/^[0-9]{10}$/.test(trimmedPhone)) {
      errors.phone = "Số điện thoại phải đúng 10 chữ số (ví dụ: 0912345678)";
    }

    const passwordErr = validatePassword(values.password);
    if (passwordErr) {
      errors.password = passwordErr;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    setServerError(null);
    if (!validateClient()) return;

    const payload: UserRequestPayload = {
      ...(mode === "edit" && account ? { id: account.id } : {}),
      name: values.name.trim(),
      username: values.username.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() ? values.phone.trim() : null,
      ngaySinh: values.ngaySinh ? values.ngaySinh : null,
      gender: values.gender ? values.gender : null,
      password: values.password,
    };

    setIsSubmitting(true);
    const res =
      mode === "edit" && account
        ? await updateAdminAccountApi(account.id, payload)
        : await createAdminAccountApi(payload);
    setIsSubmitting(false);

    if (!res.ok) {
      setServerError(res.error);
      if (res.fieldErrors) {
        const mappedErrors: Partial<Record<FormFieldKey, string>> = {};
        const validFields: FormFieldKey[] = [
          "name",
          "username",
          "email",
          "phone",
          "ngaySinh",
          "gender",
          "password",
        ];
        for (const [key, msg] of Object.entries(res.fieldErrors)) {
          if (validFields.includes(key as FormFieldKey)) {
            mappedErrors[key as FormFieldKey] = msg;
          }
        }
        if (Object.keys(mappedErrors).length > 0) {
          setFieldErrors((prev) => ({ ...prev, ...mappedErrors }));
        }
      }
      return;
    }

    onSuccess(res.data, mode);
  };

  const isEdit = mode === "edit";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-account-form-title"
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-xs"
    >
      <div
        className="absolute inset-0"
        onClick={() => !isSubmitting && onClose()}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-ink">
              <Icon icon={isEdit ? UserRoundCog : UserPlus} size={20} />
            </div>
            <div>
              <h2
                id="admin-account-form-title"
                className="text-base font-bold text-ink sm:text-lg"
              >
                {isEdit
                  ? `Chỉnh sửa tài khoản #${account?.id}`
                  : "Thêm tài khoản khách hàng mới"}
              </h2>
              <p className="text-xs text-ink-2">
                {isEdit
                  ? "Cập nhật thông tin tài khoản và hồ sơ khách hàng."
                  : "Tạo mới tài khoản khách hàng trong hệ thống."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng biểu mẫu tài khoản"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink disabled:opacity-50 cursor-pointer"
          >
            <Icon icon={X} size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6"
        >
          {serverError && (
            <Alert variant="danger" title="Không thể lưu thông tin tài khoản">
              {serverError}
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="account-form-name"
              name="name"
              label="Họ và tên"
              required
              value={values.name}
              onChange={(e) => updateField("name", e.target.value)}
              error={fieldErrors.name}
              disabled={isSubmitting}
              placeholder="Ví dụ: Nguyễn Văn An"
              maxLength={100}
            />

            <TextField
              id="account-form-username"
              name="username"
              label="Tên đăng nhập (Username)"
              required
              value={values.username}
              onChange={(e) => updateField("username", e.target.value)}
              error={fieldErrors.username}
              disabled={isSubmitting}
              placeholder="Ví dụ: nguyenvanan"
              maxLength={255}
            />

            <TextField
              id="account-form-email"
              name="email"
              type="email"
              label="Email"
              required
              value={values.email}
              onChange={(e) => updateField("email", e.target.value)}
              error={fieldErrors.email}
              disabled={isSubmitting}
              placeholder="email@domain.com"
            />

            <TextField
              id="account-form-phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              label="Số điện thoại"
              value={values.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              error={fieldErrors.phone}
              disabled={isSubmitting}
              placeholder="Đủ 10 chữ số (VD: 0912345678)"
              maxLength={10}
            />

            <TextField
              id="account-form-ngaysinh"
              name="ngaySinh"
              type="date"
              label="Ngày sinh"
              value={values.ngaySinh}
              onChange={(e) => updateField("ngaySinh", e.target.value)}
              error={fieldErrors.ngaySinh}
              disabled={isSubmitting}
            />

            <div className="flex flex-col gap-1.5 text-left">
              <label
                htmlFor="account-form-gender"
                className="text-sm font-medium text-ink"
              >
                Giới tính
              </label>
              <select
                id="account-form-gender"
                name="gender"
                value={values.gender}
                onChange={(e) => updateField("gender", e.target.value)}
                disabled={isSubmitting}
                className="min-h-[44px] w-full rounded-md border border-line bg-surface px-3.5 py-2 text-base text-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-50"
              >
                <option value="">-- Chưa chọn --</option>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
              {fieldErrors.gender && (
                <p className="mt-0.5 text-xs text-danger" role="alert">
                  {fieldErrors.gender}
                </p>
              )}
            </div>
          </div>

          <PasswordField
            id="account-form-password"
            name="password"
            label={isEdit ? "Mật khẩu mới" : "Mật khẩu"}
            required
            value={values.password}
            onChange={(e) => updateField("password", e.target.value)}
            error={fieldErrors.password}
            disabled={isSubmitting}
            placeholder="Nhập tối thiểu 8 ký tự gồm chữ cái và chữ số"
            hint={
              isEdit
                ? "Theo quy tắc xác thực của backend hiện tại, cần nhập mật khẩu mới (≥ 8 ký tự, gồm chữ và số) khi cập nhật tài khoản."
                : "Mật khẩu phải có ít nhất 8 ký tự, chứa ít nhất một chữ cái và một chữ số."
            }
          />

          {/* Footer Buttons */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto sm:min-w-[110px]"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={isSubmitting}
              className="w-full sm:w-auto sm:min-w-[150px]"
            >
              {isEdit ? "Lưu thay đổi" : "Tạo tài khoản"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
