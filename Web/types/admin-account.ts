export type AdminAccountRole = "ADMIN" | "CUSTOMER";

export type AdminAccountStatus = "ACTIVE" | "LOCKED";

export type AdminAccountSort = "newest" | "oldest" | "name_asc" | "name_desc";

export interface UserResponse {
  id: number;
  name: string;
  username: string;
  phone: string | null;
  email: string;
  ngaySinh: string | null;
  gender: string | null;
  role: AdminAccountRole;
  status: AdminAccountStatus;
  timeCreateAcc: string | null;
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
  ngaySinh?: string | null;
  gender?: string | null;
  password?: string | null;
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
