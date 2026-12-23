import { ChangeDetectionStrategy, Component } from '@angular/core';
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

        <div class="hero-visual" aria-hidden="true">
          <div class="visual-card">
            <svg viewBox="0 0 400 280" fill="none" xmlns="http://www.w3.org/2000/svg" class="hero-svg">
              <rect width="400" height="280" rx="16" fill="#F0FDF4"/>
              <rect x="28" y="28" width="160" height="96" rx="12" fill="#FFFFFF" stroke="#BBF7D0" stroke-width="1.5"/>
              <circle cx="54" cy="56" r="12" fill="#DCFCE7"/>
              <path d="M49 56l3 3 7-7" stroke="#14532D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <rect x="76" y="48" width="88" height="8" rx="4" fill="#14532D"/>
              <rect x="76" y="64" width="60" height="6" rx="3" fill="#86EFAC"/>
              <rect x="42" y="88" width="132" height="18" rx="6" fill="#F0FDF4"/>
              <rect x="42" y="88" width="92" height="18" rx="6" fill="#22C55E"/>

              <path d="M196 76 C230 76, 210 140, 240 140" stroke="#16A34A" stroke-width="2.5" stroke-dasharray="5 4"/>

              <rect x="212" y="136" width="160" height="112" rx="12" fill="#FFFFFF" stroke="#BBF7D0" stroke-width="1.5"/>
              <rect x="228" y="154" width="70" height="18" rx="9" fill="#DCFCE7"/>
              <rect x="228" y="182" width="126" height="9" rx="4.5" fill="#0F172A"/>
              <rect x="228" y="198" width="96" height="7" rx="3.5" fill="#64748B"/>
              <rect x="228" y="218" width="126" height="16" rx="6" fill="#14532D"/>

              <circle cx="96" cy="204" r="42" fill="#DCFCE7"/>
              <path d="M82 204l10 10 18-20" stroke="#14532D" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        </div>
      </div>
    </section>

    <section class="container section">
      <div class="section-head">
        <span class="section-tag">Workflow</span>
        <h2>How FoodBridge Works</h2>
        <p>Four structured steps from surplus listing to verified community handover.</p>
      </div>
      <div class="steps-grid">
        <article class="card card-interactive">
          <span class="step-num">01</span>
          <h3>Verify &amp; Onboard</h3>
          <p>Donors and recipient organizations register and pass administrator verification before trading.</p>
        </article>
        <article class="card card-interactive">
          <span class="step-num">02</span>
          <h3>Publish with Safety Limits</h3>
          <p>Donors enter food details and preparation time; safe consumption deadlines are enforced automatically.</p>
        </article>
        <article class="card card-interactive">
          <span class="step-num">03</span>
          <h3>Smart Match &amp; Reserve</h3>
          <p>Verified NGOs discover nearby donations, view match scores, and reserve quantities atomically.</p>
        </article>
        <article class="card card-interactive">
          <span class="step-num">04</span>
          <h3>Confirm &amp; Measure Impact</h3>
          <p>Dual handover confirmation records actual rescued quantities for transparent reporting.</p>
        </article>
      </div>
    </section>

    <section class="container section">
      <div class="section-head">
        <span class="section-tag">Architecture</span>
        <h2>Built for Real-World Food Safety &amp; Reliability</h2>
      </div>
      <div class="benefits-grid">
        <div class="card">
          <h3>Atomic Quantity Allocation</h3>
          <p>Optimistic concurrency and database transactions prevent over-allocation when multiple NGOs request simultaneously.</p>
        </div>
        <div class="card">
          <h3>Explainable Smart Matching</h3>
          <p>Rule-based scoring ranks eligible organizations by distance, capacity, capability, and pickup window.</p>
        </div>
        <div class="card">
          <h3>Auditable Impact Records</h3>
          <p>Append-only audit trails and verified handover confirmations keep all impact metrics grounded in real data.</p>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .hero {
      background: linear-gradient(180deg, #f0fdf4 0%, #f7f9f7 100%);
      border-bottom: 1px solid var(--fb-border);
      padding: 4.5rem 0 4rem;
    }
    .hero-grid {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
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
    h1 {
      font-size: clamp(2rem, 4vw, 2.95rem);
      line-height: 1.12;
      margin: 0 0 1.15rem;
    }
    .hero-copy p {
      font-size: 1.05rem;
      color: var(--fb-text-secondary);
      margin: 0 0 1.75rem;
      max-width: 580px;
    }
    .hero-cta { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.5rem; }
    .trust-row {
      display: flex;
      flex-wrap: wrap;
      gap: 1.1rem;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--fb-primary);
    }
    .visual-card {
      background: #ffffff;
      border: 1px solid var(--fb-border);
      border-radius: 18px;
      padding: 1rem;
      box-shadow: var(--fb-shadow-lg);
    }
    .hero-svg { width: 100%; height: auto; display: block; border-radius: 12px; }
    .section { padding: 3.75rem 1.5rem 0; }
    .section-head { margin-bottom: 1.75rem; }
    .section-tag {
      font-size: 0.76rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--fb-secondary);
    }
    .section-head h2 { margin: 0.35rem 0 0.35rem; font-size: 1.65rem; }
    .section-head p { margin: 0; color: var(--fb-muted); }
    .steps-grid, .benefits-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1.25rem;
    }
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
      .hero-grid { grid-template-columns: 1fr; }
      .hero { padding: 3rem 0; }
    }
  `]
})
export class LandingComponent {}
