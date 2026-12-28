import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="eyebrow">Surplus Food Rescue Platform</span>
          <h1>Move surplus food safely from kitchens to communities in minutes.</h1>
          <p>
            FoodBridge connects restaurants, hotels, caterers, and bakeries with verified NGOs and shelters.
            Every listing enforces food-safety holding windows, atomic reservations, and verified handover tracking.
          </p>
          <div class="hero-cta">
            <a routerLink="/register" [queryParams]="{ role: 'donor' }" class="btn btn-primary">
              Donate Food
            </a>
            <a routerLink="/register" [queryParams]="{ role: 'recipient' }" class="btn btn-outline">
              Find Food (NGOs)
            </a>
          </div>
          <div class="trust-row">
            <span>? Admin-verified organizations</span>
            <span>? Policy-enforced safety windows</span>
            <span>? Zero over-allocation</span>
          </div>
        </div>

        <div class="hero-preview" aria-label="FoodBridge workflow preview">
          <div class="preview-window">
            <div class="preview-bar">
              <span class="dot"></span><span class="dot"></span><span class="dot"></span>
              <span class="preview-title">Live Surplus Coordination</span>
            </div>
            <div class="preview-body">
              <div class="preview-card">
                <div class="pc-top">
                  <span class="pc-badge">PreparedMeals · Vegetarian</span>
                  <span class="pc-match">Match 94/100</span>
                </div>
                <h3>Prepared Rice &amp; Curry Trays</h3>
                <p class="pc-meta">Green Bistro · 2.4 km away</p>
                <div class="pc-progress">
                  <div class="pc-row"><span>Remaining</span><strong>25 / 40 meals</strong></div>
                  <div class="pc-track"><div class="pc-fill"></div></div>
                </div>
                <div class="pc-footer">
                  <span class="pc-safe">Safe holding window enforced</span>
                  <span class="pc-action">Atomic Reserve ?</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="container section">
      <div class="section-head">
        <span class="section-tag">Role Workspaces</span>
        <h2>Built for Every Part of the Rescue Chain</h2>
        <p>Select a role to preview how FoodBridge structures daily operations.</p>
      </div>

      <div class="pill-tabs" role="tablist" aria-label="Role workspaces">
        <button type="button" class="pill-tab" [class.active]="activeRole() === 'donor'" (click)="activeRole.set('donor')">Food Donors</button>
        <button type="button" class="pill-tab" [class.active]="activeRole() === 'recipient'" (click)="activeRole.set('recipient')">Recipient NGOs</button>
        <button type="button" class="pill-tab" [class.active]="activeRole() === 'admin'" (click)="activeRole.set('admin')">Administrators</button>
      </div>

      <div class="card role-spotlight">
        @if (activeRole() === 'donor') {
          <div class="spotlight-grid">
            <div>
              <h3>Publish Surplus in Seconds</h3>
              <p>Create listings with preparation time, pickup windows, and photos. Food-safety deadlines are calculated automatically from category policies.</p>
            </div>
            <div class="spotlight-points">
              <div>? Accept, partially accept, or decline requests</div>
              <div>? View smart-matched recipient scores &amp; waitlist</div>
              <div>? Track actual rescued quantities &amp; completion rate</div>
            </div>
          </div>
        } @else if (activeRole() === 'recipient') {
          <div class="spotlight-grid">
            <div>
              <h3>Discover Nearby Food Before Expiry</h3>
              <p>Filter verified listings by distance, dietary type, category, and deadline. Join waitlists automatically when listings are fully allocated.</p>
            </div>
            <div class="spotlight-points">
              <div>? Atomic reservations with zero double-booking</div>
              <div>? Clear pickup &amp; food-safety countdowns</div>
              <div>? Dual handover confirmation for accurate records</div>
            </div>
          </div>
        } @else {
          <div class="spotlight-grid">
            <div>
              <h3>Verify, Monitor &amp; Audit Platform Trust</h3>
              <p>Review donor and NGO verification applications, manage account suspensions, and inspect platform-wide rescued-food analytics.</p>
            </div>
            <div class="spotlight-points">
              <div>? Approval &amp; rejection with required reasons</div>
              <div>? Append-only audit logs for critical actions</div>
              <div>? Configurable impact estimation factors</div>
            </div>
          </div>
        }
      </div>
    </section>

    <section class="container section">
      <div class="section-head">
        <span class="section-tag">Workflow</span>
        <h2>How FoodBridge Works</h2>
      </div>
      <div class="steps-grid">
        <article class="card card-interactive">
          <span class="step-num">01</span>
          <h3>Verify &amp; Onboard</h3>
          <p>Donors and recipient organizations register and pass administrator verification before trading.</p>
        </article>
        <article class="card card-interactive">
          <span class="step-num">02</span>
          <h3>Publish Safely</h3>
          <p>Donors enter food details and preparation time; safe consumption deadlines are enforced automatically.</p>
        </article>
        <article class="card card-interactive">
          <span class="step-num">03</span>
          <h3>Smart Match &amp; Reserve</h3>
          <p>Verified NGOs discover nearby donations, view match scores, and reserve quantities atomically.</p>
        </article>
        <article class="card card-interactive">
          <span class="step-num">04</span>
          <h3>Confirm Handover</h3>
          <p>Dual handover confirmation records actual rescued quantities for transparent impact reporting.</p>
        </article>
      </div>
    </section>
  `,
  styles: [`
    .hero {
      background: radial-gradient(circle at top right, #dcfce7 0%, #f0fdf4 40%, #f7f9f7 100%);
      border-bottom: 1px solid var(--fb-border);
      padding: 4.5rem 0 4rem;
    }
    .hero-grid {
      display: grid;
      grid-template-columns: 1.1fr 0.9fr;
      gap: 2.5rem;
      align-items: center;
    }
    .eyebrow {
      display: inline-block;
      background: #dcfce7;
      color: var(--fb-primary);
      border: 1px solid var(--fb-mint-border);
      font-weight: 700;
      font-size: 0.78rem;
      padding: 0.28rem 0.75rem;
      border-radius: 9999px;
      margin-bottom: 1.1rem;
    }
    h1 { font-size: clamp(2rem, 4vw, 2.9rem); line-height: 1.12; margin: 0 0 1.15rem; }
    .hero-copy p { font-size: 1.03rem; color: var(--fb-text-secondary); margin: 0 0 1.75rem; max-width: 560px; }
    .hero-cta { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.5rem; }
    .trust-row { display: flex; flex-wrap: wrap; gap: 1.1rem; font-size: 0.82rem; font-weight: 600; color: var(--fb-primary); }
    .preview-window {
      background: #ffffff;
      border: 1px solid var(--fb-border);
      border-radius: 16px;
      box-shadow: var(--fb-shadow-lg);
      overflow: hidden;
    }
    .preview-bar {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.75rem 1rem;
      background: #f8fafc;
      border-bottom: 1px solid var(--fb-border);
      .dot { width: 9px; height: 9px; border-radius: 50%; background: #cbd5e1; }
      .preview-title { margin-left: 0.5rem; font-size: 0.76rem; font-weight: 600; color: var(--fb-muted); }
    }
    .preview-body { padding: 1.25rem; background: #f8faf9; }
    .preview-card {
      background: #ffffff;
      border: 1px solid var(--fb-border);
      border-radius: 12px;
      padding: 1.15rem;
      h3 { margin: 0.65rem 0 0.2rem; font-size: 1.05rem; }
    }
    .pc-top { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
    .pc-badge { background: var(--fb-light-green); color: var(--fb-primary); font-size: 0.72rem; font-weight: 700; padding: 0.2rem 0.55rem; border-radius: 9999px; }
    .pc-match { background: #dbeafe; color: #1e40af; font-size: 0.72rem; font-weight: 700; padding: 0.2rem 0.55rem; border-radius: 9999px; }
    .pc-meta { margin: 0 0 0.85rem; font-size: 0.82rem; color: var(--fb-muted); }
    .pc-progress { background: #f8fafc; border: 1px solid var(--fb-border); border-radius: 8px; padding: 0.65rem 0.75rem; margin-bottom: 0.85rem; }
    .pc-row { display: flex; justify-content: space-between; font-size: 0.82rem; margin-bottom: 0.4rem; }
    .pc-track { height: 6px; background: #e2e8f0; border-radius: 9999px; overflow: hidden; }
    .pc-fill { width: 62%; height: 100%; background: var(--fb-secondary); border-radius: 9999px; }
    .pc-footer { display: flex; justify-content: space-between; align-items: center; font-size: 0.78rem; }
    .pc-safe { color: #b45309; font-weight: 600; }
    .pc-action { color: var(--fb-primary); font-weight: 700; }
    .section { padding: 3.75rem 1.5rem 0; }
    .section-head { margin-bottom: 1.5rem; }
    .section-tag { font-size: 0.76rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--fb-secondary); }
    .section-head h2 { margin: 0.35rem 0 0.35rem; font-size: 1.65rem; }
    .section-head p { margin: 0; color: var(--fb-muted); }
    .spotlight-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 1.5rem; align-items: center; }
    .spotlight-points { display: flex; flex-direction: column; gap: 0.6rem; font-size: 0.9rem; font-weight: 600; color: var(--fb-primary); }
    .steps-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 1.25rem; }
    .step-num {
      display: inline-block;
      font-size: 0.78rem;
      font-weight: 800;
      color: var(--fb-primary);
      background: var(--fb-light-green);
      border: 1px solid var(--fb-mint-border);
      padding: 0.25rem 0.6rem;
      border-radius: 7px;
      margin-bottom: 0.85rem;
    }
    .card h3 { margin: 0 0 0.45rem; font-size: 1.05rem; }
    .card p { margin: 0; color: var(--fb-muted); font-size: 0.9rem; }
    @media (max-width: 880px) {
      .hero-grid, .spotlight-grid { grid-template-columns: 1fr; }
      .hero { padding: 3rem 0; }
    }
  `]
})
export class LandingComponent {
  protected readonly activeRole = signal<'donor' | 'recipient' | 'admin'>('donor');
}
