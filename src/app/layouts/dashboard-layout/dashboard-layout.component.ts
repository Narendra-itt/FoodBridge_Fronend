import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { UserRole } from '../../core/models/enums';
import { NotificationBellComponent } from '../../shared/components/notification-bell.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

interface NavLinkItem {
  label: string;
  route: string;
  icon: 'home' | 'box' | 'plus' | 'truck' | 'chart' | 'user' | 'search' | 'inbox' | 'shield' | 'bell' | 'map';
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
            <span class="brand-mark">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                <path d="M2 17l10 5 10-5"/>
                <path d="M2 12l10 5 10-5"/>
              </svg>
            </span>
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
            {{ sidebarCollapsed() ? '»' : '«' }}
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
              <span class="nav-icon" aria-hidden="true">
                @switch (item.icon) {
                  @case ('home') {
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                  }
                  @case ('box') {
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
                  }
                  @case ('plus') {
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
                  }
                  @case ('truck') {
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
                  }
                  @case ('chart') {
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                  }
                  @case ('search') {
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                  }
                  @case ('map') {
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>
                  }
                  @case ('inbox') {
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>
                  }
                  @case ('shield') {
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                  }
                  @case ('bell') {
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                  }
                  @default {
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  }
                }
              </span>
              @if (!sidebarCollapsed()) {
                <span>{{ item.label }}</span>
              }
            </a>
          }
        </nav>

        <div class="sidebar-footer">
          <div class="user-card">
            <div class="avatar">{{ userInitials() }}</div>
            @if (!sidebarCollapsed()) {
              <div class="user-summary">
                <strong>{{ authService.currentUserName() }}</strong>
                <span>{{ roleLabel() }}</span>
              </div>
            }
          </div>
          @if (!sidebarCollapsed() && authService.isPendingVerification()) {
            <app-status-badge label="Pending Verification" tone="amber" />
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
      width: 264px;
      background: #ffffff;
      border-right: 1px solid var(--fb-border);
      display: flex;
      flex-direction: column;
      padding: 1.25rem 0.9rem;
      flex-shrink: 0;
      transition: width 0.22s var(--fb-ease);
    }
    .dash-shell.collapsed .sidebar { width: 78px; align-items: center; }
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
      letter-spacing: -0.02em;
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
      font-size: 0.9rem;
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
      gap: 0.25rem;
      flex: 1;
      width: 100%;
      a {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        text-decoration: none;
        color: var(--fb-text-secondary);
        font-weight: 500;
        padding: 0.62rem 0.82rem;
        border-radius: 9px;
        font-size: 0.875rem;
        transition: background-color 0.14s ease, color 0.14s ease;
        &:hover { background: #f1f5f9; color: var(--fb-text); }
        &.active {
          background: var(--fb-light-green);
          color: var(--fb-primary);
          font-weight: 700;
        }
      }
    }
    .nav-icon { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .sidebar-footer {
      border-top: 1px solid var(--fb-border);
      padding-top: 1rem;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 0.7rem;
    }
    .user-card { display: flex; align-items: center; gap: 0.65rem; }
    .avatar {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      background: var(--fb-light-green);
      border: 1px solid var(--fb-mint-border);
      color: var(--fb-primary);
      font-weight: 800;
      font-size: 0.78rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .user-summary {
      display: flex;
      flex-direction: column;
      min-width: 0;
      strong { font-size: 0.84rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      span { color: var(--fb-muted); font-size: 0.75rem; }
    }
    .logout-btn { width: 100%; }
    .dash-content { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .topbar {
      background: rgba(255, 255, 255, 0.88);
      backdrop-filter: blur(10px);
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
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--fb-primary);
      background: var(--fb-light-green);
      border: 1px solid var(--fb-mint-border);
      padding: 0.3rem 0.75rem;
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

  protected readonly userInitials = computed(() => {
    const name = this.authService.currentUserName().trim();
    if (!name) return 'FB';
    const parts = name.split(/\s+/);
    return parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();
  });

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
          { label: 'Nearby Map', route: '/map', icon: 'map' },
          { label: 'Analytics & Reports', route: '/donor/reports', icon: 'chart' },
          { label: 'Complaints', route: '/complaints', icon: 'shield' },
          { label: 'Donor Profile', route: '/donor/profile', icon: 'user' },
          { label: 'Notifications', route: '/notifications', icon: 'bell' }
        ];
      case UserRole.RecipientOrganization:
        return [
          { label: 'Dashboard', route: '/recipient/dashboard', icon: 'home' },
          { label: 'Explore Donations', route: '/recipient/explore', icon: 'search' },
          { label: 'Nearby Map', route: '/map', icon: 'map' },
          { label: 'My Requests', route: '/recipient/requests', icon: 'inbox' },
          { label: 'Upcoming Pickups', route: '/recipient/pickups', icon: 'truck' },
          { label: 'Analytics & Reports', route: '/recipient/reports', icon: 'chart' },
          { label: 'Complaints', route: '/complaints', icon: 'shield' },
          { label: 'Organization Profile', route: '/recipient/profile', icon: 'user' },
          { label: 'Notifications', route: '/notifications', icon: 'bell' }
        ];
      case UserRole.Admin:
        return [
          { label: 'Admin Overview', route: '/admin/dashboard', icon: 'home' },
          { label: 'Verification Queue', route: '/admin/verifications', icon: 'shield' },
          { label: 'Account Controls', route: '/admin/users', icon: 'user' },
          { label: 'Operations & Audit', route: '/admin/operations', icon: 'box' },
          { label: 'Nearby Map', route: '/map', icon: 'map' },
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
