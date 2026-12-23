import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="public-shell">
      <header class="site-header">
        <div class="container header-inner">
          <a routerLink="/" class="brand">
            <span class="brand-mark">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                <path d="M2 17l10 5 10-5"/>
                <path d="M2 12l10 5 10-5"/>
              </svg>
            </span>
            <span>FoodBridge</span>
          </a>

          <nav class="nav-links" aria-label="Primary navigation">
            <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Home</a>
            <a routerLink="/about" routerLinkActive="active">About</a>
            <a routerLink="/how-it-works" routerLinkActive="active">How It Works</a>
            <a routerLink="/contact" routerLinkActive="active">Contact</a>
          </nav>

          <div class="header-actions">
            @if (authService.isAuthenticated()) {
              <a [routerLink]="authService.getDashboardRouteForRole(authService.currentRole())" class="btn btn-primary btn-sm">
                Open Workspace
              </a>
            } @else {
              <a routerLink="/login" class="btn btn-secondary btn-sm">Sign In</a>
              <a routerLink="/register" class="btn btn-primary btn-sm">Get Started</a>
            }
          </div>
        </div>
      </header>

      <main class="public-main page-enter">
        <router-outlet />
      </main>

      <footer class="site-footer">
        <div class="container footer-grid">
          <div class="footer-brand">
            <div class="brand-row">
              <span class="brand-mark-light">FB</span>
              <strong>FoodBridge</strong>
            </div>
            <p>
              Enterprise-grade food rescue coordination connecting hospitality businesses with verified
              community organizations through food-safety policies and atomic allocation.
            </p>
          </div>
          <div class="footer-col">
            <h4>Platform</h4>
            <a routerLink="/">Overview</a>
            <a routerLink="/how-it-works">How It Works</a>
            <a routerLink="/about">About FoodBridge</a>
          </div>
          <div class="footer-col">
            <h4>Access</h4>
            <a routerLink="/register" [queryParams]="{ role: 'donor' }">Donate Food</a>
            <a routerLink="/register" [queryParams]="{ role: 'recipient' }">Find Food (NGOs)</a>
            <a routerLink="/login">Sign In</a>
          </div>
          <div class="footer-col">
            <h4>Support</h4>
            <a routerLink="/contact">Contact Operations</a>
            <span>support&#64;foodbridge.local</span>
          </div>
        </div>
        <div class="container footer-bottom">
          <span>FoodBridge Platform · Built for safe, auditable surplus food rescue.</span>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .public-shell { min-height: 100vh; display: flex; flex-direction: column; }
    .site-header {
      background: rgba(255, 255, 255, 0.9);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--fb-border);
      position: sticky;
      top: 0;
      z-index: 40;
    }
    .header-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      min-height: 70px;
      flex-wrap: wrap;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      text-decoration: none;
      color: var(--fb-primary);
      font-weight: 800;
      font-size: 1.15rem;
      letter-spacing: -0.02em;
    }
    .brand-mark {
      background: var(--fb-primary);
      color: #ffffff;
      width: 34px;
      height: 34px;
      border-radius: 9px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .nav-links {
      display: flex;
      gap: 1.5rem;
      flex-wrap: wrap;
      a {
        text-decoration: none;
        color: var(--fb-muted);
        font-weight: 500;
        font-size: 0.9rem;
        transition: color 0.15s ease;
        &.active, &:hover { color: var(--fb-primary); font-weight: 600; }
      }
    }
    .header-actions { display: flex; gap: 0.55rem; }
    .public-main { flex: 1; }
    .site-footer {
      background: #0b2916;
      color: #dcfce7;
      padding: 3.5rem 0 1.5rem;
      margin-top: 4rem;
    }
    .footer-grid {
      display: grid;
      grid-template-columns: 1.6fr repeat(3, 1fr);
      gap: 2rem;
      padding-bottom: 2.5rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    }
    .brand-row { display: flex; align-items: center; gap: 0.55rem; font-size: 1.1rem; }
    .brand-mark-light {
      background: #ffffff;
      color: var(--fb-primary);
      width: 28px;
      height: 28px;
      border-radius: 7px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 0.78rem;
    }
    .footer-brand p { margin: 0.75rem 0 0; font-size: 0.86rem; color: #bbf7d0; max-width: 340px; }
    .footer-col {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      h4 { margin: 0 0 0.35rem; color: #ffffff; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.05em; }
      a, span { color: #bbf7d0; text-decoration: none; font-size: 0.86rem; }
      a:hover { color: #ffffff; }
    }
    .footer-bottom {
      padding-top: 1.25rem;
      font-size: 0.8rem;
      color: #86efac;
    }
    @media (max-width: 820px) {
      .footer-grid { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 520px) {
      .footer-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class PublicLayoutComponent {
  protected readonly authService = inject(AuthService);
}
