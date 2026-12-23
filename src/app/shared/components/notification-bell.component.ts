import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [DatePipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bell-wrapper">
      <button
        type="button"
        class="bell-btn"
        (click)="toggleDropdown()"
        aria-label="Toggle notifications"
        [attr.aria-expanded]="dropdownOpen()"
      >
        <span class="bell-icon" aria-hidden="true">🔔</span>
        @if (notificationService.unreadCount() > 0) {
          <span class="count-pill">{{ notificationService.unreadCount() }}</span>
        }
      </button>

      @if (dropdownOpen()) {
        <div class="dropdown" role="region" aria-label="Recent notifications">
          <div class="dropdown-header">
            <strong>Notifications</strong>
            <a routerLink="/notifications" (click)="dropdownOpen.set(false)">View all</a>
          </div>
          <div class="dropdown-body">
            @for (item of notificationService.notifications().slice(0, 5); track item.notificationId) {
              <div class="notif-item" [class.unread]="!item.isRead">
                <p class="notif-msg">{{ item.message }}</p>
                <div class="notif-meta">
                  <span>{{ item.createdAt | date: 'short' }}</span>
                  @if (!item.isRead) {
                    <button type="button" class="mark-btn" (click)="markRead(item.notificationId)">
                      Mark read
                    </button>
                  }
                </div>
              </div>
            } @empty {
              <p class="empty-notif">No notifications yet.</p>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .bell-wrapper { position: relative; }
    .bell-btn {
      position: relative;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 8px;
      padding: 0.45rem 0.65rem;
      cursor: pointer;
    }
    .count-pill {
      position: absolute;
      top: -6px;
      right: -6px;
      background: #dc2626;
      color: #ffffff;
      border-radius: 9999px;
      font-size: 0.7rem;
      font-weight: 700;
      padding: 0.1rem 0.4rem;
    }
    .dropdown {
      position: absolute;
      right: 0;
      top: calc(100% + 0.5rem);
      width: 320px;
      max-width: 90vw;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      box-shadow: 0 12px 24px rgba(15, 23, 42, 0.12);
      z-index: 50;
      overflow: hidden;
    }
    .dropdown-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem 1rem;
      border-bottom: 1px solid #e2e8f0;
      font-size: 0.9rem;
    }
    .dropdown-header a { color: #1b5e20; text-decoration: none; font-weight: 600; }
    .dropdown-body { max-height: 300px; overflow-y: auto; }
    .notif-item { padding: 0.75rem 1rem; border-bottom: 1px solid #f1f5f9; font-size: 0.85rem; }
    .notif-item.unread { background: #f0fdf4; }
    .notif-msg { margin: 0 0 0.35rem; color: #1e293b; }
    .notif-meta { display: flex; justify-content: space-between; align-items: center; color: #64748b; font-size: 0.75rem; }
    .mark-btn { background: none; border: none; color: #1b5e20; font-weight: 600; cursor: pointer; padding: 0; }
    .empty-notif { padding: 1.25rem; text-align: center; color: #64748b; margin: 0; font-size: 0.85rem; }
  `]
})
export class NotificationBellComponent implements OnInit {
  protected readonly notificationService = inject(NotificationService);
  protected readonly dropdownOpen = signal(false);

  ngOnInit(): void {
    this.notificationService.loadNotifications(1, 10).subscribe({ error: () => void 0 });
  }

  toggleDropdown(): void {
    this.dropdownOpen.update((open) => !open);
  }

  markRead(notificationId: string): void {
    this.notificationService.markAsRead(notificationId).subscribe();
  }
}
