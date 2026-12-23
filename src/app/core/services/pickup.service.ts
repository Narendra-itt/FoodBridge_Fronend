import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';
import {
  ConfirmHandoverPayload,
  PickupOutcome,
  ReportDiscrepancyPayload,
  ReportNoShowPayload
} from '../models/donation.models';
import { unwrapApiResponse } from './api-http.helpers';

@Injectable({ providedIn: 'root' })
export class PickupService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  confirmDonor(requestId: string, payload: ConfirmHandoverPayload): Observable<PickupOutcome> {
    return this.http
      .post<ApiResponse<PickupOutcome>>(`${this.apiBaseUrl}/requests/${requestId}/pickup/confirm-donor`, payload)
      .pipe(map(unwrapApiResponse));
  }

  confirmRecipient(requestId: string, payload: ConfirmHandoverPayload): Observable<PickupOutcome> {
    return this.http
      .post<ApiResponse<PickupOutcome>>(`${this.apiBaseUrl}/requests/${requestId}/pickup/confirm-recipient`, payload)
      .pipe(map(unwrapApiResponse));
  }

  reportNoShow(requestId: string, payload?: ReportNoShowPayload): Observable<PickupOutcome> {
    return this.http
      .post<ApiResponse<PickupOutcome>>(`${this.apiBaseUrl}/requests/${requestId}/pickup/no-show`, payload ?? {})
      .pipe(map(unwrapApiResponse));
  }

  reportDiscrepancy(requestId: string, payload: ReportDiscrepancyPayload): Observable<PickupOutcome> {
    return this.http
      .post<ApiResponse<PickupOutcome>>(`${this.apiBaseUrl}/requests/${requestId}/pickup/discrepancy`, payload)
      .pipe(map(unwrapApiResponse));
  }
}
