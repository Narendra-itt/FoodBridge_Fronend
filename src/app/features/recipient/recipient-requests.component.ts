import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { DonationRequestItem } from '../../core/models/donation.models';
import { DonationRequestStatus } from '../../core/models/enums';
import { DonationRequestService } from '../../core/services/donation-request.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-recipient-requests',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    AlertBannerComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>My Requests</h1>
        <p>Track approval decisions, allocated quantities, and cancel eligible requests.</p>
      </div>
      <a routerLink="/recipient/explore" class="btn btn-primary">Explore Donations</a>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />
    <app-alert-banner [message]="success()" type="success" (dismiss)="success.set(null)" />

    @if (loading()) {
      <app-loading-spinner message="Loading requests..." />
    } @else if (requests().length === 0) {
      <app-empty-state title="No requests yet" description="Explore nearby donations to submit your first request.">
        <a routerLink="/recipient/explore" class="btn btn-primary">Explore Donations</a>
      </app-empty-state>
    } @else {
      <div class="card table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Requested</th>
              <th>Approved</th>
              <th>Actual</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (req of requests(); track req.requestId) {
              <tr>
                <td>{{ req.requestedQuantity }}</td>
                <td>{{ req.approvedQuantity ?? '—' }}</td>
                <td>{{ req.actualQuantity ?? '—' }}</td>
                <td>{{ req.createdAt | date: 'short' }}</td>
                <td>
                  <app-status-badge
                    [label]="statusBadge(req.status).label"
                    [tone]="statusBadge(req.status).tone"
                  />
                </td>
                <td>
                  @if (canCancel(req.status)) {
                    <button type="button" class="btn btn-danger btn-sm" (click)="cancelTarget.set(req)">
                      Cancel
                    </button>
                  } @else {
                    <span>—</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }

    <app-confirm-dialog
      [open]="cancelTarget() !== null"
      title="Cancel Request"
      message="Are you sure you want to cancel this donation request?"
      [destructive]="true"
      (confirmed)="confirmCancel()"
      (cancelled)="cancelTarget.set(null)"
    />
  `
})
export class RecipientRequestsComponent implements OnInit {
  private readonly requestService = inject(DonationRequestService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly requests = signal<DonationRequestItem[]>([]);
  protected readonly cancelTarget = signal<DonationRequestItem | null>(null);

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.loading.set(true);
    this.requestService.getMyRequests(1, 50).subscribe({
      next: (res) => {
        this.requests.set(res.items);
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load requests.');
        this.loading.set(false);
      }
    });
  }

  canCancel(status: DonationRequestStatus): boolean {
    return (
      status === DonationRequestStatus.Pending ||
      status === DonationRequestStatus.Accepted ||
      status === DonationRequestStatus.PartiallyAccepted ||
      status === DonationRequestStatus.AwaitingPickup
    );
  }

  confirmCancel(): void {
    const target = this.cancelTarget();
    this.cancelTarget.set(null);
    if (!target) return;

    this.requestService.cancel(target.requestId).subscribe({
      next: () => {
        this.success.set('Request cancelled.');
        this.loadRequests();
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to cancel request.')
    });
  }

  protected statusBadge(status: DonationRequestStatus) {
    return StatusBadgeComponent.forRequestStatus(status);
  }
}
