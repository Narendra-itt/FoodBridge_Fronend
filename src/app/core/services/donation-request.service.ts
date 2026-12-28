import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResult } from '../models/api.models';
import {
  AcceptDonationRequestPayload,
  AdjustDonationRequestPayload,
  DeclineDonationRequestPayload,
  DonationRequestItem,
  SubmitDonationRequestPayload
} from '../models/donation.models';
import { buildQueryParams, unwrapApiResponse } from './api-http.helpers';

@Injectable({ providedIn: 'root' })
export class DonationRequestService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  submit(donationId: string, payload: SubmitDonationRequestPayload): Observable<DonationRequestItem> {
    return this.http
      .post<ApiResponse<DonationRequestItem>>(`${this.apiBaseUrl}/donations/${donationId}/requests`, payload)
      .pipe(map(unwrapApiResponse));
  }

  getMyRequests(pageNumber = 1, pageSize = 20): Observable<PagedResult<DonationRequestItem>> {
    const params = buildQueryParams({ pageNumber, pageSize });
    return this.http
      .get<ApiResponse<PagedResult<DonationRequestItem>>>(`${this.apiBaseUrl}/requests/mine`, { params })
      .pipe(map(unwrapApiResponse));
  }

  getForDonation(donationId: string, pageNumber = 1, pageSize = 20): Observable<PagedResult<DonationRequestItem>> {
    const params = buildQueryParams({ pageNumber, pageSize });
    return this.http
      .get<ApiResponse<PagedResult<DonationRequestItem>>>(`${this.apiBaseUrl}/donations/${donationId}/requests`, {
        params
      })
      .pipe(map(unwrapApiResponse));
  }

  accept(requestId: string, payload?: AcceptDonationRequestPayload): Observable<DonationRequestItem> {
    return this.http
      .post<ApiResponse<DonationRequestItem>>(`${this.apiBaseUrl}/requests/${requestId}/accept`, payload ?? {})
      .pipe(map(unwrapApiResponse));
  }

  adjust(requestId: string, payload: AdjustDonationRequestPayload): Observable<DonationRequestItem> {
    return this.http
      .post<ApiResponse<DonationRequestItem>>(`${this.apiBaseUrl}/requests/${requestId}/adjust`, payload)
      .pipe(map(unwrapApiResponse));
  }

  confirmAdjustment(requestId: string): Observable<DonationRequestItem> {
    return this.http
      .post<ApiResponse<DonationRequestItem>>(`${this.apiBaseUrl}/requests/${requestId}/confirm-adjustment`, {})
      .pipe(map(unwrapApiResponse));
  }

  decline(requestId: string, payload?: DeclineDonationRequestPayload): Observable<DonationRequestItem> {
    return this.http
      .post<ApiResponse<DonationRequestItem>>(`${this.apiBaseUrl}/requests/${requestId}/decline`, payload ?? {})
      .pipe(map(unwrapApiResponse));
  }

  cancel(requestId: string): Observable<DonationRequestItem> {
    return this.http
      .post<ApiResponse<DonationRequestItem>>(`${this.apiBaseUrl}/requests/${requestId}/cancel`, {})
      .pipe(map(unwrapApiResponse));
  }
}
