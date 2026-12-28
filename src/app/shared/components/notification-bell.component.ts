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
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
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
              <p class="empty-notif">You are all caught up.</p>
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
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 38px;
      height: 38px;
      background: #ffffff;
      color: var(--fb-text-secondary);
      border: 1px solid var(--fb-border);
      border-radius: 10px;
      cursor: pointer;
      transition: all 0.15s ease;
      &:hover { background: var(--fb-light-green); color: var(--fb-primary); border-color: var(--fb-mint-border); }
    }
    .count-pill {
      position: absolute;
      top: -5px;
      right: -5px;
      background: #dc2626;
      color: #ffffff;
      border: 2px solid #ffffff;
      border-radius: 9999px;
      font-size: 0.68rem;
      font-weight: 700;
      min-width: 18px;
      height: 18px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0 0.3rem;
    }
    .dropdown {
      position: absolute;
      right: 0;
      top: calc(100% + 0.55rem);
      width: 340px;
      max-width: 90vw;
      background: #ffffff;
      border: 1px solid var(--fb-border);
      border-radius: 14px;
      box-shadow: var(--fb-shadow-lg);
      z-index: 50;
      overflow: hidden;
      animation: dropIn 0.16s var(--fb-ease) both;
    }
    @keyframes dropIn {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .dropdown-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.85rem 1rem;
      border-bottom: 1px solid var(--fb-border);
      font-size: 0.88rem;
      a { color: var(--fb-primary); text-decoration: none; font-weight: 600; font-size: 0.82rem; }
    }
    .dropdown-body { max-height: 320px; overflow-y: auto; }
    .notif-item { padding: 0.8rem 1rem; border-bottom: 1px solid #f1f5f9; font-size: 0.84rem; }
    .notif-item.unread { background: var(--fb-light-green); }
    .notif-msg { margin: 0 0 0.35rem; color: var(--fb-text); line-height: 1.4; }
    .notif-meta { display: flex; justify-content: space-between; align-items: center; color: var(--fb-muted); font-size: 0.74rem; }
    .mark-btn { background: none; border: none; color: var(--fb-primary); font-weight: 600; cursor: pointer; padding: 0; }
    .empty-notif { padding: 1.5rem; text-align: center; color: var(--fb-muted); margin: 0; font-size: 0.85rem; }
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
