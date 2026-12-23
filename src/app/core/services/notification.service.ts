import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResult } from '../models/api.models';
import { NotificationItem } from '../models/donation.models';
import { buildQueryParams, unwrapApiResponse } from './api-http.helpers';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/notifications`;

  private readonly itemsSignal = signal<NotificationItem[]>([]);
  readonly notifications = this.itemsSignal.asReadonly();
  readonly unreadCount = computed(() => this.itemsSignal().filter((n) => !n.isRead).length);

  loadNotifications(pageNumber = 1, pageSize = 20): Observable<PagedResult<NotificationItem>> {
    const params = buildQueryParams({ pageNumber, pageSize });
    return this.http
      .get<ApiResponse<PagedResult<NotificationItem>>>(this.baseUrl, { params })
      .pipe(
        map(unwrapApiResponse),
        tap((result) => this.itemsSignal.set(result.items))
      );
  }

  markAsRead(notificationId: string): Observable<void> {
    return this.http
      .post<ApiResponse<unknown>>(`${this.baseUrl}/${notificationId}/read`, {})
      .pipe(
        map(() => void 0),
        tap(() => {
          this.itemsSignal.update((list) =>
            list.map((n) => (n.notificationId === notificationId ? { ...n, isRead: true } : n))
          );
        })
      );
  }
}
