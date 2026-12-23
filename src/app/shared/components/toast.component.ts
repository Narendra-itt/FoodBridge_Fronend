import { ChangeDetectionStrategy, Component, Injectable, inject, signal } from '@angular/core';

export interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly itemsSignal = signal<ToastItem[]>([]);
  readonly toasts = this.itemsSignal.asReadonly();

  show(message: string, tone: 'success' | 'error' | 'info' = 'info', durationMs = 4000): void {
    const id = this.nextId++;
    this.itemsSignal.update((list) => [...list, { id, message, tone }]);
    setTimeout(() => this.dismiss(id), durationMs);
  }

  dismiss(id: number): void {
    this.itemsSignal.update((list) => list.filter((t) => t.id !== id));
  }
}

@Component({
  selector: 'app-toast-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast" [class]="'toast-' + toast.tone" role="status">
          <span>{{ toast.message }}</span>
          <button type="button" (click)="toastService.dismiss(toast.id)" aria-label="Close notification">×</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      bottom: 1.25rem;
      right: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      z-index: 1100;
      max-width: 360px;
    }
    .toast {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.85rem;
      padding: 0.8rem 1rem;
      border-radius: 10px;
      font-size: 0.86rem;
      font-weight: 600;
      box-shadow: var(--fb-shadow-lg);
      animation: toastIn 0.2s var(--fb-ease) both;
      button {
        background: none;
        border: none;
        color: inherit;
        font-size: 1.15rem;
        cursor: pointer;
        padding: 0;
      }
    }
    .toast-success { background: #14532d; color: #ffffff; }
    .toast-error { background: #991b1b; color: #ffffff; }
    .toast-info { background: #0f172a; color: #ffffff; }
    @keyframes toastIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);
}
