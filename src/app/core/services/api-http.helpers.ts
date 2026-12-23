import { HttpParams } from '@angular/common/http';
import { ApiResponse } from '../models/api.models';

export function unwrapApiResponse<T>(res: ApiResponse<T>): T {
  if (!res.success) {
    throw new Error(res.message ?? 'API request failed.');
  }
  return res.data as T;
}

export function buildQueryParams(params: Record<string, string | number | boolean | null | undefined>): HttpParams {
  let httpParams = new HttpParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== '') {
      httpParams = httpParams.set(key, String(value));
    }
  }
  return httpParams;
}
