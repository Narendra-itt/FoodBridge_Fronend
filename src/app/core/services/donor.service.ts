import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateDonorProfileRequest,
  DonorProfile,
  UpdateDonorProfileRequest
} from '../models/account.models';
import { ApiResponse } from '../models/api.models';
import { unwrapApiResponse } from './api-http.helpers';

@Injectable({ providedIn: 'root' })
export class DonorService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/donors`;

  createProfile(payload: CreateDonorProfileRequest): Observable<DonorProfile> {
    return this.http.post<ApiResponse<DonorProfile>>(this.baseUrl, payload).pipe(map(unwrapApiResponse));
  }

  getMyProfile(): Observable<DonorProfile> {
    return this.http.get<ApiResponse<DonorProfile>>(`${this.baseUrl}/me`).pipe(map(unwrapApiResponse));
  }

  updateMyProfile(payload: UpdateDonorProfileRequest): Observable<DonorProfile> {
    return this.http.put<ApiResponse<DonorProfile>>(`${this.baseUrl}/me`, payload).pipe(map(unwrapApiResponse));
  }
}
