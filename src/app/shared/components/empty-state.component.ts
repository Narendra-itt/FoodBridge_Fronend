import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty-card">
      <h3>{{ title }}</h3>
      <p>{{ description }}</p>
      <ng-content />
    </div>
  `,
  styles: [`
    .empty-card {
      background: #ffffff;
      border: 1px dashed #cbd5e1;
      border-radius: 12px;
      padding: 2.5rem 1.5rem;
      text-align: center;
      color: #475569;
    }
    h3 { margin: 0 0 0.5rem; color: #1e293b; font-size: 1.05rem; }
    p { margin: 0 0 1rem; font-size: 0.92rem; }
  `]
})
export class EmptyStateComponent {
  @Input({ required: true }) title = '';
  @Input() description = '';
}
