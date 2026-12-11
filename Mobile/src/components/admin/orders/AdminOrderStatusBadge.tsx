import React from "react";
import { Text, View } from "react-native";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Package,
  PackageCheck,
  Truck,
  XCircle,
} from "lucide-react-native";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import {
  getAdminOrderStatusVisual,
  type PaymentStatusType,
} from "@/types/admin-order";
import {
  getPaymentMethodLabel,
  getPaymentStatusMeta,
} from "@/types/customer-order";

function renderStatusIcon(
  status: number | null | undefined,
  color: string
) {
  switch (status) {
    case 0:
      return <Clock size={12} color={color} strokeWidth={2.2} />;
    case 1:
      return <Package size={12} color={color} strokeWidth={2.2} />;
    case 2:
      return <PackageCheck size={12} color={color} strokeWidth={2.2} />;
    case 3:
      return <Truck size={12} color={color} strokeWidth={2.2} />;
    case 4:
      return <CheckCircle2 size={12} color={color} strokeWidth={2.2} />;
    case -2:
      return <AlertTriangle size={12} color={color} strokeWidth={2.2} />;
    case -1:
      return <Ban size={12} color={color} strokeWidth={2.2} />;
    case -3:
      return <XCircle size={12} color={color} strokeWidth={2.2} />;
    default:
      return <Clock size={12} color={color} strokeWidth={2.2} />;
  }
}

export interface AdminOrderStatusBadgeProps {
  status?: number | null;
  customLabel?: string | null;
  size?: "sm" | "md";
  className?: string;
}

export function AdminOrderStatusBadge({
  status,
  customLabel,
  size = "sm",
  className,
}: AdminOrderStatusBadgeProps) {
  const visual = getAdminOrderStatusVisual(status, customLabel);

  return (
    <View
      className={cn(
        "flex-row items-center gap-1.5 rounded-full self-start",
        size === "sm"
          ? "px-2.5 py-1 min-h-[24px]"
          : "px-3 py-1.5 min-h-[28px]",
        visual.badgeContainerClass,
        className
      )}
    >
      {renderStatusIcon(status, visual.iconColor)}
      <Text
        numberOfLines={1}
        className={cn(
          "text-[11px] font-semibold leading-none",
          visual.badgeTextClass
        )}
      >
        {visual.label}
      </Text>
    </View>
  );
}

export interface AdminPaymentBadgeProps {
  payment?: string | null;
  statusPayment?: PaymentStatusType | null;
  compact?: boolean;
}

export function AdminPaymentBadge({
  payment,
  statusPayment,
  compact = false,
}: AdminPaymentBadgeProps) {
  const paymentMeta = getPaymentStatusMeta(statusPayment);
  const methodLabel = getPaymentMethodLabel(payment);
  const shortMethod = payment?.trim() ? payment.trim().toUpperCase() : "COD";

  return (
    <View
      className={cn(
        "flex-row flex-wrap items-center",
        compact ? "gap-1.5" : "gap-2"
      )}
    >
      <Text className="text-xs font-semibold text-ink">
        {shortMethod}
        {!compact && methodLabel ? (
          <Text className="font-normal text-ink-2">
            {` (${methodLabel.replace(" (COD)", "")})`}
          </Text>
        ) : null}
      </Text>

      <Badge variant={paymentMeta.badgeVariant} size="sm">
        {paymentMeta.label}
      </Badge>
    </View>
  );
}
