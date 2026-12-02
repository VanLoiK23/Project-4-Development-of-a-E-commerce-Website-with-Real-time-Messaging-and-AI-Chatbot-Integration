import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, KeyRound, Package, UserRound } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { Container } from "@/components/layout/Container";
import { cn } from "@/lib/utils";

export type AccountSettingsSection = "profile" | "password" | "orders";

interface AccountSettingsLayoutProps {
  activeSection: AccountSettingsSection;
  title: string;
  description: string;
  children: ReactNode;
}

const ACCOUNT_LINKS = [
  {
    id: "profile",
    label: "Quản lý tài khoản",
    href: "/account",
    icon: UserRound,
  },
  {
    id: "password",
    label: "Đổi mật khẩu",
    href: "/account/change-password",
    icon: KeyRound,
  },
  {
    id: "orders",
    label: "Quản lý đơn hàng",
    href: "/account/orders",
    icon: Package,
  },
] as const;

export function AccountSettingsLayout({
  activeSection,
  title,
  description,
  children,
}: AccountSettingsLayoutProps) {
  return (
    <section className="w-full flex-1 bg-canvas py-8 sm:py-10">
      <Container size="lg">
        <nav aria-label="Đường dẫn" className="mb-5">
          <ol className="flex items-center gap-2 text-sm text-ink-2">
            <li>
              <Link href="/" className="rounded-sm hover:text-ink hover:underline">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">
              <Icon icon={ChevronRight} size={15} />
            </li>
            <li>
              <Link href="/account" className="rounded-sm hover:text-ink hover:underline">
                Tài khoản
              </Link>
            </li>
            <li aria-hidden="true">
              <Icon icon={ChevronRight} size={15} />
            </li>
            <li aria-current="page" className="truncate text-ink">
              {title}
            </li>
          </ol>
        </nav>

        <header className="mb-6 sm:mb-8">
          <p className="mb-2 text-sm font-semibold text-ink-2">TÀI KHOẢN CỦA TÔI</p>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-2 sm:text-base">
            {description}
          </p>
        </header>

        <div className="grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-6">
          <nav
            aria-label="Điều hướng tài khoản"
            className="flex gap-2 overflow-x-auto rounded-xl border border-line bg-surface p-2 lg:flex-col lg:self-start"
          >
            {ACCOUNT_LINKS.map((item) => {
              const isActive = item.id === activeSection;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand lg:w-full",
                    isActive
                      ? "bg-brand text-ink-inverse"
                      : "text-ink-2 hover:bg-surface-subtle hover:text-ink"
                  )}
                >
                  <Icon
                    icon={item.icon}
                    size={18}
                    className={isActive ? "text-ink-inverse" : "text-ink-2"}
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <main className="min-w-0">{children}</main>
        </div>
      </Container>
    </section>
  );
}
