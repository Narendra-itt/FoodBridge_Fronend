import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-metric-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="metric-card">
      <div class="metric-top">
        <span class="metric-label">{{ label }}</span>
        <span class="metric-dot" [class]="'dot-' + tone" aria-hidden="true"></span>
      </div>
      <div class="metric-value tabular-nums">{{ value }}</div>
      @if (hint) {
        <div class="metric-hint">{{ hint }}</div>
      }
    </article>
  `,
  styles: [`
    .metric-card {
      background: var(--fb-surface);
      border: 1px solid var(--fb-border);
      border-radius: var(--fb-radius);
      padding: 1.25rem 1.35rem;
      box-shadow: var(--fb-shadow-sm);
      transition: transform 0.18s var(--fb-ease), box-shadow 0.18s var(--fb-ease), border-color 0.18s ease;
    }
    .metric-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--fb-shadow);
      border-color: #cbd5e1;
    }
    .metric-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.55rem;
    }
    .metric-label {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--fb-muted);
    }
    .metric-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
    }
    .dot-green { background: #16a34a; box-shadow: 0 0 0 4px #dcfce7; }
    .dot-amber { background: #d97706; box-shadow: 0 0 0 4px #fef3c7; }
    .dot-blue { background: #2563eb; box-shadow: 0 0 0 4px #dbeafe; }
    .dot-red { background: #dc2626; box-shadow: 0 0 0 4px #fee2e2; }
    .metric-value {
      font-size: 1.85rem;
      font-weight: 800;
      color: var(--fb-primary);
      line-height: 1.15;
    }
    .metric-hint {
      margin-top: 0.45rem;
      font-size: 0.78rem;
      color: var(--fb-muted);
    }
  `]
})
export class MetricCardComponent {
  @Input({ required: true }) label = '';
  @Input({ required: true }) value: string | number = 0;
  @Input() hint: string | null = null;
  @Input() tone: 'green' | 'amber' | 'blue' | 'red' = 'green';
}
