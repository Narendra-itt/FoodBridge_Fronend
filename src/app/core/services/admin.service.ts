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
import { AccountStatus, DonationStatus, UserRole } from '../models/enums';
import { buildQueryParams, unwrapApiResponse } from './api-http.helpers';

export interface AdminUserItem {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDonationItem {
  donationId: string;
  donorId: string;
  donorBusinessName: string;
  foodName: string;
  category: string;
  dietType: string;
  quantity: number;
  unit: string;
  status: DonationStatus;
  pickupDeadline: string;
  safeUntil: string;
}

export interface AuditLogItem {
  auditLogId: string;
  actorUserId?: string | null;
  entityType: string;
  entityId: string;
  action: string;
  beforeJson?: string | null;
  afterJson?: string | null;
  createdAt: string;
}

export interface FoodSafetyPolicyItem {
  policyId: string;
  foodCategory: string;
  maxHoldingHours: number;
  effectiveFrom: string;
  isActive: boolean;
}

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

  getUsers(query: { role?: string; status?: string; pageNumber?: number; pageSize?: number } = {}): Observable<PagedResult<AdminUserItem>> {
    const params = buildQueryParams(query);
    return this.http
      .get<ApiResponse<PagedResult<AdminUserItem>>>(`${this.baseUrl}/users`, { params })
      .pipe(map(unwrapApiResponse));
  }

  getDonations(query: { status?: string; pageNumber?: number; pageSize?: number } = {}): Observable<PagedResult<AdminDonationItem>> {
    const params = buildQueryParams(query);
    return this.http
      .get<ApiResponse<PagedResult<AdminDonationItem>>>(`${this.baseUrl}/donations`, { params })
      .pipe(map(unwrapApiResponse));
  }

  getAuditLogs(query: { entityType?: string; pageNumber?: number; pageSize?: number } = {}): Observable<PagedResult<AuditLogItem>> {
    const params = buildQueryParams(query);
    return this.http
      .get<ApiResponse<PagedResult<AuditLogItem>>>(`${this.baseUrl}/audit-logs`, { params })
      .pipe(map(unwrapApiResponse));
  }

  getFoodSafetyPolicies(): Observable<FoodSafetyPolicyItem[]> {
    return this.http
      .get<ApiResponse<FoodSafetyPolicyItem[]>>(`${this.baseUrl}/food-safety-policies`)
      .pipe(map(unwrapApiResponse));
  }

  updateFoodSafetyPolicy(policyId: string, maxHoldingHours: number, isActive: boolean): Observable<FoodSafetyPolicyItem> {
    return this.http
      .put<ApiResponse<FoodSafetyPolicyItem>>(`${this.baseUrl}/food-safety-policies/${policyId}`, {
        maxHoldingHours,
        isActive
      })
      .pipe(map(unwrapApiResponse));
  }
}