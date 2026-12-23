import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateRecipientProfileRequest,
  RecipientProfile,
  UpdateRecipientProfileRequest
} from '../models/account.models';
import { ApiResponse } from '../models/api.models';
import { unwrapApiResponse } from './api-http.helpers';

@Injectable({ providedIn: 'root' })
export class RecipientService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/recipients`;

  createProfile(payload: CreateRecipientProfileRequest): Observable<RecipientProfile> {
    return this.http.post<ApiResponse<RecipientProfile>>(this.baseUrl, payload).pipe(map(unwrapApiResponse));
  }

  getMyProfile(): Observable<RecipientProfile> {
    return this.http.get<ApiResponse<RecipientProfile>>(`${this.baseUrl}/me`).pipe(map(unwrapApiResponse));
  }

  updateMyProfile(payload: UpdateRecipientProfileRequest): Observable<RecipientProfile> {
    return this.http.put<ApiResponse<RecipientProfile>>(`${this.baseUrl}/me`, payload).pipe(map(unwrapApiResponse));
  }
}
