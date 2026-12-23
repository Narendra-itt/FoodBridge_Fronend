import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="spinner-wrap" role="status" aria-live="polite">
      <div class="spinner"></div>
      @if (message) {
        <span class="spinner-text">{{ message }}</span>
      }
    </div>
  `,
  styles: [`
    .spinner-wrap {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      padding: 2rem;
      color: #4b5563;
    }
    .spinner {
      width: 1.5rem;
      height: 1.5rem;
      border: 3px solid #d1fae5;
      border-top-color: #1b5e20;
      border-radius: 50%;
      animation: spin 0.75s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class LoadingSpinnerComponent {
  @Input() message = 'Loading...';
}
