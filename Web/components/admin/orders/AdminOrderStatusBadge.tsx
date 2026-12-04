import React from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Package,
  PackageCheck,
  Truck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import {
  getAdminOrderStatusVisual,
  type PaymentStatusType,
} from "@/types/admin-order";
import {
  getPaymentMethodLabel,
  getPaymentStatusMeta,
} from "@/types/customer-order";

function getStatusIcon(status?: number | null) {
  switch (status) {
    case 0:
      return Clock;
    case 1:
      return Package;
    case 2:
      return PackageCheck;
    case 3:
      return Truck;
    case 4:
      return CheckCircle2;
    case -2:
      return AlertTriangle;
    case -1:
      return Ban;
    case -3:
      return XCircle;
    default:
      return Clock;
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
  const StatusIcon = getStatusIcon(status);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-semibold leading-none shrink-0 whitespace-nowrap",
        size === "sm"
          ? "px-2.5 py-1 text-xs min-h-[24px]"
          : "px-3 py-1.5 text-xs min-h-[28px]",
        visual.badgeClassName,
        className
      )}
    >
      <Icon icon={StatusIcon} size={13} />
      <span>{visual.label}</span>
    </span>
  );
}

export function AdminPaymentBadge({
  payment,
  statusPayment,
  compact = false,
}: {
  payment?: string | null;
  statusPayment?: PaymentStatusType | null;
  compact?: boolean;
}) {
  const paymentMeta = getPaymentStatusMeta(statusPayment);
  const methodLabel = getPaymentMethodLabel(payment);

  return (
    <div className={cn("flex flex-col", compact ? "gap-1" : "gap-1.5")}>
      <span className="text-xs font-medium text-ink">
        {payment?.trim() ? payment.toUpperCase() : "COD"}
        {!compact && methodLabel && (
          <span className="ml-1 font-normal text-ink-2">
            ({methodLabel.replace(" (COD)", "")})
          </span>
        )}
      </span>
      <div>
        <Badge variant={paymentMeta.badgeVariant} size="sm">
          {paymentMeta.label}
        </Badge>
      </div>
    </div>
  );
}
