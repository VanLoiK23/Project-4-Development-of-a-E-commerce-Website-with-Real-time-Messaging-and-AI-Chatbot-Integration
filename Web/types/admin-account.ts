/**
 * TypeScript contracts for Admin Account / Customer management.
 * Synchronized with Backend:
 * - com.thuongmaidientu.api.admin.AccountController
 * - com.thuongmaidientu.dto.request.AccountFilter
 * - com.thuongmaidientu.dto.request.UserRequest
 * - com.thuongmaidientu.dto.response.UserResponse
 * - org.springframework.data.web.PagedModel
 */

export type AdminAccountRole = "ADMIN" | "CUSTOMER";

export type AdminAccountStatus = "ACTIVE" | "LOCKED";

export type AdminAccountSort = "newest" | "oldest" | "name_asc" | "name_desc";

export interface UserResponse {
  id: number;
  name: string;
  username: string;
  phone: string | null;
  email: string;
  /** Formatted by backend Jackson as "dd/MM/yyyy" */
  ngaySinh: string | null;
  gender: string | null;
  role: AdminAccountRole;
  status: AdminAccountStatus;
  /** Formatted by backend Jackson as "dd/MM/yyyy HH:mm" */
  timeCreateAcc: string | null;
  /** Formatted by backend Jackson as "dd/MM/yyyy HH:mm" */
  deletedAt: string | null;
}

export interface AccountFilterParams {
  keyword?: string;
  status?: AdminAccountStatus | "";
  sort?: AdminAccountSort;
  page?: number;
  size?: number;
}

export interface UserRequestPayload {
  id?: number;
  name: string;
  username: string;
  email: string;
  phone?: string | null;
  /** ISO date "yyyy-MM-dd" expected by Spring Date deserialization */
  ngaySinh?: string | null;
  gender?: string | null;
  password: string;
}

export interface PagedModelMetadata {
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

export interface SpringPagedModel<T> {
  content: T[];
  page: PagedModelMetadata;
}

export interface AdminAccountMessageResponse {
  message: string;
}
