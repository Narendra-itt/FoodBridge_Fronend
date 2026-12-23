import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-skeleton-loader',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="skeleton-grid" aria-busy="true" aria-label="Loading content">
      @for (item of placeholders; track item) {
        <div class="skeleton-card">
          <div class="skel skel-title"></div>
          <div class="skel skel-line"></div>
          <div class="skel skel-line short"></div>
        </div>
      }
    </div>
  `,
  styles: [`
    .skeleton-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1rem;
    }
    .skeleton-card {
      background: #ffffff;
      border: 1px solid var(--fb-border);
      border-radius: var(--fb-radius);
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .skel {
      background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
      background-size: 200% 100%;
      animation: shimmer 1.35s infinite linear;
      border-radius: 6px;
    }
    .skel-title { height: 18px; width: 55%; }
    .skel-line { height: 13px; width: 92%; }
    .skel-line.short { width: 65%; }
    @keyframes shimmer {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
  `]
})
export class SkeletonLoaderComponent {
  @Input() count = 3;

  get placeholders(): number[] {
    return Array.from({ length: this.count }, (_, i) => i);
  }
}
