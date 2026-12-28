import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResult } from '../models/api.models';
import { buildQueryParams, unwrapApiResponse } from './api-http.helpers';

export interface ComplaintItem {
  complaintId: string;
  requestId: string;
  raisedByUserId: string;
  raisedByName: string;
  category: string;
  description: string;
  status: string;
  resolution?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
}

export interface FeedbackItem {
  feedbackId: string;
  requestId: string;
  reviewerUserId: string;
  reviewerName: string;
  revieweeUserId: string;
  rating: number;
  comment?: string | null;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class ComplaintFeedbackService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  submitComplaint(payload: { requestId: string; category: string; description: string }): Observable<ComplaintItem> {
    return this.http
      .post<ApiResponse<ComplaintItem>>(`${this.apiBaseUrl}/complaints`, payload)
      .pipe(map(unwrapApiResponse));
  }

  getMyComplaints(pageNumber = 1, pageSize = 20): Observable<PagedResult<ComplaintItem>> {
    const params = buildQueryParams({ pageNumber, pageSize });
    return this.http
      .get<ApiResponse<PagedResult<ComplaintItem>>>(`${this.apiBaseUrl}/complaints/mine`, { params })
      .pipe(map(unwrapApiResponse));
  }

  getAdminComplaints(status?: string, pageNumber = 1, pageSize = 20): Observable<PagedResult<ComplaintItem>> {
    const params = buildQueryParams({ status, pageNumber, pageSize });
    return this.http
      .get<ApiResponse<PagedResult<ComplaintItem>>>(`${this.apiBaseUrl}/admin/complaints`, { params })
      .pipe(map(unwrapApiResponse));
  }

  resolveComplaint(complaintId: string, resolution: string, dismiss = false): Observable<ComplaintItem> {
    return this.http
      .post<ApiResponse<ComplaintItem>>(`${this.apiBaseUrl}/admin/complaints/${complaintId}/resolve`, {
        resolution,
        dismiss
      })
      .pipe(map(unwrapApiResponse));
  }

  submitFeedback(requestId: string, rating: number, comment?: string | null): Observable<FeedbackItem> {
    return this.http
      .post<ApiResponse<FeedbackItem>>(`${this.apiBaseUrl}/requests/${requestId}/feedback`, {
        rating,
        comment: comment || null
      })
      .pipe(map(unwrapApiResponse));
  }

  getFeedbackForRequest(requestId: string): Observable<FeedbackItem[]> {
    return this.http
      .get<ApiResponse<FeedbackItem[]>>(`${this.apiBaseUrl}/requests/${requestId}/feedback`)
      .pipe(map(unwrapApiResponse));
  }
}