import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { Donation, DonationRequestItem } from '../../core/models/donation.models';
import { DonationRequestStatus, DonationStatus } from '../../core/models/enums';
import { DonationImage, MatchedRecipient, WaitlistEntry, WaitlistStatus } from '../../core/models/phase4.models';
import { DonationRequestService } from '../../core/services/donation-request.service';
import { DonationService } from '../../core/services/donation.service';
import { ComplaintFeedbackService } from '../../core/services/complaint-feedback.service';
import { DonationImageService, MatchingService, WaitlistService } from '../../core/services/phase4.services';
import { PickupService } from '../../core/services/pickup.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-donor-donation-detail',
  standalone: true,
  imports: [RouterLink, DatePipe, FormsModule, AlertBannerComponent, LoadingSpinnerComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Donation Details & Requests</h1>
        <p>Review incoming requests, recommended recipients, waitlist, and donation photos.</p>
      </div>
      <a routerLink="/donor/donations" class="btn btn-secondary">Back to Donations</a>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />
    <app-alert-banner [message]="success()" type="success" (dismiss)="success.set(null)" />

    @if (loading()) {
      <app-loading-spinner message="Loading donation details..." />
    } @else {
      @if (donation(); as d) {
      <div class="card detail-card">
        <div class="detail-top">
          <div>
            <h2>{{ d.foodName }}</h2>
            <p class="muted">{{ d.category }} � {{ d.dietType }}</p>
          </div>
          <app-status-badge
            [label]="donationStatusBadge(d.status).label"
            [tone]="donationStatusBadge(d.status).tone"
          />
        </div>

        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">Total Quantity</div>
            <div class="stat-value">{{ d.quantity }} {{ d.unit }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Reserved</div>
            <div class="stat-value">{{ d.reservedQuantity }} {{ d.unit }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Remaining</div>
            <div class="stat-value">{{ d.remainingQuantity }} {{ d.unit }}</div>
          </div>
        </div>

        <p><strong>Pickup Window:</strong> {{ d.pickupStart | date: 'short' }} � {{ d.pickupDeadline | date: 'short' }}</p>
        <p><strong>Safe Consumption Deadline:</strong> {{ d.safeUntil | date: 'short' }}</p>
        @if (d.description) {
          <p><strong>Description:</strong> {{ d.description }}</p>
        }
        @if (d.storageNotes) {
          <p><strong>Storage Notes:</strong> {{ d.storageNotes }}</p>
        }
      </div>

      <div class="card section-card">
        <h2>Incoming Requests</h2>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Recipient</th>
                <th>Requested</th>
                <th>Approved</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (req of requests(); track req.requestId) {
                <tr>
                  <td><strong>{{ req.recipientOrganizationName }}</strong></td>
                  <td>{{ req.requestedQuantity }} {{ d.unit }}</td>
                  <td>{{ req.approvedQuantity ?? '�' }}</td>
                  <td>
                    <app-status-badge
                      [label]="requestStatusBadge(req.status).label"
                      [tone]="requestStatusBadge(req.status).tone"
                    />
                  </td>
                  <td>
                    @if (req.status === DonationRequestStatus.Pending) {
                      <div class="actions-row">
                        <input
                          type="number"
                          class="qty-input"
                          [ngModel]="approvalQuantities()[req.requestId] ?? req.requestedQuantity"
                          (ngModelChange)="setApprovalQty(req.requestId, $event)"
                          [max]="req.requestedQuantity"
                          min="0.1"
                          step="0.1"
                          aria-label="Approved quantity"
                        />
                        <button type="button" class="btn btn-primary btn-sm" (click)="accept(req)">
                          Accept
                        </button>
                        <button type="button" class="btn btn-danger btn-sm" (click)="decline(req)">
                          Decline
                        </button>
                      </div>
                    } @else if (
                      req.status === DonationRequestStatus.Accepted ||
                      req.status === DonationRequestStatus.PartiallyAccepted ||
                      req.status === DonationRequestStatus.AwaitingPickup
                    ) {
                      <div class="actions-row">
                        <input
                          type="number"
                          class="qty-input"
                          [ngModel]="handoverQuantities()[req.requestId] ?? req.approvedQuantity ?? 0"
                          (ngModelChange)="setHandoverQty(req.requestId, $event)"
                          min="0"
                          step="0.1"
                          aria-label="Actual handed over quantity"
                        />
                        <button type="button" class="btn btn-primary btn-sm" (click)="confirmHandover(req)">
                          Confirm Handover
                        </button>
                        <button type="button" class="btn btn-danger btn-sm" (click)="markNoShow(req)">
                          No-Show
                        </button>
                      </div>
                    } @else {
                      <span>Actual: {{ req.actualQuantity ?? '�' }}</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5">No requests submitted for this donation yet.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="card section-card">
        <h2>Recommended Recipients (Smart Matching)</h2>
        @for (match of matchedRecipients(); track match.recipientId) {
          <div class="match-row">
            <div class="match-head">
              <strong>{{ match.organizationName }}</strong>
              <span class="score-pill">Score: {{ match.matchScore }}/100 � {{ match.distanceKm }} km</span>
            </div>
            <ul class="explain-list">
              @for (exp of match.explanations; track exp) {
                <li>{{ exp }}</li>
              }
            </ul>
            @for (warn of match.warnings; track warn) {
              <p class="warn-text">? {{ warn }}</p>
            }
          </div>
        } @empty {
          <p class="muted">No eligible verified recipients found within service radius.</p>
        }
      </div>

      <div class="card section-card">
        <h2>Waitlist Queue</h2>
        @for (w of waitlist(); track w.waitlistEntryId) {
          <div class="waitlist-row">
            <span>#{{ w.queuePosition }} � <strong>{{ w.recipientOrganizationName }}</strong> ({{ w.requestedQuantity }} {{ d.unit }})</span>
            <span class="muted">{{ waitlistStatusLabel(w.status) }}</span>
          </div>
        } @empty {
          <p class="muted">No organizations on the waitlist.</p>
        }
      </div>

      <div class="card section-card">
        <h2>Donation Photos</h2>
        <div class="upload-row">
          <input type="file" accept=".jpg,.jpeg,.png,.webp" (change)="onFileSelected($event)" aria-label="Upload donation photo" />
        </div>
        <div class="images-list">
          @for (img of images(); track img.imageId) {
            <div class="image-chip">
              <span>{{ img.fileName }} ({{ (img.sizeBytes / 1024).toFixed(1) }} KB)</span>
              <button type="button" class="btn btn-danger btn-sm" (click)="deleteImage(img.imageId)">Remove</button>
            </div>
          } @empty {
            <p class="muted">No images uploaded yet.</p>
          }
        </div>
      </div>
      }
    }
  `,
  styles: [`
    .detail-card, .section-card { margin-bottom: 1.5rem; }
    .detail-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; }
    .detail-top h2, .section-card h2 { margin: 0 0 0.75rem; }
    .muted { color: var(--fb-muted); margin: 0.25rem 0 0; font-size: 0.88rem; }
    .qty-input { width: 90px; padding: 0.35rem 0.5rem; border: 1px solid #cbd5e1; border-radius: 6px; }
    .match-row { border: 1px solid var(--fb-border); border-radius: 8px; padding: 0.85rem; margin-bottom: 0.75rem; }
    .match-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; }
    .score-pill { background: var(--fb-light-green); color: var(--fb-primary); font-weight: 700; font-size: 0.8rem; padding: 0.2rem 0.6rem; border-radius: 9999px; }
    .explain-list { margin: 0.25rem 0; padding-left: 1.15rem; font-size: 0.84rem; color: #334155; }
    .warn-text { margin: 0.25rem 0 0; font-size: 0.82rem; color: #92400e; }
    .waitlist-row { display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--fb-border); font-size: 0.9rem; }
    .upload-row { margin-bottom: 0.75rem; }
    .images-list { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .image-chip { display: inline-flex; align-items: center; gap: 0.6rem; background: #f8fafc; border: 1px solid var(--fb-border); padding: 0.4rem 0.7rem; border-radius: 8px; font-size: 0.84rem; }
  `]
})
export class DonorDonationDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly donationService = inject(DonationService);
  private readonly requestService = inject(DonationRequestService);
  private readonly pickupService = inject(PickupService);
  private readonly matchingService = inject(MatchingService);
  private readonly waitlistService = inject(WaitlistService);
  private readonly imageService = inject(DonationImageService);
  private readonly feedbackService = inject(ComplaintFeedbackService);

  protected readonly DonationRequestStatus = DonationRequestStatus;
  protected readonly DonationStatus = DonationStatus;
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly donation = signal<Donation | null>(null);
  protected readonly requests = signal<DonationRequestItem[]>([]);
  protected readonly matchedRecipients = signal<MatchedRecipient[]>([]);
  protected readonly waitlist = signal<WaitlistEntry[]>([]);
  protected readonly images = signal<DonationImage[]>([]);
  protected readonly approvalQuantities = signal<Record<string, number>>({});
  protected readonly handoverQuantities = signal<Record<string, number>>({});
  protected readonly ratings = signal<Record<string, number>>({});
  protected readonly feedbackComments = signal<Record<string, string>>({});
  protected readonly ratedIds = signal<Record<string, boolean>>({});

  private donationId = '';

  ngOnInit(): void {
    this.donationId = this.route.snapshot.paramMap.get('donationId') ?? '';
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    forkJoin({
      donation: this.donationService.getById(this.donationId),
      requests: this.requestService.getForDonation(this.donationId, 1, 50),
      matches: this.matchingService.getMatchedRecipients(this.donationId, 1, 10).pipe(catchError(() => of(null))),
      waitlist: this.waitlistService.getForDonation(this.donationId, 1, 20).pipe(catchError(() => of(null))),
      images: this.imageService.getForDonation(this.donationId).pipe(catchError(() => of([])))
    }).subscribe({
      next: ({ donation, requests, matches, waitlist, images }) => {
        this.donation.set(donation);
        this.requests.set(requests.items);
        this.matchedRecipients.set(matches?.items ?? []);
        this.waitlist.set(waitlist?.items ?? []);
        this.images.set(images);
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load donation details.');
        this.loading.set(false);
      }
    });
  }

  setApprovalQty(requestId: string, val: number): void {
    this.approvalQuantities.update((map) => ({ ...map, [requestId]: Number(val) }));
  }

  setHandoverQty(requestId: string, val: number): void {
    this.handoverQuantities.update((map) => ({ ...map, [requestId]: Number(val) }));
  }

  accept(req: DonationRequestItem): void {
    const qty = this.approvalQuantities()[req.requestId] ?? req.requestedQuantity;
    this.requestService.accept(req.requestId, { approvedQuantity: qty }).subscribe({
      next: () => {
        this.success.set(`Accepted ${qty} units for ${req.recipientOrganizationName}.`);
        this.loadData();
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to accept request.')
    });
  }

  decline(req: DonationRequestItem): void {
    this.requestService.decline(req.requestId, { reason: 'Declined by donor.' }).subscribe({
      next: () => {
        this.success.set('Request declined.');
        this.loadData();
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to decline request.')
    });
  }

  confirmHandover(req: DonationRequestItem): void {
    const actualQuantity = this.handoverQuantities()[req.requestId] ?? req.approvedQuantity ?? 0;
    this.pickupService.confirmDonor(req.requestId, { actualQuantity }).subscribe({
      next: (outcome) => {
        this.success.set(`Handover recorded. Request status: ${DonationRequestStatus[outcome.requestStatus]}.`);
        this.loadData();
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to confirm handover.')
    });
  }

  markNoShow(req: DonationRequestItem): void {
    this.pickupService.reportNoShow(req.requestId, { notes: 'Recipient did not arrive for pickup.' }).subscribe({
      next: () => {
        this.success.set('No-show recorded.');
        this.loadData();
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to record no-show.')
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.imageService.upload(this.donationId, file).subscribe({
      next: () => {
        this.success.set('Image uploaded.');
        this.loadData();
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Image upload failed.')
    });
  }

  deleteImage(imageId: string): void {
    this.imageService.delete(imageId).subscribe({
      next: () => {
        this.success.set('Image removed.');
        this.loadData();
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to delete image.')
    });
  }

  protected waitlistStatusLabel(status: WaitlistStatus): string {
    return WaitlistStatus[status] ?? 'Waiting';
  }

  protected donationStatusBadge(status: DonationStatus) {
    return StatusBadgeComponent.forDonationStatus(status);
  }

  protected requestStatusBadge(status: DonationRequestStatus) {
    return StatusBadgeComponent.forRequestStatus(status);
  }
}
