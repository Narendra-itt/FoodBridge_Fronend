import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AccountStatusChange,
  PendingVerification,
  RejectVerificationRequest
} from '../models/account.models';
import { ApiResponse, PagedResult } from '../models/api.models';
import { buildQueryParams, unwrapApiResponse } from './api-http.helpers';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/admin`;

  getPendingVerifications(pageNumber = 1, pageSize = 20): Observable<PagedResult<PendingVerification>> {
    const params = buildQueryParams({ pageNumber, pageSize });
    return this.http
      .get<ApiResponse<PagedResult<PendingVerification>>>(`${this.baseUrl}/verifications/pending`, { params })
      .pipe(map(unwrapApiResponse));
  }

  approveVerification(profileId: string): Observable<void> {
    return this.http
      .post<ApiResponse<unknown>>(`${this.baseUrl}/verifications/${profileId}/approve`, {})
      .pipe(map(() => void 0));
  }

  rejectVerification(profileId: string, payload: RejectVerificationRequest): Observable<void> {
    return this.http
      .post<ApiResponse<unknown>>(`${this.baseUrl}/verifications/${profileId}/reject`, payload)
      .pipe(map(() => void 0));
  }

  suspendUser(userId: string): Observable<AccountStatusChange> {
    return this.http
      .post<ApiResponse<AccountStatusChange>>(`${this.baseUrl}/users/${userId}/suspend`, {})
      .pipe(map(unwrapApiResponse));
  }

  reactivateUser(userId: string): Observable<AccountStatusChange> {
    return this.http
      .post<ApiResponse<AccountStatusChange>>(`${this.baseUrl}/users/${userId}/reactivate`, {})
      .pipe(map(unwrapApiResponse));
  }
}
