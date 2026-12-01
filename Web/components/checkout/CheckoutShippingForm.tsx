"use client";

import React from "react";
import { AlertCircle, MapPin, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";
import { VIETNAM_CITIES } from "@/lib/checkout-storage";
import type { CheckoutFormErrors, CheckoutFormValues } from "@/types/checkout";

export interface CheckoutShippingFormProps {
  values: CheckoutFormValues;
  errors: CheckoutFormErrors;
  isPrefilled: boolean;
  disabled?: boolean;
  onChange: (field: keyof CheckoutFormValues, value: string) => void;
}

interface FieldLabelProps {
  htmlFor: string;
  label: string;
  required?: boolean;
}

function FieldLabel({ htmlFor, label, required }: FieldLabelProps) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium text-ink block mb-1.5">
      {label}
      {required && (
        <span className="text-checkout-error ml-1" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-xs text-checkout-error"
    >
      <Icon icon={AlertCircle} size={13} className="shrink-0" />
      <span>{message}</span>
    </p>
  );
}

/**
 * Left-column checkout form ("CHI TIẾT THANH TOÁN") prefilled from
 * GET /api/payments/checkout/info with inline validation.
 */
export function CheckoutShippingForm({
  values,
  errors,
  isPrefilled,
  disabled = false,
  onChange,
}: CheckoutShippingFormProps) {
  const cityOptions = React.useMemo(() => {
    const trimmed = values.city.trim();
    if (trimmed && !VIETNAM_CITIES.includes(trimmed)) {
      return [trimmed, ...VIETNAM_CITIES];
    }
    return VIETNAM_CITIES;
  }, [values.city]);

  const inputBaseClass = (hasError?: boolean) =>
    cn(
      "w-full min-h-[44px] rounded-md border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-3 transition-colors",
      "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tech",
      hasError
        ? "border-checkout-error focus-visible:outline-checkout-error"
        : "border-line hover:border-ink-3",
      disabled && "opacity-60 cursor-not-allowed bg-surface-subtle"
    );

  return (
    <section
      aria-labelledby="checkout-shipping-heading"
      className="rounded-xl border border-line bg-surface p-5 sm:p-7 shadow-sm"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-tech-soft text-tech">
            <Icon icon={MapPin} size={17} />
          </span>
          <h2
            id="checkout-shipping-heading"
            className="text-base sm:text-lg font-bold tracking-wide text-ink uppercase"
          >
            Chi tiết thanh toán
          </h2>
        </div>

        {isPrefilled && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-checkout-success-soft px-2.5 py-1 text-xs font-medium text-checkout-success">
            <Icon icon={UserCheck} size={13} />
            <span>Đã điền sẵn từ lần đặt gần nhất</span>
          </span>
        )}
      </div>

      <div className="space-y-4">
        {/* Thành phố (*) */}
        <div>
          <FieldLabel htmlFor="checkout-city" label="Thành phố" required />
          <select
            id="checkout-city"
            name="city"
            value={values.city}
            disabled={disabled}
            required
            aria-invalid={Boolean(errors.city)}
            aria-describedby={errors.city ? "checkout-city-error" : undefined}
            onChange={(e) => onChange("city", e.target.value)}
            className={inputBaseClass(Boolean(errors.city))}
          >
            <option value="">-- Chọn Tỉnh / Thành phố --</option>
            {cityOptions.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          <FieldError id="checkout-city-error" message={errors.city} />
        </div>

        {/* Tên người nhận (*) & Họ (*) (2 cột) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="checkout-firstName" label="Tên người nhận" required />
            <input
              id="checkout-firstName"
              name="firstName"
              type="text"
              autoComplete="given-name"
              placeholder="Ví dụ: An"
              value={values.firstName}
              disabled={disabled}
              required
              aria-invalid={Boolean(errors.firstName)}
              aria-describedby={
                errors.firstName ? "checkout-firstName-error" : undefined
              }
              onChange={(e) => onChange("firstName", e.target.value)}
              className={inputBaseClass(Boolean(errors.firstName))}
            />
            <FieldError id="checkout-firstName-error" message={errors.firstName} />
          </div>

          <div>
            <FieldLabel htmlFor="checkout-lastName" label="Họ" required />
            <input
              id="checkout-lastName"
              name="lastName"
              type="text"
              autoComplete="family-name"
              placeholder="Ví dụ: Nguyễn Văn"
              value={values.lastName}
              disabled={disabled}
              required
              aria-invalid={Boolean(errors.lastName)}
              aria-describedby={
                errors.lastName ? "checkout-lastName-error" : undefined
              }
              onChange={(e) => onChange("lastName", e.target.value)}
              className={inputBaseClass(Boolean(errors.lastName))}
            />
            <FieldError id="checkout-lastName-error" message={errors.lastName} />
          </div>
        </div>

        {/* Quận, huyện (*) */}
        <div>
          <FieldLabel htmlFor="checkout-district" label="Quận, huyện" required />
          <input
            id="checkout-district"
            name="district"
            type="text"
            autoComplete="address-level2"
            placeholder="Ví dụ: Quận Hải Châu"
            value={values.district}
            disabled={disabled}
            required
            aria-invalid={Boolean(errors.district)}
            aria-describedby={
              errors.district ? "checkout-district-error" : undefined
            }
            onChange={(e) => onChange("district", e.target.value)}
            className={inputBaseClass(Boolean(errors.district))}
          />
          <FieldError id="checkout-district-error" message={errors.district} />
        </div>

        {/* Địa chỉ (*) */}
        <div>
          <FieldLabel htmlFor="checkout-streetName" label="Địa chỉ" required />
          <input
            id="checkout-streetName"
            name="streetName"
            type="text"
            autoComplete="street-address"
            placeholder="Số nhà, tên đường, phường/xã..."
            value={values.streetName}
            disabled={disabled}
            required
            aria-invalid={Boolean(errors.streetName)}
            aria-describedby={
              errors.streetName ? "checkout-streetName-error" : undefined
            }
            onChange={(e) => onChange("streetName", e.target.value)}
            className={inputBaseClass(Boolean(errors.streetName))}
          />
          <FieldError id="checkout-streetName-error" message={errors.streetName} />
        </div>

        {/* Email (*) & Số điện thoại nhận hàng (*) (2 cột) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="checkout-email" label="Email" required />
            <input
              id="checkout-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={values.email}
              disabled={disabled}
              required
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "checkout-email-error" : undefined}
              onChange={(e) => onChange("email", e.target.value)}
              className={inputBaseClass(Boolean(errors.email))}
            />
            <FieldError id="checkout-email-error" message={errors.email} />
          </div>

          <div>
            <FieldLabel
              htmlFor="checkout-phone"
              label="Số điện thoại nhận hàng"
              required
            />
            <input
              id="checkout-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="0912345678"
              value={values.phone}
              disabled={disabled}
              required
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "checkout-phone-error" : undefined}
              onChange={(e) => onChange("phone", e.target.value)}
              className={inputBaseClass(Boolean(errors.phone))}
            />
            <FieldError id="checkout-phone-error" message={errors.phone} />
          </div>
        </div>

        {/* Ghi chú đơn hàng */}
        <div>
          <FieldLabel htmlFor="checkout-note" label="Ghi chú đơn hàng" />
          <textarea
            id="checkout-note"
            name="note"
            rows={3}
            placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao..."
            value={values.note}
            disabled={disabled}
            onChange={(e) => onChange("note", e.target.value)}
            className={cn(
              inputBaseClass(false),
              "min-h-[88px] resize-y py-2.5"
            )}
          />
        </div>
      </div>
    </section>
  );
}
