"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import axiosInstance from "@/utils/axios.customize";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import {
  ADMIN_IMAGE_MAX_SIZE_BYTES,
  type AdminResourceConfig,
  type AdminResourceField,
} from "@/components/admin/admin-resource-config";

const RichTextEditor = dynamic(() => import("react-quill-new"), {
  ssr: false,
  loading: () => (
    <div className="min-h-[270px] rounded-md border border-line bg-canvas p-3 text-sm text-ink-2">
      Đang tải trình soạn thảo...
    </div>
  ),
});

const RICH_TEXT_MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ["bold", "italic", "underline", "strike"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["blockquote", "link"],
    ["clean"],
  ],
};

interface PageMeta {
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

type ResourceRow = Record<string, unknown>;

function extractError(error: unknown, fallback: string): string {
  if (typeof error === "string") return error;
  if (error && typeof error === "object") {
    const data = error as Record<string, unknown>;
    if (typeof data.message === "string"
      && data.message !== "An unexpected error occurred"
      && !data.message.startsWith("Request failed with status code")) {
      return data.message;
    }
    if (typeof data.error === "string") return data.error;
    if (data.status === 400) return "Dữ liệu chưa hợp lệ. Vui lòng kiểm tra các trường bắt buộc.";
    if (data.status === 404) return "Dữ liệu này không còn tồn tại.";
    if (data.status === 409) return "Giá trị đã tồn tại. Vui lòng nhập giá trị khác.";
    if (data.status === 401 || data.status === 403) {
      return "Bạn không có quyền thực hiện thao tác này. Vui lòng đăng nhập lại bằng tài khoản ADMIN.";
    }
    if (typeof data.message === "string") return data.message;
  }
  return fallback;
}

function normalizePage(raw: unknown, page: number, size: number) {
  if (Array.isArray(raw)) {
    return {
      rows: raw as ResourceRow[],
      meta: {
        number: page,
        size,
        totalElements: raw.length,
        totalPages: Math.ceil(raw.length / size),
      },
    };
  }
  if (!raw || typeof raw !== "object") {
    return {
      rows: [] as ResourceRow[],
      meta: { number: page, size, totalElements: 0, totalPages: 0 },
    };
  }
  const data = raw as Record<string, unknown>;
  const rows = Array.isArray(data.content) ? (data.content as ResourceRow[]) : [];
  const meta = (data.page && typeof data.page === "object"
    ? data.page
    : data) as Record<string, unknown>;
  const totalElements =
    typeof meta.totalElements === "number" ? meta.totalElements : rows.length;
  return {
    rows,
    meta: {
      number: typeof meta.number === "number" ? meta.number : page,
      size: typeof meta.size === "number" ? meta.size : size,
      totalElements,
      totalPages:
        typeof meta.totalPages === "number"
          ? meta.totalPages
          : Math.ceil(totalElements / size),
    },
  };
}

function fieldValue(value: unknown, type?: AdminResourceField["type"]): string {
  if (value === null || value === undefined) return "";
  if (type === "date") {
    const date = new Date(
      typeof value === "number" || /^\d+$/.test(String(value))
        ? Number(value)
        : String(value)
    );
    if (!Number.isNaN(date.getTime())) return date.toISOString().slice(0, 10);
  }
  return String(value);
}

function isActive(row: ResourceRow): boolean {
  return row.status === 1 || row.status === "1" || row.status === "ACTIVE" || row.status === true;
}

export function AdminResourceView({ config }: { config: AdminResourceConfig }) {
  const idField = config.idField ?? "id";
  const [rows, setRows] = useState<ResourceRow[]>([]);
  const [pageMeta, setPageMeta] = useState<PageMeta>({
    number: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [keyword, setKeyword] = useState("");
  const [settledKeyword, setSettledKeyword] = useState("");
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ResourceRow | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [categoryOptionsError, setCategoryOptionsError] = useState("");
  const [newCategoryMode, setNewCategoryMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [rowBusy, setRowBusy] = useState<string | number | null>(null);
  const [actionMessage, setActionMessage] = useState("");

  const pageCount = useMemo(() => Math.max(pageMeta.totalPages, 1), [pageMeta.totalPages]);
  const categoryOptionsEndpoint = config.fields.find(
    (field) => field.type === "category"
  )?.optionsEndpoint;

  useEffect(() => {
    if (!categoryOptionsEndpoint) return;
    let active = true;
    void axiosInstance.get(categoryOptionsEndpoint)
      .then((response) => {
        if (!active) return;
        const options = Array.isArray(response.data)
          ? response.data.filter((value: unknown): value is string => typeof value === "string")
            .map((value: string) => value.trim())
            .filter((value: string) => value.length > 0)
          : [];
        setCategoryOptions(options);
        setCategoryOptionsError("");
      })
      .catch((error: unknown) => {
        if (active) {
          setCategoryOptionsError(
            extractError(error, "Không thể tải danh mục bài viết hiện có.")
          );
        }
      });
    return () => {
      active = false;
    };
  }, [categoryOptionsEndpoint]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettledKeyword(keyword.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [keyword]);

  const loadRows = useCallback(async () => {
    try {
      const response = await axiosInstance.get(config.endpoint, {
        params: {
          page,
          size,
          keyword: settledKeyword || undefined,
          sort: "newest",
        },
      });
      setLoadError("");
      const normalized = normalizePage(response.data, page, size);
      setRows(normalized.rows);
      setPageMeta(normalized.meta);
    } catch (error: unknown) {
      setRows([]);
      setLoadError(extractError(error, `Không thể tải dữ liệu ${config.title.toLowerCase()}.`));
    } finally {
      setLoading(false);
    }
  }, [config.endpoint, config.title, page, size, settledKeyword]);

  useEffect(() => {
    void Promise.resolve().then(loadRows);
  }, [loadRows, reload]);

  const openCreate = () => {
    setEditing(null);
    setForm(Object.fromEntries(config.fields.map((field) => [field.key, ""])));
    setSelectedFiles({});
    setNewCategoryMode(false);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (row: ResourceRow) => {
    setEditing(row);
    setForm(
      Object.fromEntries(
        config.fields.map((field) => [field.key, fieldValue(row[field.key], field.type)])
      )
    );
    setSelectedFiles({});
    setNewCategoryMode(false);
    setFormError("");
    setFormOpen(true);
  };

  const submitForm = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const payload: Record<string, string | number> = {};
    for (const field of config.fields) {
      const value = form[field.key]?.trim() ?? "";
      const hasRichTextContent = field.type === "richtext"
        ? value.replace(/<[^>]*>/g, "").replace(/&nbsp;|&#160;/g, " ").trim().length > 0
        : Boolean(value);
      if (field.required && !hasRichTextContent && !selectedFiles[field.key]) {
        setFormError(`${field.label} không được để trống.`);
        setSaving(false);
        return;
      }
      if (field.maxLength !== undefined && value.length > field.maxLength) {
        setFormError(`${field.label} không được vượt quá ${field.maxLength} ký tự.`);
        setSaving(false);
        return;
      }
      if (field.type === "image") continue;
      if (!value) continue;
      if (field.type === "number") {
        const number = Number(value);
        if (!Number.isInteger(number) || number < (field.min ?? 0)) {
          setFormError(`${field.label} phải là số nguyên từ ${field.min ?? 0} trở lên.`);
          setSaving(false);
          return;
        }
        if (number > 2147483647) {
          setFormError(`${field.label} vượt quá giá trị cho phép.`);
          setSaving(false);
          return;
        }
        payload[field.key] = number;
      } else if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        setFormError(`${field.label} không đúng định dạng.`);
        setSaving(false);
        return;
      } else if (field.type === "tel") {
        const digitCount = value.replace(/\D/g, "").length;
        if (!/^\+?[0-9\s().-]+$/.test(value) || digitCount < 9 || digitCount > 11) {
          setFormError(`${field.label} phải có từ 9 đến 11 chữ số.`);
          setSaving(false);
          return;
        }
        payload[field.key] = value;
      } else if (field.type === "date") {
        payload[field.key] = `${value}T23:59:59.000Z`;
      } else {
        payload[field.key] = value;
      }
    }

    try {
      for (const field of config.fields) {
        if (field.type !== "image") continue;
        const selectedFile = selectedFiles[field.key];
        if (selectedFile) {
          const uploadData = new FormData();
          uploadData.append("file", selectedFile);
          const response = await axiosInstance.post("admin/image-upload", uploadData);
          const imageUrl = response.data?.url;
          if (typeof imageUrl !== "string" || !imageUrl.startsWith("https://res.cloudinary.com/")) {
            setFormError("Cloudinary không trả về URL ảnh hợp lệ.");
            return;
          }
          payload[field.key] = imageUrl;
        } else {
          const existingImageUrl = form[field.key]?.trim();
          if (existingImageUrl) payload[field.key] = existingImageUrl;
        }
      }

      const id = editing?.[idField];
      if (editing && (typeof id === "string" || typeof id === "number")) {
        await axiosInstance.put(`${config.endpoint}/${id}`, payload);
      } else {
        await axiosInstance.post(config.endpoint, payload);
      }
      const savedCategory = config.fields.find((field) => field.type === "category");
      const categoryValue = savedCategory ? payload[savedCategory.key] : undefined;
      if (typeof categoryValue === "string") {
        setCategoryOptions((current) =>
          current.some((value) => value.toLocaleLowerCase() === categoryValue.toLocaleLowerCase())
            ? current
            : [...current, categoryValue].sort((left, right) => left.localeCompare(right))
        );
      }
      setFormOpen(false);
      setActionMessage(editing ? "Đã cập nhật thành công." : "Đã tạo mới thành công.");
      setReload((value) => value + 1);
    } catch (error: unknown) {
      setFormError(extractError(error, "Không thể lưu dữ liệu. Vui lòng thử lại."));
    } finally {
      setSaving(false);
    }
  };

  const removeRow = async (row: ResourceRow) => {
    const id = row[idField];
    if (typeof id !== "string" && typeof id !== "number") return;
    if (!window.confirm(`Bạn có chắc muốn xóa mục này trong ${config.title.toLowerCase()}?`)) return;
    setRowBusy(id);
    setActionMessage("");
    try {
      await axiosInstance.delete(`${config.endpoint}/${id}`);
      setActionMessage("Đã xóa thành công.");
      setReload((value) => value + 1);
    } catch (error: unknown) {
      setActionMessage(extractError(error, "Không thể xóa mục này."));
    } finally {
      setRowBusy(null);
    }
  };

  const toggleStatus = async (row: ResourceRow) => {
    const id = row[idField];
    if (typeof id !== "string" && typeof id !== "number") return;
    setRowBusy(id);
    setActionMessage("");
    try {
      await axiosInstance.patch(`${config.endpoint}/${id}/status`, {
        isActive: !isActive(row),
      });
      setActionMessage("Đã cập nhật trạng thái.");
      setReload((value) => value + 1);
    } catch (error: unknown) {
      setActionMessage(extractError(error, "Không thể cập nhật trạng thái."));
    } finally {
      setRowBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink sm:text-2xl">{config.title}</h1>
          <p className="mt-1 text-sm text-ink-2">
            Quản lý dữ liệu và trạng thái trực tiếp trên hệ thống.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={18} />
          Thêm mới
        </Button>
      </div>

      {loadError && <Alert variant="danger" title="Không tải được dữ liệu">{loadError}</Alert>}
      {actionMessage && <Alert variant="info">{actionMessage}</Alert>}

      <div className="rounded-xl border border-line bg-surface shadow-sm">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" size={17} />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={`Tìm trong ${config.title.toLowerCase()}...`}
              className="min-h-11 w-full rounded-md border border-line bg-canvas pl-10 pr-3 text-sm text-ink outline-none focus:border-brand"
            />
          </label>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setReload((value) => value + 1)}
            loading={loading}
          >
            <RefreshCw size={16} />
            Làm mới
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead className="bg-surface-subtle text-xs uppercase text-ink-2">
              <tr>
                <th className="px-4 py-3 font-semibold">#</th>
                {config.columns.map((column) => (
                  <th key={column.key} className="px-4 py-3 font-semibold">{column.label}</th>
                ))}
                {config.supportsStatus && <th className="px-4 py-3 font-semibold">Trạng thái</th>}
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={config.columns.length + 3} className="px-4 py-12 text-center text-ink-2">Đang tải...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={config.columns.length + 3} className="px-4 py-12 text-center text-ink-2">Chưa có dữ liệu.</td></tr>
              ) : rows.map((row, index) => {
                const id = row[idField];
                return (
                  <tr key={String(id ?? index)} className="border-t border-line text-ink">
                    <td className="px-4 py-3 text-ink-2">{page * size + index + 1}</td>
                    {config.columns.map((column) => {
                      const cellValue = row[column.key];
                      return (
                        <td
                          key={column.key}
                          className={column.key === "image" ? "px-4 py-3" : "max-w-[360px] truncate px-4 py-3"}
                        >
                          {column.key === "image" && typeof cellValue === "string" && cellValue ? (
                            <Image
                              src={cellValue}
                              alt={`${config.title} image`}
                              width={80}
                              height={56}
                              loading="lazy"
                              unoptimized
                              className="h-14 w-20 rounded-md border border-line object-cover"
                            />
                          ) : (
                            fieldValue(
                              cellValue,
                              config.fields.find((field) => field.key === column.key)?.type
                            ) || "—"
                          )}
                        </td>
                      );
                    })}
                    {config.supportsStatus && (
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={rowBusy === id}
                          onClick={() => void toggleStatus(row)}
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${isActive(row) ? "bg-success-soft text-success" : "bg-surface-subtle text-ink-2"}`}
                        >
                          {isActive(row) ? "Đang hoạt động" : "Đã tắt"}
                        </button>
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button variant="secondary" size="sm" aria-label="Chỉnh sửa" onClick={() => openEdit(row)}>
                          <Pencil size={15} />
                          Sửa
                        </Button>
                        <Button variant="danger" size="sm" aria-label="Xóa" loading={rowBusy === id} onClick={() => void removeRow(row)}>
                          <Trash2 size={15} />
                          Xóa
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-line px-4 py-3 text-sm text-ink-2 sm:flex-row sm:items-center sm:justify-between">
          <span>{pageMeta.totalElements} mục</span>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <select
              value={size}
              onChange={(event) => { setSize(Number(event.target.value)); setPage(0); }}
              aria-label="Số dòng mỗi trang"
              className="min-h-9 rounded-md border border-line bg-canvas px-2 text-sm text-ink"
            >
              {[10, 20, 50].map((value) => <option key={value} value={value}>{value} / trang</option>)}
            </select>
            <span>Trang {Math.min(page + 1, pageCount)} / {pageCount}</span>
            <div className="flex gap-1">
              <Button variant="secondary" size="sm" aria-label="Trang trước" disabled={page <= 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>
                <ChevronLeft size={16} />
              </Button>
              <Button variant="secondary" size="sm" aria-label="Trang sau" disabled={page + 1 >= pageMeta.totalPages} onClick={() => setPage((value) => value + 1)}>
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/50 p-4" role="presentation">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-resource-form-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-surface shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 id="admin-resource-form-title" className="text-lg font-semibold text-ink">
                {editing ? `Sửa ${config.title.toLowerCase()}` : `Thêm ${config.title.toLowerCase()}`}
              </h2>
              <button type="button" onClick={() => setFormOpen(false)} aria-label="Đóng" className="rounded-md p-2 text-ink-2 hover:bg-surface-subtle">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={(event) => void submitForm(event)} className="space-y-4 p-5">
              {formError && <Alert variant="danger">{formError}</Alert>}
              <div className="grid gap-4 sm:grid-cols-2">
                {config.fields.map((field) => (
                  <label key={field.key} className={`block space-y-1.5 ${field.type === "textarea" || field.type === "richtext" ? "sm:col-span-2" : ""}`}>
                    <span className="text-sm font-medium text-ink">
                      {field.label}{field.required && <span className="text-danger"> *</span>}
                    </span>
                    {field.type === "textarea" ? (
                      <textarea
                        required={field.required}
                        maxLength={field.maxLength}
                        rows={4}
                        value={form[field.key] ?? ""}
                        onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))}
                        placeholder={field.placeholder}
                        className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-brand"
                      />
                    ) : field.type === "richtext" ? (
                      <div className="admin-rich-text-editor overflow-hidden rounded-md border border-line bg-canvas">
                        <RichTextEditor
                          theme="snow"
                          modules={RICH_TEXT_MODULES}
                          value={form[field.key] ?? ""}
                          onChange={(value) => setForm((current) => ({ ...current, [field.key]: value }))}
                          placeholder="Nhập nội dung bài viết..."
                        />
                      </div>
                    ) : field.type === "category" ? (
                      <div className="space-y-2">
                        <select
                          required={field.required && !newCategoryMode}
                          value={newCategoryMode ? "__new_category__" : form[field.key] ?? ""}
                          onChange={(event) => {
                            if (event.target.value === "__new_category__") {
                              setNewCategoryMode(true);
                              setForm((current) => ({ ...current, [field.key]: "" }));
                              return;
                            }
                            setNewCategoryMode(false);
                            setForm((current) => ({ ...current, [field.key]: event.target.value }));
                          }}
                          className="min-h-11 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-brand"
                        >
                          <option value="">Chọn danh mục</option>
                          {Array.from(new Set([
                            ...categoryOptions,
                            ...(form[field.key] ? [form[field.key]] : []),
                          ])).map((category) => (
                            <option key={category} value={category}>{category}</option>
                          ))}
                          <option value="__new_category__">+ Thêm danh mục mới</option>
                        </select>
                        {newCategoryMode && (
                          <input
                            autoFocus
                            required={field.required}
                            maxLength={field.maxLength}
                            value={form[field.key] ?? ""}
                            onChange={(event) => setForm((current) => ({
                              ...current,
                              [field.key]: event.target.value,
                            }))}
                            placeholder="Nhập tên danh mục mới"
                            className="min-h-11 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-brand"
                          />
                        )}
                        {categoryOptionsError && (
                          <p className="text-xs text-danger">{categoryOptionsError}</p>
                        )}
                      </div>
                    ) : field.type === "image" ? (
                      <div className="space-y-2">
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/gif,image/webp"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) return;
                            const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
                            if (!allowedTypes.includes(file.type)) {
                              event.target.value = "";
                              setFormError("Chỉ chấp nhận ảnh JPEG, PNG, GIF hoặc WEBP.");
                              return;
                            }
                            if (file.size > ADMIN_IMAGE_MAX_SIZE_BYTES) {
                              event.target.value = "";
                              setFormError("Ảnh không được vượt quá 5 MB.");
                              return;
                            }
                            setSelectedFiles((current) => ({ ...current, [field.key]: file }));
                            setFormError("");
                          }}
                          className="min-h-11 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink file:mr-3 file:rounded file:border-0 file:bg-surface-subtle file:px-3 file:py-1"
                        />
                        <p className="text-xs text-ink-2">JPEG, PNG, GIF hoặc WEBP; tối đa 5 MB.</p>
                        {selectedFiles[field.key] ? (
                          <p className="text-xs text-ink-2">Đã chọn: {selectedFiles[field.key].name}</p>
                        ) : form[field.key] ? (
                          <a
                            href={form[field.key]}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-brand underline"
                          >
                            Ảnh hiện tại (chọn file mới để thay thế)
                          </a>
                        ) : null}
                      </div>
                    ) : (
                      <input
                        required={field.required}
                        type={field.type ?? "text"}
                        min={field.type === "number" ? field.min ?? 0 : undefined}
                        maxLength={field.type === "number" ? undefined : field.maxLength}
                        step={field.type === "number" ? 1 : undefined}
                        value={form[field.key] ?? ""}
                        onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))}
                        placeholder={field.placeholder}
                        className="min-h-11 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-brand"
                      />
                    )}
                  </label>
                ))}
              </div>
              <div className="flex justify-end gap-2 border-t border-line pt-4">
                <Button variant="secondary" onClick={() => setFormOpen(false)}>Hủy</Button>
                <Button type="submit" loading={saving}>{editing ? "Lưu thay đổi" : "Tạo mới"}</Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
