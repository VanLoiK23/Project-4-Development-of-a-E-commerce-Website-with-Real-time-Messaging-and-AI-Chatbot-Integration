
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  Smartphone,
  UserRound,
  X,
} from "lucide-react";

import { Icon } from "@/components/ui/Icon";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import {
  ADMIN_NAV_GROUPS,
  ADMIN_TOP_NAV_ITEM,
  resolveAdminRouteMeta,
  type AdminNavItem,
} from "@/components/admin/admin-navigation";
import { AdminSupportChatWidget } from "@/components/admin/chat/AdminChatView";

export interface AdminShellProps {
  children: React.ReactNode;
}

export function AdminShell({ children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { auth, logout } = useAuth();

  // Trạng thái thu gọn thủ công của sidebar ở các trang khác.
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Trang chat luôn tự động thu gọn sidebar.
  const isChatPage = pathname === "/admin/chat";

  // Trạng thái thực tế của sidebar trên desktop.
  const isSidebarCollapsed = isChatPage || isCollapsed;

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const isInAttributesRoute = pathname.startsWith("/admin/attributes");
  const [isAttributesOpen, setIsAttributesOpen] = useState(
    isInAttributesRoute
  );

  const [prevPathname, setPrevPathname] = useState(pathname);

  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setIsMobileOpen(false);

    if (pathname.startsWith("/admin/attributes")) {
      setIsAttributesOpen(true);
    }
  }

  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isMobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileOpen(false);
        mobileTriggerRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileOpen]);

  const isHrefActive = useCallback(
    (href?: string) => {
      if (!href) return false;

      if (href === "/admin") {
        return pathname === "/admin";
      }

      return pathname === href || pathname.startsWith(`${href}/`);
    },
    [pathname]
  );

  const routeMeta = resolveAdminRouteMeta(pathname);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const renderNavItem = (item: AdminNavItem, compact: boolean) => {
    if (item.children && item.children.length > 0) {
      const hasActiveChild = item.children.some((child) =>
        isHrefActive(child.href)
      );

      if (compact) {
        return (
          <Link
            key={item.id}
            href={item.children[0].href}
            title={item.label}
            aria-label={item.label}
            aria-current={hasActiveChild ? "page" : undefined}
            className={cn(
              "flex h-11 w-full items-center justify-center rounded-lg transition-colors",
              hasActiveChild
                ? "bg-ink-inverse/15 text-ink-inverse"
                : "text-ink-inverse/75 hover:bg-brand-hover hover:text-ink-inverse"
            )}
          >
            <Icon icon={item.icon} size={19} />
          </Link>
        );
      }

      return (
        <div key={item.id} className="space-y-1">
          <button
            type="button"
            onClick={() => setIsAttributesOpen((prev) => !prev)}
            aria-expanded={isAttributesOpen}
            aria-controls={`submenu-${item.id}`}
            className={cn(
              "flex min-h-[42px] w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors cursor-pointer",
              hasActiveChild
                ? "bg-ink-inverse/15 text-ink-inverse font-semibold"
                : "text-ink-inverse/80 hover:bg-brand-hover hover:text-ink-inverse"
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Icon
                icon={item.icon}
                size={18}
                className={
                  hasActiveChild
                    ? "text-ink-inverse"
                    : "text-ink-inverse/70"
                }
              />
              <span className="truncate">{item.label}</span>
            </span>

            <Icon
              icon={ChevronDown}
              size={16}
              className={cn(
                "shrink-0 transition-transform duration-150",
                isAttributesOpen ? "rotate-180" : "rotate-0"
              )}
            />
          </button>

          {isAttributesOpen && (
            <ul
              id={`submenu-${item.id}`}
              className="ml-4 space-y-1 border-l border-ink-inverse/15 pl-3"
            >
              {item.children.map((child) => {
                const childActive = isHrefActive(child.href);

                return (
                  <li key={child.id}>
                    <Link
                      href={child.href}
                      title={child.label}
                      aria-current={childActive ? "page" : undefined}
                      className={cn(
                        "flex min-h-[38px] items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors",
                        childActive
                          ? "bg-ink-inverse/15 font-semibold text-ink-inverse"
                          : "text-ink-inverse/70 hover:bg-brand-hover hover:text-ink-inverse"
                      )}
                    >
                      <Icon
                        icon={child.icon}
                        size={15}
                        className={
                          childActive
                            ? "text-ink-inverse"
                            : "text-ink-inverse/60"
                        }
                      />

                      <span className="truncate">{child.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      );
    }

    const active = isHrefActive(item.href);

    // Sidebar thu gọn: chỉ hiển thị icon và tooltip.
    if (compact) {
      return (
        <Link
          key={item.id}
          href={item.href || "/admin"}
          title={item.label}
          aria-label={item.label}
          aria-current={active ? "page" : undefined}
          className={cn(
            "relative flex h-11 w-full items-center justify-center rounded-lg transition-colors",
            active
              ? "bg-ink-inverse/15 text-ink-inverse"
              : "text-ink-inverse/75 hover:bg-brand-hover hover:text-ink-inverse"
          )}
        >
          {active && (
            <span
              className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-ink-inverse"
              aria-hidden="true"
            />
          )}

          <Icon icon={item.icon} size={19} />
        </Link>
      );
    }

    // Sidebar mở rộng: hiển thị icon và tên.
    return (
      <Link
        key={item.id}
        href={item.href || "/admin"}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
          active
            ? "bg-ink-inverse/15 font-semibold text-ink-inverse"
            : "font-medium text-ink-inverse/80 hover:bg-brand-hover hover:text-ink-inverse"
        )}
      >
        {active && (
          <span
            className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-ink-inverse"
            aria-hidden="true"
          />
        )}

        <Icon
          icon={item.icon}
          size={18}
          className={
            active ? "text-ink-inverse" : "text-ink-inverse/70"
          }
        />

        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  const renderSidebarContent = (
    compact: boolean,
    isMobileDrawer = false
  ) => (
    <div className="flex h-full flex-col">
      {/* Brand / Admin Header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-ink-inverse/10 px-3",
          compact ? "justify-center" : "justify-between gap-2"
        )}
      >
        <Link
          href="/admin"
          className={cn(
            "flex min-w-0 items-center gap-2.5 rounded-lg p-1",
            compact && "justify-center"
          )}
          aria-label="Phone Store Admin - Tổng quan"
          title={compact ? "Phone Store Admin - Tổng quan" : undefined}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ink-inverse/15 bg-brand-hover text-ink-inverse">
            <Icon icon={Smartphone} size={19} />
          </div>

          {!compact && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-ink-inverse">
                PHONE STORE
              </p>
              <p className="truncate text-[11px] text-ink-inverse/65">
                Hệ thống quản trị
              </p>
            </div>
          )}
        </Link>

        {isMobileDrawer && (
          <button
            type="button"
            onClick={() => {
              setIsMobileOpen(false);
              mobileTriggerRef.current?.focus();
            }}
            aria-label="Đóng menu điều hướng"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ink-inverse/80 hover:bg-brand-hover hover:text-ink-inverse cursor-pointer"
          >
            <Icon icon={X} size={20} />
          </button>
        )}
      </div>

      <nav
        aria-label="Điều hướng quản trị"
        className={cn(
          "flex-1 space-y-5 overflow-y-auto py-4",
          compact ? "px-2" : "px-3"
        )}
      >
        <div>{renderNavItem(ADMIN_TOP_NAV_ITEM, compact)}</div>

        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.id} className="space-y-1.5">
            {compact ? (
              <div
                className="mx-auto my-2 h-px w-6 bg-ink-inverse/15"
                aria-hidden="true"
              />
            ) : (
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-inverse/55">
                {group.title}
              </p>
            )}

            <div className="space-y-1">
              {group.items.map((item) =>
                renderNavItem(item, compact)
              )}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-ink-inverse/10 p-3">
        {compact ? (
          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            aria-label="Đăng xuất khỏi hệ thống quản trị"
            className="flex h-11 w-full items-center justify-center rounded-lg text-ink-inverse/75 transition-colors hover:bg-brand-hover hover:text-ink-inverse cursor-pointer"
          >
            <Icon icon={LogOut} size={18} />
          </button>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 rounded-lg bg-brand-hover/70 px-2.5 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink-inverse/15 text-ink-inverse">
                <Icon icon={Shield} size={15} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-ink-inverse">
                  {auth.user?.fullName || "Quản trị viên"}
                </p>

                <p className="truncate text-[11px] text-ink-inverse/65">
                  {auth.user?.email || "admin@phonestore.vn"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-ink-inverse/15 px-3 text-xs font-medium text-ink-inverse/85 transition-colors hover:bg-brand-hover hover:text-ink-inverse cursor-pointer"
            >
              <Icon icon={LogOut} size={15} />
              <span>Đăng xuất</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[9999] focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-ink-inverse focus:shadow-md"
      >
        Bỏ qua điều hướng quản trị
      </a>

      {/* Desktop fixed sidebar */}
      <aside
        aria-label="Thanh điều hướng quản trị"
        className={cn(
          "on-dark fixed inset-y-0 left-0 z-[1150] hidden border-r border-brand-hover bg-brand text-ink-inverse transition-[width] duration-200 lg:flex lg:flex-col",
          isSidebarCollapsed ? "w-[76px]" : "w-[264px]"
        )}
      >
        {renderSidebarContent(isSidebarCollapsed, false)}
      </aside>

      {/* Mobile & Tablet navigation drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-[1250] flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/50 backdrop-blur-xs"
            onClick={() => {
              setIsMobileOpen(false);
              mobileTriggerRef.current?.focus();
            }}
            aria-hidden="true"
          />

          <aside
            ref={mobileDrawerRef}
            id="admin-mobile-drawer"
            aria-label="Menu điều hướng quản trị di động"
            className="on-dark relative z-10 flex h-full w-[280px] max-w-[85vw] flex-col bg-brand text-ink-inverse shadow-xl"
          >
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      )}

      {/* Right Main Area */}
      <div
        className={cn(
          "flex min-h-screen flex-col transition-[padding-left] duration-200",
          isSidebarCollapsed ? "lg:pl-[76px]" : "lg:pl-[264px]"
        )}
      >
        <header className="sticky top-0 z-[1100] flex min-h-16 items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2.5 shadow-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={mobileTriggerRef}
              type="button"
              onClick={() => setIsMobileOpen(true)}
              aria-label="Mở menu quản trị"
              aria-expanded={isMobileOpen}
              aria-controls="admin-mobile-drawer"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-ink transition-colors hover:bg-surface-subtle lg:hidden cursor-pointer"
            >
              <Icon icon={Menu} size={20} />
            </button>

            {/* Desktop collapse toggle.
                Ẩn nút này trên trang chat vì sidebar tự động thu gọn. */}
            {!isChatPage && (
              <button
                type="button"
                onClick={() => setIsCollapsed((prev) => !prev)}
                aria-label={
                  isSidebarCollapsed
                    ? "Mở rộng thanh bên"
                    : "Thu gọn thanh bên"
                }
                aria-expanded={!isSidebarCollapsed}
                className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-ink-2 transition-colors hover:bg-surface-subtle hover:text-ink lg:flex cursor-pointer"
              >
                <Icon
                  icon={
                    isSidebarCollapsed
                      ? PanelLeftOpen
                      : PanelLeftClose
                  }
                  size={18}
                />
              </button>
            )}

            {/* Breadcrumb */}
            <div className="min-w-0">
              <nav aria-label="Breadcrumb">
                <ol className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
                  <li>
                    <Link
                      href="/admin"
                      className="rounded-sm font-medium hover:text-ink hover:underline"
                    >
                      Quản trị
                    </Link>
                  </li>

                  {routeMeta.groupTitle && (
                    <>
                      <li aria-hidden="true">
                        <Icon icon={ChevronRight} size={13} />
                      </li>

                      <li className="hidden text-ink-2 sm:inline">
                        {routeMeta.groupTitle}
                      </li>
                    </>
                  )}

                  {routeMeta.parentLabel && (
                    <>
                      <li
                        aria-hidden="true"
                        className="hidden sm:inline"
                      >
                        <Icon icon={ChevronRight} size={13} />
                      </li>

                      <li className="hidden sm:inline">
                        <Link
                          href={
                            routeMeta.parentHref ||
                            "/admin/attributes"
                          }
                          className="rounded-sm hover:text-ink hover:underline"
                        >
                          {routeMeta.parentLabel}
                        </Link>
                      </li>
                    </>
                  )}

                  <li aria-hidden="true">
                    <Icon icon={ChevronRight} size={13} />
                  </li>

                  <li
                    aria-current="page"
                    className="truncate font-semibold text-ink"
                  >
                    {routeMeta.pageTitle}
                  </li>
                </ol>
              </nav>

              <p className="truncate text-sm font-bold text-ink sm:text-base">
                {routeMeta.pageTitle}
              </p>
            </div>
          </div>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle sm:text-sm"
            >
              <Icon icon={ExternalLink} size={15} />
              <span className="hidden sm:inline">
                Xem cửa hàng
              </span>
            </Link>

            <div className="hidden items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-1.5 md:flex">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-ink-inverse">
                <Icon icon={UserRound} size={13} />
              </div>

              <span className="max-w-[140px] truncate text-xs font-semibold text-ink">
                {auth.user?.fullName || "Admin"}
              </span>
            </div>
          </div>
        </header>

        {/* Main workspace content */}
        <main
          id="admin-main"
          className={cn(
            "flex-1 pb-24",
            isChatPage
              ? "p-3 sm:p-4"
              : "p-4 sm:p-6"
          )}
        >
          <div
            className={cn(
              "mx-auto w-full",
              isChatPage ? "max-w-none" : "max-w-[1360px]"
            )}
          >
            {children}
          </div>
        </main>
      </div>

      {!isChatPage && (
        <AdminSupportChatWidget />
      )}
    </div>
  );
}
