"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  PackagePlus,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useAuth } from "@/context/AuthContext";
import {
  AdminToastStack,
  type AdminToastItem,
} from "@/components/admin/AdminToast";
import {
  getAdminProductsApi,
  restoreAdminProductApi,
  softDeleteAdminProductApi,
  updateAdminProductStatusApi,
} from "@/api/admin-products";
import { AdminProductFilters } from "@/components/admin/products/AdminProductFilters";
import { AdminProductTable } from "@/components/admin/products/AdminProductTable";
import { AdminProductDetailModal } from "@/components/admin/products/AdminProductDetailModal";
import { AdminProductFormModal } from "@/components/admin/products/AdminProductFormModal";
import { AdminProductImportModal } from "@/components/admin/products/AdminProductImportModal";
import { AdminProductSoftDeleteModal } from "@/components/admin/products/AdminProductSoftDeleteModal";
import type {
  AdminProductResponse,
  AdminProductSort,
  AdminProductTrashMode,
  PagedModelMetadata,
  ProductImportResponse,
} from "@/types/admin-product";

export interface AdminProductsViewProps {
  title?: string;
  subtitle?: string;
}

export function AdminProductsView({
  title = "Quản lý sản phẩm",
  subtitle = "Quản lý danh mục điện thoại, phiên bản cấu hình, trạng thái kinh doanh, lập phiếu nhập kho và thùng rác sản phẩm.",
}: AdminProductsViewProps) {
  const searchParams = useSearchParams();
  const initialKeywordParam = searchParams.get("keyword") ?? "";
  const initialStatusParam = searchParams.get("status") ?? "";
  const initialInStockParam = searchParams.get("inStock") ?? "";
  const lowStockParam = searchParams.get("lowStock");

  const { auth, isAppLoading } = useAuth();
  const isAdminUser =
    auth.isAuthenticated && auth.user?.role?.toLowerCase() === "admin";

  // Active vs Trash View Mode
  const [viewMode, setViewMode] =
    useState<Exclude<AdminProductTrashMode, "all">>("active");

  // Filter & Pagination State
  const [keywordInput, setKeywordInput] = useState(initialKeywordParam);
  const [debouncedKeyword, setDebouncedKeyword] = useState(
    initialKeywordParam.trim()
  );
  const [statusFilter, setStatusFilter] = useState(initialStatusParam);
  const [inStockFilter, setInStockFilter] = useState(initialInStockParam);
  const [showLowStockBanner, setShowLowStockBanner] = useState(
    Boolean(lowStockParam)
  );
  const [sort, setSort] = useState<AdminProductSort>("newest");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [reloadTick, setReloadTick] = useState(0);

  // List Data State
  const [products, setProducts] = useState<AdminProductResponse[]>([]);
  const [pageMeta, setPageMeta] = useState<PagedModelMetadata>({
    number: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
  });
  const [trashCount, setTrashCount] = useState<number | null>(null);
  const [settledQueryKey, setSettledQueryKey] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);

  // Per-row Action Loading State
  const [statusLoadingId, setStatusLoadingId] = useState<number | null>(null);
  const [restoreLoadingId, setRestoreLoadingId] = useState<number | null>(null);

  // Modals State
  const [detailProductId, setDetailProductId] = useState<number | null>(null);
  const [formModalState, setFormModalState] = useState<{
    isOpen: boolean;
    mode: "create" | "edit";
    productId: number | null;
  }>({
    isOpen: false,
    mode: "create",
    productId: null,
  });
  const [importModalState, setImportModalState] = useState<{
    isOpen: boolean;
    product: AdminProductResponse | null;
  }>({
    isOpen: false,
    product: null,
  });
  const [softDeleteTarget, setSoftDeleteTarget] =
    useState<AdminProductResponse | null>(null);
  const [isSoftDeleting, setIsSoftDeleting] = useState(false);
  const [softDeleteError, setSoftDeleteError] = useState<string | null>(null);

  // Toast Stack
  const [toasts, setToasts] = useState<AdminToastItem[]>([]);

  const pushToast = useCallback((toast: Omit<AdminToastItem, "id">) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Debounce keyword input (350ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keywordInput.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const currentQueryKey = `${viewMode}|${debouncedKeyword}|${statusFilter}|${inStockFilter}|${sort}|${page}|${size}|${reloadTick}`;
  const isLoading = !isAppLoading && settledQueryKey !== currentQueryKey;

  useEffect(() => {
    if (isAppLoading) return;

    let cancelled = false;

    async function fetchProducts() {
      const res = await getAdminProductsApi({
        keyword: debouncedKeyword || undefined,
        status: statusFilter !== "" ? Number(statusFilter) : null,
        inStock:
          inStockFilter === "true"
            ? true
            : inStockFilter === "false"
              ? false
              : null,
        trash: viewMode,
        sort,
        page,
        size,
      });

      if (cancelled) return;

      if (res.ok) {
        setProducts(res.data.content);
        setPageMeta(res.data.page);
        setLoadError(null);
        if (
          viewMode === "disable" &&
          !debouncedKeyword &&
          statusFilter === "" &&
          inStockFilter === ""
        ) {
          setTrashCount(res.data.page.totalElements);
        }
      } else {
        setProducts([]);
        setLoadError(
          res.status === 401 || res.status === 403
            ? "Phiên đăng nhập chưa có quyền ADMIN hoặc đã hết hạn. Vui lòng đăng nhập bằng tài khoản Quản trị viên."
            : res.error
        );
      }

      setSettledQueryKey(currentQueryKey);
    }

    void fetchProducts();

    return () => {
      cancelled = true;
    };
  }, [
    isAppLoading,
    currentQueryKey,
    viewMode,
    debouncedKeyword,
    statusFilter,
    inStockFilter,
    sort,
    page,
    size,
  ]);

  // Keep trash badge updated while viewing active list
  useEffect(() => {
    if (isAppLoading || viewMode !== "active") return;

    let cancelled = false;
    async function fetchTrashCount() {
      const res = await getAdminProductsApi({
        trash: "disable",
        page: 0,
        size: 1,
      });
      if (!cancelled && res.ok) {
        setTrashCount(res.data.page.totalElements);
      }
    }

    void fetchTrashCount();
    return () => {
      cancelled = true;
    };
  }, [isAppLoading, viewMode, reloadTick]);

  const triggerReload = () => {
    setReloadTick((prev) => prev + 1);
  };

  const resetFiltersState = () => {
    setKeywordInput("");
    setDebouncedKeyword("");
    setStatusFilter("");
    setInStockFilter("");
    setSort("newest");
    setSize(10);
    setPage(0);
  };

  const handleSwitchViewMode = (
    nextMode: Exclude<AdminProductTrashMode, "all">
  ) => {
    if (nextMode === viewMode) return;
    setViewMode(nextMode);
    resetFiltersState();
  };

  const handleToggleStatus = async (product: AdminProductResponse) => {
    if (statusLoadingId !== null) return;

    const prevStatus = product.status === 1 ? 1 : 0;
    const nextStatus: 0 | 1 = prevStatus === 1 ? 0 : 1;

    setStatusLoadingId(product.id);
    // Optimistic UI update
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, status: nextStatus } : p))
    );

    const res = await updateAdminProductStatusApi(product.id, nextStatus);
    setStatusLoadingId(null);

    if (!res.ok) {
      // Rollback on failure
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, status: prevStatus } : p
        )
      );
      pushToast({
        variant: "danger",
        title: "Cập nhật trạng thái bán thất bại",
        description: res.error,
      });
      return;
    }

    pushToast({
      variant: "success",
      title:
        nextStatus === 1
          ? "Đã bật trạng thái đang bán"
          : "Đã chuyển sang ngừng bán",
      description:
        res.data.message ||
        `${product.name} hiện ở trạng thái ${
          nextStatus === 1 ? "Đang bán" : "Ngừng bán"
        }.`,
    });
  };

  const handleConfirmSoftDelete = async () => {
    if (!softDeleteTarget || isSoftDeleting) return;

    setIsSoftDeleting(true);
    setSoftDeleteError(null);

    const res = await softDeleteAdminProductApi(softDeleteTarget.id);
    setIsSoftDeleting(false);

    if (!res.ok) {
      setSoftDeleteError(res.error);
      pushToast({
        variant: "danger",
        title: "Xóa mềm sản phẩm thất bại",
        description: res.error,
      });
      return;
    }

    const removedName = softDeleteTarget.name;
    setSoftDeleteTarget(null);
    pushToast({
      variant: "success",
      title: "Đã chuyển sản phẩm vào thùng rác",
      description:
        res.data.message ||
        `Sản phẩm "${removedName}" đã được đưa vào thùng rác.`,
    });

    if (products.length === 1 && page > 0) {
      setPage((p) => Math.max(0, p - 1));
    } else {
      triggerReload();
    }
  };

  const handleRestore = async (product: AdminProductResponse) => {
    if (restoreLoadingId !== null) return;

    setRestoreLoadingId(product.id);
    const res = await restoreAdminProductApi(product.id);
    setRestoreLoadingId(null);

    if (!res.ok) {
      pushToast({
        variant: "danger",
        title: "Khôi phục sản phẩm thất bại",
        description: res.error,
      });
      return;
    }

    pushToast({
      variant: "success",
      title: "Đã khôi phục sản phẩm",
      description:
        res.data.message ||
        `Sản phẩm "${product.name}" đã được khôi phục về danh sách chính.`,
    });

    if (products.length === 1 && page > 0) {
      setPage((p) => Math.max(0, p - 1));
    } else {
      triggerReload();
    }
  };

  const handleFormSuccess = (
    saved: AdminProductResponse,
    mode: "create" | "edit"
  ) => {
    setFormModalState({ isOpen: false, mode: "create", productId: null });
    pushToast({
      variant: "success",
      title:
        mode === "create"
          ? "Tạo sản phẩm mới thành công"
          : "Cập nhật sản phẩm thành công",
      description: `Sản phẩm "${saved.name}" (#${saved.id}) đã được lưu.`,
    });
    triggerReload();
  };

  const handleImportSuccess = (receipt: ProductImportResponse) => {
    pushToast({
      variant: "success",
      title: `Đã lập phiếu nhập #${receipt.phieuNhapId}`,
      description: `Đã nhập ${receipt.totalQuantity} máy từ ${receipt.supplierName}. Tồn kho đã được cập nhật.`,
    });
    triggerReload();
  };

  const hasActiveFilters =
    Boolean(debouncedKeyword) ||
    statusFilter !== "" ||
    inStockFilter !== "" ||
    sort !== "newest" ||
    size !== 10;

  return (
    <div className="space-y-5">
      <AdminToastStack toasts={toasts} onDismiss={dismissToast} />

      {/* Page Heading & Toolbar Actions */}
      <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {viewMode === "disable" ? "Thùng rác sản phẩm" : title}
            </h1>
            {viewMode === "disable" && (
              <span className="inline-flex items-center rounded-full border border-warn/35 bg-warn-soft px-2.5 py-0.5 text-xs font-semibold text-warn">
                Đang xem sản phẩm đã xóa mềm
              </span>
            )}
          </div>
          <p className="max-w-2xl text-sm text-ink-2">
            {viewMode === "disable"
              ? "Danh sách sản phẩm đã xóa mềm. Bạn có thể xem chi tiết hoặc khôi phục để đưa sản phẩm trở lại danh sách bán."
              : subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {viewMode === "disable" ? (
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => handleSwitchViewMode("active")}
            >
              <Icon icon={ArrowLeft} size={16} />
              <span>Quay lại danh sách</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => handleSwitchViewMode("disable")}
            >
              <Icon icon={Trash2} size={16} />
              <span>Thùng rác</span>
              {trashCount !== null && trashCount > 0 && (
                <span className="ml-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger-soft px-1.5 text-[11px] font-bold text-danger">
                  {trashCount}
                </span>
              )}
            </Button>
          )}

          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={triggerReload}
            disabled={isLoading}
          >
            <Icon icon={RefreshCw} size={16} />
            <span>Làm mới</span>
          </Button>

          {viewMode === "active" && (
            <>
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() =>
                  setImportModalState({ isOpen: true, product: null })
                }
              >
                <Icon icon={PackagePlus} size={16} />
                <span>Nhập hàng</span>
              </Button>

              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() =>
                  setFormModalState({
                    isOpen: true,
                    mode: "create",
                    productId: null,
                  })
                }
              >
                <Icon icon={Plus} size={17} />
                <span>Thêm mới</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Role Notice if user isn't signed in as ADMIN */}
      {!isAppLoading && !isAdminUser && (
        <Alert variant="warn" title="Yêu cầu quyền Quản trị viên (ADMIN)">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-1.5 text-xs sm:text-sm">
              <Icon icon={ShieldAlert} size={15} />
              <span>
                API <code className="font-mono">/api/admin/products</code> yêu
                cầu tài khoản có vai trò <strong>ADMIN</strong>.
              </span>
            </span>
            <Link
              href="/login?next=/admin/products"
              className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-ink-inverse transition-colors hover:bg-brand-hover"
            >
              Đăng nhập tài khoản Admin
            </Link>
          </div>
        </Alert>
      )}

      {/* Search & Filters Bar */}
      <AdminProductFilters
        viewMode={viewMode}
        keyword={keywordInput}
        status={statusFilter}
        inStock={inStockFilter}
        sort={sort}
        size={size}
        totalElements={pageMeta.totalElements}
        isLoading={isLoading}
        onKeywordChange={setKeywordInput}
        onStatusChange={(nextStatus) => {
          setStatusFilter(nextStatus);
          setPage(0);
        }}
        onInStockChange={(nextInStock) => {
          setInStockFilter(nextInStock);
          setPage(0);
        }}
        onSortChange={(nextSort) => {
          setSort(nextSort);
          setPage(0);
        }}
        onSizeChange={(nextSize) => {
          setSize(nextSize);
          setPage(0);
        }}
        onReset={resetFiltersState}
      />

      {/* Data Table & Pagination */}
      {showLowStockBanner && (
        <Alert
          variant="warn"
          title={`Kiểm tra sản phẩm có phiên bản sắp hết kho (≤ ${lowStockParam} máy)`}
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs sm:text-sm">
              Đang hiển thị các sản phẩm đang bán. Bạn có thể lọc nhanh sản phẩm đã hết hàng hoàn toàn hoặc kiểm tra cột tồn kho và lập phiếu nhập hàng trực tiếp.
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setInStockFilter("false");
                  setPage(0);
                }}
              >
                Lọc sản phẩm hết hàng
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setShowLowStockBanner(false)}
              >
                Ẩn thông báo
              </Button>
            </div>
          </div>
        </Alert>
      )}

      <AdminProductTable
        viewMode={viewMode}
        products={products}
        pageMeta={pageMeta}
        isLoading={isLoading || isAppLoading}
        errorMessage={loadError}
        statusLoadingId={statusLoadingId}
        restoreLoadingId={restoreLoadingId}
        hasActiveFilters={hasActiveFilters}
        onRetry={triggerReload}
        onResetFilters={resetFiltersState}
        onPageChange={setPage}
        onCreateNew={() =>
          setFormModalState({
            isOpen: true,
            mode: "create",
            productId: null,
          })
        }
        onToggleStatus={handleToggleStatus}
        onOpenImport={(product) =>
          setImportModalState({ isOpen: true, product })
        }
        onViewDetail={(product) => setDetailProductId(product.id)}
        onEdit={(product) =>
          setFormModalState({
            isOpen: true,
            mode: "edit",
            productId: product.id,
          })
        }
        onRequestSoftDelete={(product) => {
          setSoftDeleteError(null);
          setSoftDeleteTarget(product);
        }}
        onRestore={handleRestore}
      />

      {/* Modal 1 & 2: Create / Edit Product */}
      <AdminProductFormModal
        isOpen={formModalState.isOpen}
        mode={formModalState.mode}
        productId={formModalState.productId}
        onClose={() =>
          setFormModalState({ isOpen: false, mode: "create", productId: null })
        }
        onSuccess={handleFormSuccess}
      />

      {/* Modal 3: View Product Detail */}
      <AdminProductDetailModal
        productId={detailProductId}
        onClose={() => setDetailProductId(null)}
        onEdit={(product) =>
          setFormModalState({
            isOpen: true,
            mode: "edit",
            productId: product.id,
          })
        }
        onImport={(product) =>
          setImportModalState({ isOpen: true, product })
        }
        onRestore={handleRestore}
      />

      {/* Modal 4: Import Product */}
      <AdminProductImportModal
        isOpen={importModalState.isOpen}
        initialProduct={importModalState.product}
        onClose={() => setImportModalState({ isOpen: false, product: null })}
        onSuccess={handleImportSuccess}
      />

      {/* Modal 5: Confirm Soft Delete */}
      <AdminProductSoftDeleteModal
        product={softDeleteTarget}
        isDeleting={isSoftDeleting}
        errorMessage={softDeleteError}
        onCancel={() => {
          if (!isSoftDeleting) {
            setSoftDeleteTarget(null);
            setSoftDeleteError(null);
          }
        }}
        onConfirm={handleConfirmSoftDelete}
      />
    </div>
  );
}
