import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { NotificationService } from '../../core/services/notification.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [DatePipe, AlertBannerComponent, EmptyStateComponent, LoadingSpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Notifications</h1>
        <p>Stay informed about verifications, donation requests, and pickup handovers.</p>
      </div>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />

    @if (loading()) {
      <app-loading-spinner message="Loading notifications..." />
    } @else if (notificationService.notifications().length === 0) {
      <app-empty-state title="No notifications" description="You are all caught up." />
    } @else {
      <div class="notif-list">
        @for (item of notificationService.notifications(); track item.notificationId) {
          <div class="card notif-row" [class.unread]="!item.isRead">
            <div>
              <p class="msg">{{ item.message }}</p>
              <span class="time">{{ item.createdAt | date: 'medium' }}</span>
            </div>
            @if (!item.isRead) {
              <button type="button" class="btn btn-outline btn-sm" (click)="markRead(item.notificationId)">
                Mark Read
              </button>
            } @else {
              <span class="read-label">Read</span>
            }
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .notif-list { display: flex; flex-direction: column; gap: 0.75rem; }
    .notif-row { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
    .notif-row.unread { border-left: 4px solid var(--fb-primary); background: #f0fdf4; }
    .msg { margin: 0 0 0.25rem; font-weight: 500; }
    .time { font-size: 0.8rem; color: var(--fb-muted); }
    .read-label { font-size: 0.82rem; color: var(--fb-muted); }
  `]
})
export class NotificationsPageComponent implements OnInit {
  protected readonly notificationService = inject(NotificationService);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.notificationService.loadNotifications(1, 50).subscribe({
      next: () => this.loading.set(false),
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load notifications.');
        this.loading.set(false);
      }
    });
  }

  markRead(notificationId: string): void {
    this.notificationService.markAsRead(notificationId).subscribe();
  }
}
