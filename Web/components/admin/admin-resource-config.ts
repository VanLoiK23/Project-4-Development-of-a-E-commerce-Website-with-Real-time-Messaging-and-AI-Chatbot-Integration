export interface AdminResourceField {
  key: string;
  label: string;
  type?: "text" | "number" | "email" | "tel" | "url" | "date" | "textarea" | "richtext" | "image" | "category";
  required?: boolean;
  min?: number;
  maxLength?: number;
  optionsEndpoint?: string;
  placeholder?: string;
}

export interface AdminResourceConfig {
  title: string;
  endpoint: string;
  idField?: string;
  fields: AdminResourceField[];
  columns: Array<{ key: string; label: string }>;
  supportsStatus?: boolean;
}

export const ADMIN_IMAGE_MAX_SIZE_BYTES = 5 * 1024 * 1024;

export const ADMIN_RESOURCE_CONFIGS: Record<string, AdminResourceConfig> = {
  slides: {
    title: "Slide",
    endpoint: "admin/slides",
    idField: "maSlide",
    fields: [{ key: "image", label: "Hình ảnh", type: "image", required: true }],
    columns: [{ key: "image", label: "Hình ảnh" }],
    supportsStatus: true,
  },
  articles: {
    title: "Bài viết",
    endpoint: "admin/articles",
    fields: [
      { key: "title", label: "Tiêu đề", required: true, maxLength: 255 },
      {
        key: "category",
        label: "Danh mục",
        type: "category",
        required: true,
        maxLength: 100,
        optionsEndpoint: "admin/articles/categories",
      },
      { key: "sortDesc", label: "Mô tả ngắn", type: "textarea", required: true },
      { key: "image", label: "Hình ảnh", type: "image", required: true },
      { key: "details", label: "Nội dung", type: "richtext", required: true },
    ],
    columns: [
      { key: "title", label: "Tiêu đề" },
      { key: "category", label: "Danh mục" },
      { key: "sortDesc", label: "Mô tả" },
      { key: "image", label: "Hình ảnh" },
    ],
    supportsStatus: true,
  },
  warehouses: {
    title: "Khu vực kho",
    endpoint: "admin/warehouses",
    fields: [
      { key: "tenKhuVuc", label: "Tên khu vực", required: true, maxLength: 255 },
      { key: "ghiChu", label: "Ghi chú", type: "textarea", maxLength: 255 },
    ],
    columns: [
      { key: "tenKhuVuc", label: "Tên khu vực" },
      { key: "ghiChu", label: "Ghi chú" },
    ],
    supportsStatus: true,
  },
  suppliers: {
    title: "Nhà cung cấp",
    endpoint: "admin/suppliers",
    fields: [
      { key: "tenNhaCungCap", label: "Tên nhà cung cấp", required: true, maxLength: 255 },
      { key: "email", label: "Email", type: "email", required: true, maxLength: 255 },
      { key: "soDienThoai", label: "Số điện thoại", type: "tel", required: true, maxLength: 30 },
      { key: "diaChi", label: "Địa chỉ", type: "textarea", required: true, maxLength: 255 },
    ],
    columns: [
      { key: "tenNhaCungCap", label: "Nhà cung cấp" },
      { key: "email", label: "Email" },
      { key: "soDienThoai", label: "Điện thoại" },
    ],
    supportsStatus: true,
  },
  discounts: {
    title: "Mã giảm giá",
    endpoint: "admin/discounts",
    fields: [
      { key: "code", label: "Mã giảm giá", required: true, maxLength: 255 },
      { key: "discountAmount", label: "Số tiền giảm (VNĐ)", type: "number", min: 1, required: true },
      { key: "numberUsed", label: "Lượt sử dụng còn lại", type: "number", min: 0, required: true },
      { key: "paymentLimit", label: "Giá trị đơn tối thiểu (VNĐ)", type: "number", min: 0, required: true },
      { key: "expirationDate", label: "Ngày hết hạn", type: "date", required: true },
      { key: "description", label: "Mô tả", type: "textarea", required: true, maxLength: 255 },
    ],
    columns: [
      { key: "code", label: "Mã" },
      { key: "discountAmount", label: "Giảm (VNĐ)" },
      { key: "numberUsed", label: "Lượt còn" },
      { key: "expirationDate", label: "Hết hạn" },
    ],
    supportsStatus: true,
  },
  brands: {
    title: "Quản lý thương hiệu",
    endpoint: "admin/attributes/brands",
    idField: "mathuonghieu",
    fields: [
      { key: "tenthuonghieu", label: "Tên thương hiệu", required: true, maxLength: 255 },
      { key: "image", label: "Hình ảnh", type: "image", required: true },
    ],
    columns: [
      { key: "tenthuonghieu", label: "Thương hiệu" },
      { key: "image", label: "Hình ảnh" },
    ],
    supportsStatus: true,
  },
  origins: {
    title: "Xuất xứ",
    endpoint: "admin/attributes/origins",
    fields: [{ key: "tenXuatXu", label: "Tên xuất xứ", required: true, maxLength: 50 }],
    columns: [{ key: "tenXuatXu", label: "Xuất xứ" }],
    supportsStatus: true,
  },
  colors: {
    title: "Màu sắc",
    endpoint: "admin/attributes/colors",
    fields: [{ key: "tenMauSac", label: "Tên màu sắc", required: true, maxLength: 255 }],
    columns: [{ key: "tenMauSac", label: "Màu sắc" }],
    supportsStatus: true,
  },
  ram: {
    title: "RAM",
    endpoint: "admin/attributes/ram",
    fields: [{ key: "kichThuocRam", label: "Dung lượng RAM (GB)", type: "number", min: 1, required: true }],
    columns: [{ key: "kichThuocRam", label: "Dung lượng RAM (GB)" }],
    supportsStatus: true,
  },
  rom: {
    title: "ROM",
    endpoint: "admin/attributes/rom",
    fields: [{ key: "kichThuocRom", label: "Dung lượng ROM (GB)", type: "number", min: 1, required: true }],
    columns: [{ key: "kichThuocRom", label: "Dung lượng ROM (GB)" }],
    supportsStatus: true,
  },
};
