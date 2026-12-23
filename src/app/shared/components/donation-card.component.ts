import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-donation-card',
  standalone: true,
  imports: [DatePipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="donation-card card card-interactive">
      <div class="card-top">
        <span class="cat-pill">{{ category }} · {{ dietType }}</span>
        @if (distanceKm !== null && distanceKm !== undefined) {
          <span class="dist-pill">{{ distanceKm }} km</span>
        }
      </div>

      <h3 class="food-title">{{ foodName }}</h3>
      @if (donorName) {
        <p class="donor-name">{{ donorName }}</p>
      }

      <div class="qty-block">
        <div class="qty-row">
          <span class="qty-label">Available</span>
          <strong class="qty-val tabular-nums">{{ remainingQuantity }} {{ unit }}</strong>
        </div>
        @if (totalQuantity && totalQuantity > 0) {
          <div class="qty-bar">
            <div class="qty-fill" [style.width.%]="remainingPercent"></div>
          </div>
        }
      </div>

      <dl class="meta-list">
        @if (address) {
          <div class="meta-item">
            <dt>Location</dt>
            <dd>{{ address }}</dd>
          </div>
        }
        <div class="meta-item">
          <dt>Pickup By</dt>
          <dd>{{ pickupDeadline | date: 'short' }}</dd>
        </div>
        <div class="meta-item">
          <dt>Safe Until</dt>
          <dd class="safety-time">{{ safeUntil | date: 'short' }}</dd>
        </div>
      </dl>

      <div class="card-footer">
        <a [routerLink]="detailRoute" class="btn btn-primary btn-sm full-btn">
          {{ actionLabel }}
        </a>
      </div>
    </article>
  `,
  styles: [`
    .donation-card {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 1.25rem;
    }
    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
    }
    .cat-pill {
      background: var(--fb-light-green);
      color: var(--fb-primary);
      border: 1px solid var(--fb-mint-border);
      font-size: 0.74rem;
      font-weight: 600;
      padding: 0.22rem 0.6rem;
      border-radius: 9999px;
    }
    .dist-pill {
      background: #f1f5f9;
      color: var(--fb-text-secondary);
      font-size: 0.74rem;
      font-weight: 700;
      padding: 0.22rem 0.55rem;
      border-radius: 9999px;
    }
    .food-title {
      margin: 0;
      font-size: 1.08rem;
      font-weight: 700;
    }
    .donor-name {
      margin: -0.4rem 0 0;
      font-size: 0.82rem;
      color: var(--fb-muted);
    }
    .qty-block {
      background: var(--fb-surface-subtle);
      border: 1px solid var(--fb-border);
      border-radius: 8px;
      padding: 0.65rem 0.8rem;
    }
    .qty-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.85rem;
    }
    .qty-label { color: var(--fb-muted); font-weight: 500; }
    .qty-val { color: var(--fb-primary); }
    .qty-bar {
      height: 6px;
      background: #e2e8f0;
      border-radius: 9999px;
      margin-top: 0.45rem;
      overflow: hidden;
    }
    .qty-fill {
      height: 100%;
      background: var(--fb-secondary);
      border-radius: 9999px;
    }
    .meta-list {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      font-size: 0.82rem;
    }
    .meta-item {
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
      dt { color: var(--fb-muted); }
      dd { margin: 0; color: var(--fb-text-secondary); font-weight: 500; text-align: right; }
    }
    .safety-time { color: #b45309 !important; font-weight: 600 !important; }
    .card-footer { margin-top: auto; padding-top: 0.35rem; }
    .full-btn { width: 100%; }
  `]
})
export class DonationCardComponent {
  @Input({ required: true }) foodName = '';
  @Input({ required: true }) category = '';
  @Input({ required: true }) dietType = '';
  @Input({ required: true }) remainingQuantity = 0;
  @Input() totalQuantity: number | null = null;
  @Input({ required: true }) unit = '';
  @Input({ required: true }) pickupDeadline = '';
  @Input({ required: true }) safeUntil = '';
  @Input() donorName: string | null = null;
  @Input() address: string | null = null;
  @Input() distanceKm: number | null = null;
  @Input({ required: true }) detailRoute: string | string[] = '';
  @Input() actionLabel = 'View & Request';

  get remainingPercent(): number {
    if (!this.totalQuantity || this.totalQuantity <= 0) return 100;
    return Math.min(100, Math.max(4, Math.round((this.remainingQuantity / this.totalQuantity) * 100)));
  }
}
