import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { DonationRequestItem } from '../../core/models/donation.models';
import { DonationRequestStatus } from '../../core/models/enums';
import { ComplaintFeedbackService } from '../../core/services/complaint-feedback.service';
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
    FormsModule,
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
        <p>Track approval decisions, allocated quantities, rate completed pickups, or cancel eligible requests.</p>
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
              <th>Request ID</th>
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
                <td class="mono">{{ req.requestId.slice(0, 8) }}...</td>
                <td>{{ req.requestedQuantity }}</td>
                <td>{{ req.approvedQuantity ?? '-' }}</td>
                <td>{{ req.actualQuantity ?? '-' }}</td>
                <td>{{ req.createdAt | date: 'short' }}</td>
                <td>
                  <app-status-badge
                    [label]="statusBadge(req.status).label"
                    [tone]="statusBadge(req.status).tone"
                  />
                  @if (req.requiresRecipientConfirmation) {
                    <div class="confirm-hint">Adjusted qty: confirm needed</div>
                  }
                  @if (req.donorContact) {
                    <div class="contact-hint">
                      {{ req.donorContact.name }} · {{ req.donorContact.email }}
                      @if (req.donorContact.address) {
                        · {{ req.donorContact.address }}
                      }
                    </div>
                  }
                </td>
                <td>
                  @if (req.requiresRecipientConfirmation) {
                    <button type="button" class="btn btn-primary btn-sm" (click)="confirmAdjustment(req)">
                      Confirm Adjusted Qty
                    </button>
                  }
                  @if (canCancel(req.status)) {
                    <button type="button" class="btn btn-danger btn-sm" (click)="cancelTarget.set(req)">
                      Cancel
                    </button>
                  } @else if (req.status === DonationRequestStatus.Completed && !ratedIds()[req.requestId]) {
                    <div class="rate-row">
                      <select
                        class="rate-select"
                        [ngModel]="ratings()[req.requestId] ?? 5"
                        (ngModelChange)="setRating(req.requestId, $event)"
                        aria-label="Rating out of 5"
                      >
                        <option [ngValue]="5">5 ?</option>
                        <option [ngValue]="4">4 ?</option>
                        <option [ngValue]="3">3 ?</option>
                        <option [ngValue]="2">2 ?</option>
                        <option [ngValue]="1">1 ?</option>
                      </select>
                      <input
                        type="text"
                        class="rate-input"
                        [ngModel]="comments()[req.requestId] ?? ''"
                        (ngModelChange)="setComment(req.requestId, $event)"
                        placeholder="Feedback (optional)"
                      />
                      <button type="button" class="btn btn-primary btn-sm" (click)="submitFeedback(req)">
                        Rate
                      </button>
                    </div>
                  } @else if (ratedIds()[req.requestId]) {
                    <span class="rated-pill">Rated ?</span>
                  } @else {
                    <span>-</span>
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
  `,
  styles: [`
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.78rem; color: var(--fb-muted); }
    .rate-row { display: flex; gap: 0.4rem; align-items: center; flex-wrap: wrap; }
    .rate-select { padding: 0.3rem 0.45rem; border: 1px solid #cbd5e1; border-radius: 6px; }
    .rate-input { padding: 0.3rem 0.5rem; border: 1px solid #cbd5e1; border-radius: 6px; width: 135px; }
    .rated-pill { font-size: 0.8rem; font-weight: 600; color: #166534; }
    .confirm-hint { font-size: 0.75rem; font-weight: 600; color: #b45309; margin-top: 0.25rem; }
    .contact-hint { font-size: 0.75rem; color: var(--fb-muted); margin-top: 0.25rem; }
  `]
})
export class RecipientRequestsComponent implements OnInit {
  private readonly requestService = inject(DonationRequestService);
  private readonly feedbackService = inject(ComplaintFeedbackService);

  protected readonly DonationRequestStatus = DonationRequestStatus;
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly requests = signal<DonationRequestItem[]>([]);
  protected readonly cancelTarget = signal<DonationRequestItem | null>(null);
  protected readonly ratings = signal<Record<string, number>>({});
  protected readonly comments = signal<Record<string, string>>({});
  protected readonly ratedIds = signal<Record<string, boolean>>({});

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

  confirmAdjustment(req: DonationRequestItem): void {
    this.requestService.confirmAdjustment(req.requestId).subscribe({
      next: () => {
        this.success.set('Adjusted quantity confirmed.');
        this.loadRequests();
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Unable to confirm adjustment.');
      }
    });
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
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Unable to cancel request.');
      }
    });
  }

  setRating(requestId: string, rating: number): void {
    this.ratings.update((m) => ({ ...m, [requestId]: Number(rating) }));
  }

  setComment(requestId: string, comment: string): void {
    this.comments.update((m) => ({ ...m, [requestId]: comment }));
  }

  submitFeedback(req: DonationRequestItem): void {
    const rating = this.ratings()[req.requestId] ?? 5;
    const comment = this.comments()[req.requestId] ?? '';
    this.feedbackService.submitFeedback(req.requestId, rating, comment).subscribe({
      next: () => {
        this.ratedIds.update((m) => ({ ...m, [req.requestId]: true }));
        this.success.set('Thank you! Feedback submitted.');
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Unable to submit feedback.');
      }
    });
  }

  protected statusBadge(status: DonationRequestStatus) {
    return StatusBadgeComponent.forRequestStatus(status);
  }
}