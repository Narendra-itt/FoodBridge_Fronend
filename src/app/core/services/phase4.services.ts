import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResult } from '../models/api.models';
import {
  AdminAnalytics,
  DonationImage,
  DonorAnalytics,
  MatchedDonation,
  MatchedRecipient,
  MatchingRecommendation,
  RecipientAnalytics,
  WaitlistEntry
} from '../models/phase4.models';
import { buildQueryParams, unwrapApiResponse } from './api-http.helpers';

@Injectable({ providedIn: 'root' })
export class MatchingService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/matching`;

  getMatchedRecipients(donationId: string, pageNumber = 1, pageSize = 20): Observable<PagedResult<MatchedRecipient>> {
    const params = buildQueryParams({ pageNumber, pageSize });
    return this.http
      .get<ApiResponse<PagedResult<MatchedRecipient>>>(`${this.baseUrl}/donations/${donationId}/recipients`, { params })
      .pipe(map(unwrapApiResponse));
  }

  getMatchedDonations(recipientId: string, pageNumber = 1, pageSize = 20): Observable<PagedResult<MatchedDonation>> {
    const params = buildQueryParams({ pageNumber, pageSize });
    return this.http
      .get<ApiResponse<PagedResult<MatchedDonation>>>(`${this.baseUrl}/recipients/${recipientId}/donations`, { params })
      .pipe(map(unwrapApiResponse));
  }

  getRecommendations(pageNumber = 1, pageSize = 10): Observable<PagedResult<MatchingRecommendation>> {
    const params = buildQueryParams({ pageNumber, pageSize });
    return this.http
      .get<ApiResponse<PagedResult<MatchingRecommendation>>>(`${this.baseUrl}/recommendations`, { params })
      .pipe(map(unwrapApiResponse));
  }
}

@Injectable({ providedIn: 'root' })
export class WaitlistService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/donations`;

  join(donationId: string, requestedQuantity: number): Observable<WaitlistEntry> {
    return this.http
      .post<ApiResponse<WaitlistEntry>>(`${this.baseUrl}/${donationId}/waitlist`, { requestedQuantity })
      .pipe(map(unwrapApiResponse));
  }

  leave(donationId: string): Observable<void> {
    return this.http
      .delete<ApiResponse<unknown>>(`${this.baseUrl}/${donationId}/waitlist/me`)
      .pipe(map(() => void 0));
  }

  getMyEntry(donationId: string): Observable<WaitlistEntry> {
    return this.http
      .get<ApiResponse<WaitlistEntry>>(`${this.baseUrl}/${donationId}/waitlist/me`)
      .pipe(map(unwrapApiResponse));
  }

  getForDonation(donationId: string, pageNumber = 1, pageSize = 20): Observable<PagedResult<WaitlistEntry>> {
    const params = buildQueryParams({ pageNumber, pageSize });
    return this.http
      .get<ApiResponse<PagedResult<WaitlistEntry>>>(`${this.baseUrl}/${donationId}/waitlist`, { params })
      .pipe(map(unwrapApiResponse));
  }
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/analytics`;

  getDonorAnalytics(from?: string | null, to?: string | null): Observable<DonorAnalytics> {
    const params = buildQueryParams({ from, to });
    return this.http.get<ApiResponse<DonorAnalytics>>(`${this.baseUrl}/donor`, { params }).pipe(map(unwrapApiResponse));
  }

  getRecipientAnalytics(from?: string | null, to?: string | null): Observable<RecipientAnalytics> {
    const params = buildQueryParams({ from, to });
    return this.http
      .get<ApiResponse<RecipientAnalytics>>(`${this.baseUrl}/recipient`, { params })
      .pipe(map(unwrapApiResponse));
  }

  getAdminAnalytics(from?: string | null, to?: string | null): Observable<AdminAnalytics> {
    const params = buildQueryParams({ from, to });
    return this.http.get<ApiResponse<AdminAnalytics>>(`${this.baseUrl}/admin`, { params }).pipe(map(unwrapApiResponse));
  }
}

@Injectable({ providedIn: 'root' })
export class DonationImageService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/donations`;

  upload(donationId: string, file: File): Observable<DonationImage> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http
      .post<ApiResponse<DonationImage>>(`${this.baseUrl}/${donationId}/images`, formData)
      .pipe(map(unwrapApiResponse));
  }

  getForDonation(donationId: string): Observable<DonationImage[]> {
    return this.http
      .get<ApiResponse<DonationImage[]>>(`${this.baseUrl}/${donationId}/images`)
      .pipe(map(unwrapApiResponse));
  }

  delete(imageId: string): Observable<void> {
    return this.http
      .delete<ApiResponse<unknown>>(`${this.baseUrl}/images/${imageId}`)
      .pipe(map(() => void 0));
  }
}
