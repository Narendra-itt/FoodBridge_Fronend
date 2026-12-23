import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UpdateUserProfileRequest, UserProfile } from '../models/account.models';
import { ApiResponse } from '../models/api.models';
import { unwrapApiResponse } from './api-http.helpers';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/users`;

  getMe(): Observable<UserProfile> {
    return this.http.get<ApiResponse<UserProfile>>(`${this.baseUrl}/me`).pipe(map(unwrapApiResponse));
  }

  updateMe(payload: UpdateUserProfileRequest): Observable<UserProfile> {
    return this.http.put<ApiResponse<UserProfile>>(`${this.baseUrl}/me`, payload).pipe(map(unwrapApiResponse));
  }
}
