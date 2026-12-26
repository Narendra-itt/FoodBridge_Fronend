import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResult } from '../models/api.models';
import {
  CreateDonationRequest,
  Donation,
  NearbyDonation,
  NearbyDonor,
  NearbyRecipient,
  UpdateDonationRequest
} from '../models/donation.models';
import { buildQueryParams, unwrapApiResponse } from './api-http.helpers';

@Injectable({ providedIn: 'root' })
export class DonationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/donations`;

  create(payload: CreateDonationRequest): Observable<Donation> {
    return this.http.post<ApiResponse<Donation>>(this.baseUrl, payload).pipe(map(unwrapApiResponse));
  }

  getById(donationId: string): Observable<Donation> {
    return this.http.get<ApiResponse<Donation>>(`${this.baseUrl}/${donationId}`).pipe(map(unwrapApiResponse));
  }

  getMine(pageNumber = 1, pageSize = 20): Observable<PagedResult<Donation>> {
    const params = buildQueryParams({ pageNumber, pageSize });
    return this.http
      .get<ApiResponse<PagedResult<Donation>>>(`${this.baseUrl}/mine`, { params })
      .pipe(map(unwrapApiResponse));
  }

  update(donationId: string, payload: UpdateDonationRequest): Observable<Donation> {
    return this.http
      .put<ApiResponse<Donation>>(`${this.baseUrl}/${donationId}`, payload)
      .pipe(map(unwrapApiResponse));
  }

  publish(donationId: string): Observable<Donation> {
    return this.http
      .post<ApiResponse<Donation>>(`${this.baseUrl}/${donationId}/publish`, {})
      .pipe(map(unwrapApiResponse));
  }

  pause(donationId: string): Observable<Donation> {
    return this.http
      .post<ApiResponse<Donation>>(`${this.baseUrl}/${donationId}/pause`, {})
      .pipe(map(unwrapApiResponse));
  }

  resume(donationId: string): Observable<Donation> {
    return this.http
      .post<ApiResponse<Donation>>(`${this.baseUrl}/${donationId}/resume`, {})
      .pipe(map(unwrapApiResponse));
  }

  close(donationId: string): Observable<Donation> {
    return this.http
      .post<ApiResponse<Donation>>(`${this.baseUrl}/${donationId}/close`, {})
      .pipe(map(unwrapApiResponse));
  }

  cancel(donationId: string): Observable<Donation> {
    return this.http
      .post<ApiResponse<Donation>>(`${this.baseUrl}/${donationId}/cancel`, {})
      .pipe(map(unwrapApiResponse));
  }

  deleteDraft(donationId: string): Observable<void> {
    return this.http
      .delete<ApiResponse<unknown>>(`${this.baseUrl}/${donationId}`)
      .pipe(map(() => void 0));
  }

  getNearbyDonations(query: {
    latitude: number;
    longitude: number;
    radiusKm?: number;
    category?: string;
    dietType?: string;
    minQuantity?: number | null;
    maxDeadline?: string | null;
    sortBy?: string;
    pageNumber?: number;
    pageSize?: number;
  }): Observable<PagedResult<NearbyDonation>> {
    const params = buildQueryParams(query);
    return this.http
      .get<ApiResponse<PagedResult<NearbyDonation>>>(`${this.baseUrl}/nearby`, { params })
      .pipe(map(unwrapApiResponse));
  }

  getNearbyDonors(query: {
    latitude: number;
    longitude: number;
    radiusKm?: number;
    pageNumber?: number;
    pageSize?: number;
  }): Observable<PagedResult<NearbyDonor>> {
    const params = buildQueryParams(query);
    return this.http
      .get<ApiResponse<PagedResult<NearbyDonor>>>(`${environment.apiBaseUrl}/donors/nearby`, { params })
      .pipe(map(unwrapApiResponse));
  }

  getNearbyRecipients(query: {
    donationId?: string;
    latitude?: number;
    longitude?: number;
    radiusKm?: number;
    pageNumber?: number;
    pageSize?: number;
  }): Observable<PagedResult<NearbyRecipient>> {
    const params = buildQueryParams(query);
    return this.http
      .get<ApiResponse<PagedResult<NearbyRecipient>>>(`${environment.apiBaseUrl}/recipients/nearby`, { params })
      .pipe(map(unwrapApiResponse));
  }
}
