import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-contact-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page-wrap">
      <div class="card contact-card">
        <h1>Contact FoodBridge</h1>
        <p>For onboarding support, verification inquiries, or operational assistance, reach out to our team.</p>
        <div class="contact-grid">
          <div class="info-box">
            <strong>Operations Email</strong>
            <span>support&#64;foodbridge.local</span>
          </div>
          <div class="info-box">
            <strong>Verification Desk</strong>
            <span>Monday – Saturday, 09:00 – 18:00</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-wrap { padding: 3rem 1.5rem; }
    .contact-card { max-width: 760px; margin: 0 auto; }
    h1 { margin-top: 0; }
    p { color: var(--fb-muted); }
    .contact-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin-top: 1.5rem; }
    .info-box {
      background: var(--fb-surface-subtle);
      border: 1px solid var(--fb-border);
      border-radius: 10px;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      strong { font-size: 0.85rem; color: var(--fb-primary); }
      span { font-size: 0.92rem; color: var(--fb-text); }
    }
  `]
})
export class ContactComponent {}
