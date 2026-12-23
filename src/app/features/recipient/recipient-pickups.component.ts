import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { DonationRequestItem } from '../../core/models/donation.models';
import { DonationRequestStatus } from '../../core/models/enums';
import { DonationRequestService } from '../../core/services/donation-request.service';
import { PickupService } from '../../core/services/pickup.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-recipient-pickups',
  standalone: true,
  imports: [DatePipe, FormsModule, AlertBannerComponent, EmptyStateComponent, LoadingSpinnerComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Upcoming Pickups & Receipt Confirmation</h1>
        <p>Confirm the actual quantity received after collecting food from the donor.</p>
      </div>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />
    <app-alert-banner [message]="success()" type="success" (dismiss)="success.set(null)" />

    @if (loading()) {
      <app-loading-spinner message="Loading upcoming pickups..." />
    } @else if (pickups().length === 0) {
      <app-empty-state title="No upcoming pickups" description="Accepted requests awaiting pickup will appear here." />
    } @else {
      <div class="card table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Approved Qty</th>
              <th>Expected Arrival</th>
              <th>Status</th>
              <th>Confirm Receipt</th>
            </tr>
          </thead>
          <tbody>
            @for (req of pickups(); track req.requestId) {
              <tr>
                <td><strong>{{ req.approvedQuantity }}</strong></td>
                <td>{{ req.expectedArrivalAt ? (req.expectedArrivalAt | date: 'short') : '—' }}</td>
                <td>
                  <app-status-badge
                    [label]="statusBadge(req.status).label"
                    [tone]="statusBadge(req.status).tone"
                  />
                </td>
                <td>
                  <div class="actions-row">
                    <input
                      type="number"
                      class="qty-input"
                      [ngModel]="receivedQuantities()[req.requestId] ?? req.approvedQuantity ?? 0"
                      (ngModelChange)="setQty(req.requestId, $event)"
                      min="0"
                      step="0.1"
                      aria-label="Actual received quantity"
                    />
                    <button type="button" class="btn btn-primary btn-sm" (click)="confirmReceipt(req)">
                      Confirm Receipt
                    </button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [`.qty-input { width: 90px; padding: 0.35rem 0.5rem; border: 1px solid #cbd5e1; border-radius: 6px; }`]
})
export class RecipientPickupsComponent implements OnInit {
  private readonly requestService = inject(DonationRequestService);
  private readonly pickupService = inject(PickupService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly pickups = signal<DonationRequestItem[]>([]);
  protected readonly receivedQuantities = signal<Record<string, number>>({});

  ngOnInit(): void {
    this.loadPickups();
  }

  loadPickups(): void {
    this.loading.set(true);
    this.requestService.getMyRequests(1, 50).subscribe({
      next: (res) => {
        this.pickups.set(
          res.items.filter(
            (r) =>
              r.status === DonationRequestStatus.Accepted ||
              r.status === DonationRequestStatus.PartiallyAccepted ||
              r.status === DonationRequestStatus.AwaitingPickup
          )
        );
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load pickups.');
        this.loading.set(false);
      }
    });
  }

  setQty(requestId: string, val: number): void {
    this.receivedQuantities.update((m) => ({ ...m, [requestId]: Number(val) }));
  }

  confirmReceipt(req: DonationRequestItem): void {
    const qty = this.receivedQuantities()[req.requestId] ?? req.approvedQuantity ?? 0;
    this.pickupService.confirmRecipient(req.requestId, { actualQuantity: qty }).subscribe({
      next: (outcome) => {
        this.success.set(`Receipt confirmed. Status: ${DonationRequestStatus[outcome.requestStatus]}.`);
        this.loadPickups();
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to confirm receipt.')
    });
  }

  protected statusBadge(status: DonationRequestStatus) {
    return StatusBadgeComponent.forRequestStatus(status);
  }
}
