import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-alert-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (message) {
      <div class="alert" [class]="'alert-' + type" role="alert">
        <div class="alert-content">
          <div class="alert-title">{{ message }}</div>
          @if (details && details.length > 0) {
            <ul class="alert-details">
              @for (item of details; track item) {
                <li>{{ item }}</li>
              }
            </ul>
          }
        </div>
        @if (dismissible) {
          <button type="button" class="close-btn" (click)="dismiss.emit()" aria-label="Dismiss message">×</button>
        }
      </div>
    }
  `,
  styles: [`
    .alert {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
      padding: 0.9rem 1.05rem;
      border-radius: 10px;
      font-size: 0.9rem;
      margin-bottom: 1.1rem;
    }
    .alert-content { flex: 1; }
    .alert-title { font-weight: 600; }
    .alert-details { margin: 0.4rem 0 0; padding-left: 1.15rem; font-size: 0.84rem; }
    .alert-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    .alert-success { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
    .alert-info { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }
    .close-btn {
      background: transparent;
      border: none;
      font-size: 1.25rem;
      line-height: 1;
      cursor: pointer;
      color: inherit;
      padding: 0;
    }
  `]
})
export class AlertBannerComponent {
  @Input() message: string | null = null;
  @Input() details: string[] | undefined = undefined;
  @Input() type: 'error' | 'success' | 'info' = 'info';
  @Input() dismissible = true;
  @Output() dismiss = new EventEmitter<void>();
}
