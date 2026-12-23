import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { UserRole } from '../../core/models/enums';
import { NotificationBellComponent } from '../../shared/components/notification-bell.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

interface NavLinkItem {
  label: string;
  route: string;
  icon: 'home' | 'box' | 'plus' | 'truck' | 'chart' | 'user' | 'search' | 'inbox' | 'shield' | 'bell';
}

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NotificationBellComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dash-shell" [class.collapsed]="sidebarCollapsed()">
      <aside class="sidebar" [class.open]="mobileMenuOpen()">
        <div class="sidebar-top">
          <a routerLink="/" class="brand">
            <span class="brand-mark">FB</span>
            @if (!sidebarCollapsed()) {
              <span class="brand-name">FoodBridge</span>
            }
          </a>
          <button
            type="button"
            class="collapse-btn"
            (click)="sidebarCollapsed.set(!sidebarCollapsed())"
            [attr.aria-label]="sidebarCollapsed() ? 'Expand sidebar' : 'Collapse sidebar'"
          >
            {{ sidebarCollapsed() ? '?' : '?' }}
          </button>
          <button type="button" class="close-mobile" (click)="mobileMenuOpen.set(false)" aria-label="Close navigation">
            ×
          </button>
        </div>

        <nav class="side-nav" aria-label="Workspace navigation">
          @for (item of navLinks(); track item.route) {
            <a
              [routerLink]="item.route"
              routerLinkActive="active"
              (click)="mobileMenuOpen.set(false)"
              [title]="item.label"
            >
              <span class="nav-dot" aria-hidden="true"></span>
              @if (!sidebarCollapsed()) {
                <span>{{ item.label }}</span>
              }
            </a>
          }
        </nav>

        <div class="sidebar-footer">
          @if (!sidebarCollapsed()) {
            <div class="user-summary">
              <strong>{{ authService.currentUserName() }}</strong>
              <span>{{ roleLabel() }}</span>
              @if (authService.isPendingVerification()) {
                <app-status-badge label="Pending Verification" tone="amber" />
              }
            </div>
          }
          <button type="button" class="btn btn-secondary btn-sm logout-btn" (click)="logout()">
            {{ sidebarCollapsed() ? 'Exit' : 'Sign Out' }}
          </button>
        </div>
      </aside>

      <div class="dash-content">
        <header class="topbar">
          <div class="topbar-left">
            <button
              type="button"
              class="menu-toggle"
              (click)="mobileMenuOpen.set(true)"
              aria-label="Open navigation"
            >
              ?
            </button>
            <span class="workspace-pill">{{ roleLabel() }} Workspace</span>
          </div>

          <div class="topbar-right">
            <app-notification-bell />
          </div>
        </header>

        <main class="main-area page-enter">
          @if (authService.isPendingVerification()) {
            <div class="verification-notice" role="status">
              <strong>Pending Verification:</strong> An administrator must verify your profile before you can publish or request donations.
            </div>
          }
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    .dash-shell { min-height: 100vh; display: flex; background: var(--fb-bg); }
    .sidebar {
      width: 256px;
      background: #ffffff;
      border-right: 1px solid var(--fb-border);
      display: flex;
      flex-direction: column;
      padding: 1.25rem 0.9rem;
      flex-shrink: 0;
      transition: width 0.22s var(--fb-ease);
    }
    .dash-shell.collapsed .sidebar {
      width: 78px;
      align-items: center;
    }
    .sidebar-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 100%;
      margin-bottom: 1.5rem;
      gap: 0.4rem;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      text-decoration: none;
      color: var(--fb-primary);
      font-weight: 800;
      font-size: 1.1rem;
    }
    .brand-mark {
      background: var(--fb-primary);
      color: #ffffff;
      width: 32px;
      height: 32px;
      border-radius: 9px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.8rem;
      flex-shrink: 0;
    }
    .collapse-btn {
      background: #f8fafc;
      border: 1px solid var(--fb-border);
      border-radius: 7px;
      width: 28px;
      height: 28px;
      cursor: pointer;
      color: var(--fb-muted);
      font-size: 0.85rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      &:hover { color: var(--fb-primary); background: var(--fb-light-green); }
    }
    .close-mobile, .menu-toggle {
      display: none;
      background: #ffffff;
      border: 1px solid var(--fb-border);
      border-radius: 8px;
      padding: 0.35rem 0.65rem;
      font-size: 1.15rem;
      cursor: pointer;
    }
    .side-nav {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      flex: 1;
      width: 100%;
      a {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        text-decoration: none;
        color: var(--fb-text-secondary);
        font-weight: 500;
        padding: 0.6rem 0.85rem;
        border-radius: 8px;
        font-size: 0.88rem;
        transition: background-color 0.14s ease, color 0.14s ease;
        &:hover { background: #f1f5f9; color: var(--fb-text); }
        &.active {
          background: var(--fb-light-green);
          color: var(--fb-primary);
          font-weight: 700;
          .nav-dot { background: var(--fb-primary); transform: scale(1.25); }
        }
      }
    }
    .nav-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #cbd5e1;
      flex-shrink: 0;
      transition: transform 0.15s ease, background-color 0.15s ease;
    }
    .sidebar-footer {
      border-top: 1px solid var(--fb-border);
      padding-top: 1rem;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .user-summary {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      font-size: 0.84rem;
      span { color: var(--fb-muted); font-size: 0.78rem; }
    }
    .logout-btn { width: 100%; }
    .dash-content { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .topbar {
      background: rgba(255, 255, 255, 0.85);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--fb-border);
      padding: 0.75rem 1.5rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .topbar-left { display: flex; align-items: center; gap: 0.75rem; }
    .workspace-pill {
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--fb-primary);
      background: var(--fb-light-green);
      border: 1px solid var(--fb-mint-border);
      padding: 0.28rem 0.7rem;
      border-radius: 9999px;
    }
    .topbar-right { display: flex; align-items: center; gap: 1rem; }
    .main-area { padding: 1.75rem 1.5rem; max-width: 1260px; width: 100%; margin: 0 auto; }
    .verification-notice {
      background: #fffbeb;
      border: 1px solid #fde68a;
      color: #92400e;
      padding: 0.85rem 1rem;
      border-radius: 10px;
      margin-bottom: 1.25rem;
      font-size: 0.88rem;
    }

    @media (max-width: 900px) {
      .collapse-btn { display: none; }
      .sidebar {
        position: fixed;
        inset: 0 auto 0 0;
        z-index: 60;
        transform: translateX(-100%);
        transition: transform 0.22s var(--fb-ease);
        &.open { transform: translateX(0); }
      }
      .close-mobile, .menu-toggle { display: inline-flex; }
      .main-area { padding: 1.25rem 1rem; }
    }
  `]
})
export class DashboardLayoutComponent {
  protected readonly authService = inject(AuthService);
  protected readonly mobileMenuOpen = signal(false);
  protected readonly sidebarCollapsed = signal(false);

  protected readonly roleLabel = computed(() =>
    this.authService.currentRole() !== null
      ? StatusBadgeComponent.forRole(this.authService.currentRole()!)
      : 'Member'
  );

  protected readonly navLinks = computed<NavLinkItem[]>(() => {
    switch (this.authService.currentRole()) {
      case UserRole.Donor:
        return [
          { label: 'Dashboard', route: '/donor/dashboard', icon: 'home' },
          { label: 'My Donations', route: '/donor/donations', icon: 'box' },
          { label: 'Create Donation', route: '/donor/donations/new', icon: 'plus' },
          { label: 'Pickup Management', route: '/donor/pickups', icon: 'truck' },
          { label: 'Analytics & Reports', route: '/donor/reports', icon: 'chart' },
          { label: 'Donor Profile', route: '/donor/profile', icon: 'user' },
          { label: 'Notifications', route: '/notifications', icon: 'bell' }
        ];
      case UserRole.RecipientOrganization:
        return [
          { label: 'Dashboard', route: '/recipient/dashboard', icon: 'home' },
          { label: 'Explore Donations', route: '/recipient/explore', icon: 'search' },
          { label: 'My Requests', route: '/recipient/requests', icon: 'inbox' },
          { label: 'Upcoming Pickups', route: '/recipient/pickups', icon: 'truck' },
          { label: 'Analytics & Reports', route: '/recipient/reports', icon: 'chart' },
          { label: 'Organization Profile', route: '/recipient/profile', icon: 'user' },
          { label: 'Notifications', route: '/notifications', icon: 'bell' }
        ];
      case UserRole.Admin:
        return [
          { label: 'Admin Overview', route: '/admin/dashboard', icon: 'home' },
          { label: 'Verification Queue', route: '/admin/verifications', icon: 'shield' },
          { label: 'Account Controls', route: '/admin/users', icon: 'user' },
          { label: 'Analytics & Reports', route: '/admin/reports', icon: 'chart' },
          { label: 'Notifications', route: '/notifications', icon: 'bell' }
        ];
      default:
        return [{ label: 'Notifications', route: '/notifications', icon: 'bell' }];
    }
  });

  logout(): void {
    this.authService.logout(true).subscribe();
  }
}
