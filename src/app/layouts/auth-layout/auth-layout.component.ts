import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-page">
      <div class="auth-container">
        <aside class="brand-panel">
          <a routerLink="/" class="brand">
            <span class="brand-mark">FB</span>
            <span>FoodBridge</span>
          </a>

          <div class="brand-copy">
            <h1>Rescue surplus food with confidence.</h1>
            <p>
              Coordinate time-safe food donations between hospitality providers and verified community
              organizations with full traceability.
            </p>
          </div>

          <ul class="highlights">
            <li>
              <strong>For Food Donors</strong>
              <span>Publish surplus meals with policy-enforced food-safety windows.</span>
            </li>
            <li>
              <strong>For Recipient NGOs</strong>
              <span>Discover nearby listings and reserve quantities atomically.</span>
            </li>
            <li>
              <strong>For Administrators</strong>
              <span>Verify organizations, monitor pickups, and audit impact.</span>
            </li>
          </ul>
        </aside>

        <main class="form-panel">
          <div class="mobile-brand">
            <a routerLink="/" class="brand-dark">
              <span class="brand-mark-dark">FB</span>
              <span>FoodBridge</span>
            </a>
          </div>
          <div class="form-wrap">
            <router-outlet />
          </div>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      background: #f1f5f2;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem 1rem;
    }
    .auth-container {
      width: 100%;
      max-width: 1040px;
      background: #ffffff;
      border-radius: 18px;
      box-shadow: 0 20px 45px rgba(15, 23, 42, 0.08);
      border: 1px solid var(--fb-border);
      display: grid;
      grid-template-columns: 0.9fr 1.1fr;
      overflow: hidden;
    }
    .brand-panel {
      background: linear-gradient(160deg, #144a18 0%, #1b5e20 60%, #2e7d32 100%);
      color: #ffffff;
      padding: 2.5rem 2.25rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 2rem;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.65rem;
      text-decoration: none;
      color: #ffffff;
      font-weight: 800;
      font-size: 1.25rem;
    }
    .brand-mark {
      background: #ffffff;
      color: var(--fb-primary);
      width: 34px;
      height: 34px;
      border-radius: 9px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      font-weight: 800;
    }
    .brand-copy h1 {
      margin: 0 0 0.75rem;
      font-size: 1.75rem;
      line-height: 1.2;
    }
    .brand-copy p {
      margin: 0;
      color: #dcfce7;
      font-size: 0.94rem;
      line-height: 1.55;
    }
    .highlights {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 1rem;

      li {
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
        padding-left: 0.9rem;
        border-left: 2px solid rgba(255, 255, 255, 0.35);
      }
      strong { font-size: 0.9rem; }
      span { font-size: 0.82rem; color: #bbf7d0; }
    }
    .form-panel {
      padding: 2.5rem 2.25rem;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .mobile-brand { display: none; margin-bottom: 1.25rem; }
    .brand-dark {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      text-decoration: none;
      color: var(--fb-primary);
      font-weight: 800;
      font-size: 1.15rem;
    }
    .brand-mark-dark {
      background: var(--fb-primary);
      color: #ffffff;
      width: 30px;
      height: 30px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.8rem;
    }
    .form-wrap { width: 100%; }

    @media (max-width: 860px) {
      .auth-container { grid-template-columns: 1fr; }
      .brand-panel { display: none; }
      .mobile-brand { display: block; }
      .form-panel { padding: 1.75rem 1.25rem; }
    }
  `]
})
export class AuthLayoutComponent {}
