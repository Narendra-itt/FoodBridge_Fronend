export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  message?: string | null;
  errors?: Record<string, string[]>;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}
