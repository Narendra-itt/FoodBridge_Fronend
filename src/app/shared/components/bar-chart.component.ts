import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';

export interface BarChartDatum {
  label: string;
  value: number;
  sublabel?: string;
}

@Component({
  selector: 'app-bar-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chart-card card">
      <div class="chart-head">
        <h3>{{ title }}</h3>
        @if (subtitle) {
          <span>{{ subtitle }}</span>
        }
      </div>

      @if (bars().length === 0) {
        <p class="empty-chart">No data recorded for this period yet.</p>
      } @else {
        <div class="bars-list">
          @for (bar of bars(); track bar.label) {
            <div class="bar-row">
              <div class="bar-meta">
                <span class="bar-label">{{ bar.label }}</span>
                <span class="bar-val tabular-nums">{{ bar.value }} {{ unit }}</span>
              </div>
              <div class="bar-track" role="progressbar" [attr.aria-valuenow]="bar.value" [attr.aria-valuemax]="maxVal()">
                <div class="bar-fill" [style.width.%]="bar.percent"></div>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .chart-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 0.75rem;
      margin-bottom: 1.15rem;
      h3 { margin: 0; font-size: 1rem; font-weight: 700; }
      span { font-size: 0.78rem; color: var(--fb-muted); }
    }
    .bars-list { display: flex; flex-direction: column; gap: 0.9rem; }
    .bar-meta {
      display: flex;
      justify-content: space-between;
      font-size: 0.84rem;
      margin-bottom: 0.35rem;
    }
    .bar-label { font-weight: 600; color: var(--fb-text-secondary); }
    .bar-val { font-weight: 700; color: var(--fb-primary); }
    .bar-track {
      height: 10px;
      background: #eef2ef;
      border-radius: 9999px;
      overflow: hidden;
    }
    .bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #14532d 0%, #22c55e 100%);
      border-radius: 9999px;
      transition: width 0.55s var(--fb-ease);
    }
    .empty-chart { margin: 0; color: var(--fb-muted); font-size: 0.88rem; }
  `]
})
export class BarChartComponent {
  private readonly itemsSignal = signal<BarChartDatum[]>([]);

  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Input() unit = '';
  @Input({ required: true }) set data(val: BarChartDatum[]) {
    this.itemsSignal.set(val ?? []);
  }

  protected readonly maxVal = computed(() => {
    const max = Math.max(...this.itemsSignal().map((i) => i.value), 0);
    return max <= 0 ? 1 : max;
  });

  protected readonly bars = computed(() => {
    const max = this.maxVal();
    return this.itemsSignal().map((item) => ({
      ...item,
      percent: Math.max(4, Math.round((item.value / max) * 100))
    }));
  });
}
