import React from "react";
import { Lock, ShieldAlert, ShieldCheck, Trash2, User } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import type {
  AdminAccountRole,
  AdminAccountStatus,
} from "@/types/admin-account";

export function AdminAccountStatusBadge({
  status,
  deletedAt,
}: {
  status: AdminAccountStatus | string;
  deletedAt?: string | null;
}) {
  if (deletedAt) {
    return (
      <Badge variant="default" size="sm" title={`Đã xóa lúc ${deletedAt}`}>
        <Icon icon={Trash2} size={12} />
        <span>Đã xóa</span>
      </Badge>
    );
  }

  const normalized = String(status).toUpperCase();
  if (normalized === "LOCKED") {
    return (
      <Badge variant="danger" size="sm">
        <Icon icon={Lock} size={12} />
        <span>Bị khóa</span>
      </Badge>
    );
  }

  return (
    <Badge variant="success" size="sm">
      <Icon icon={ShieldCheck} size={12} />
      <span>Hoạt động</span>
    </Badge>
  );
}

export function AdminAccountRoleBadge({
  role,
}: {
  role: AdminAccountRole | string;
}) {
  const normalized = String(role).toUpperCase();
  if (normalized === "ADMIN") {
    return (
      <Badge variant="info" size="sm">
        <Icon icon={ShieldAlert} size={12} />
        <span>Quản trị viên</span>
      </Badge>
    );
  }

  return (
    <Badge variant="default" size="sm">
      <Icon icon={User} size={12} />
      <span>Khách hàng</span>
    </Badge>
  );
}
