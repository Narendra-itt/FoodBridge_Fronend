import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResult } from '../models/api.models';
import { DonationHistoryItem, ImpactReport } from '../models/donation.models';
import { buildQueryParams, unwrapApiResponse } from './api-http.helpers';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/reports`;

  getDonationHistory(query: {
    from?: string | null;
    to?: string | null;
    pageNumber?: number;
    pageSize?: number;
  } = {}): Observable<PagedResult<DonationHistoryItem>> {
    const params = buildQueryParams(query);
    return this.http
      .get<ApiResponse<PagedResult<DonationHistoryItem>>>(`${this.baseUrl}/donations`, { params })
      .pipe(map(unwrapApiResponse));
  }

  getImpactReport(query: { from?: string | null; to?: string | null } = {}): Observable<ImpactReport> {
    const params = buildQueryParams(query);
    return this.http
      .get<ApiResponse<ImpactReport>>(`${this.baseUrl}/impact`, { params })
      .pipe(map(unwrapApiResponse));
  }

  exportDonationsCsv(query: { from?: string | null; to?: string | null } = {}): Observable<Blob> {
    const params = buildQueryParams(query);
    return this.http.get(`${this.baseUrl}/donations/export`, { params, responseType: 'blob' });
  }

  exportImpactCsv(query: { from?: string | null; to?: string | null } = {}): Observable<Blob> {
    const params = buildQueryParams(query);
    return this.http.get(`${this.baseUrl}/impact/export`, { params, responseType: 'blob' });
  }
}
