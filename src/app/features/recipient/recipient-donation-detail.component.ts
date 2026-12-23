import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { Donation } from '../../core/models/donation.models';
import { WaitlistEntry, WaitlistStatus } from '../../core/models/phase4.models';
import { DonationRequestService } from '../../core/services/donation-request.service';
import { DonationService } from '../../core/services/donation.service';
import { WaitlistService } from '../../core/services/phase4.services';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';

@Component({
  selector: 'app-recipient-donation-detail',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, DatePipe, AlertBannerComponent, LoadingSpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Donation Details</h1>
        <p>Review food-safety deadlines, submit a quantity request, or join the waitlist.</p>
      </div>
      <a routerLink="/recipient/explore" class="btn btn-secondary">Back to Explore</a>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />
    <app-alert-banner [message]="success()" type="success" (dismiss)="success.set(null)" />

    @if (loading()) {
      <app-loading-spinner message="Loading donation..." />
    } @else {
      @if (donation(); as d) {
      <div class="card detail-card">
        <h2>{{ d.foodName }}</h2>
        <p class="muted">{{ d.category }} · {{ d.dietType }}</p>
        <p><strong>Remaining Available:</strong> {{ d.remainingQuantity }} {{ d.unit }}</p>
        <p><strong>Pickup Window:</strong> {{ d.pickupStart | date: 'short' }} – {{ d.pickupDeadline | date: 'short' }}</p>
        <p><strong>Safe Consumption Deadline:</strong> {{ d.safeUntil | date: 'short' }}</p>
        @if (d.description) {
          <p><strong>Description:</strong> {{ d.description }}</p>
        }
        @if (d.storageNotes) {
          <p><strong>Storage Notes:</strong> {{ d.storageNotes }}</p>
        }
      </div>

      @if (d.remainingQuantity > 0) {
        <form class="card" [formGroup]="form" (ngSubmit)="submitRequest(d)" novalidate>
          <h3>Request Food Quantity</h3>
          @if (authService.isPendingVerification()) {
            <app-alert-banner
              message="Only verified recipient organizations can submit donation requests."
              type="info"
              [dismissible]="false"
            />
          }

          <div class="form-grid">
            <div class="form-field">
              <label for="qty">Requested Quantity ({{ d.unit }})</label>
              <input id="qty" type="number" step="0.1" min="0.1" [max]="d.remainingQuantity" formControlName="requestedQuantity" />
              @if (form.controls.requestedQuantity.touched && form.controls.requestedQuantity.invalid) {
                <span class="field-error">Enter a valid quantity up to {{ d.remainingQuantity }}.</span>
              }
            </div>

            <div class="form-field">
              <label for="arrival">Estimated Arrival Time (optional)</label>
              <input id="arrival" type="datetime-local" formControlName="expectedArrivalAt" />
            </div>
          </div>

          <button
            type="submit"
            class="btn btn-primary"
            [disabled]="submitting() || authService.isPendingVerification()"
          >
            {{ submitting() ? 'Submitting...' : 'Submit Request' }}
          </button>
        </form>
      } @else {
        <div class="card">
          <h3>Waitlist</h3>
          <p>This donation is currently fully allocated.</p>
          @if (waitlistEntry(); as w) {
            <p>
              <strong>Your Queue Position:</strong> #{{ w.queuePosition }}
              ({{ waitlistStatusLabel(w.status) }})
            </p>
            <button type="button" class="btn btn-danger btn-sm" (click)="leaveWaitlist(d.donationId)">
              Leave Waitlist
            </button>
          } @else {
            <div class="actions-row">
              <input type="number" min="1" step="1" class="qty-input" [formControl]="waitlistQty" aria-label="Waitlist quantity" />
              <button
                type="button"
                class="btn btn-primary"
                [disabled]="authService.isPendingVerification()"
                (click)="joinWaitlist(d.donationId)"
              >
                Join Waitlist
              </button>
            </div>
          }
        </div>
      }
      }
    }
  `,
  styles: [`.detail-card { margin-bottom: 1.5rem; } h2, h3 { margin-top: 0; } .muted { color: var(--fb-muted); } .qty-input { width: 100px; padding: 0.45rem; border: 1px solid #cbd5e1; border-radius: 6px; }`]
})
export class RecipientDonationDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly donationService = inject(DonationService);
  private readonly requestService = inject(DonationRequestService);
  private readonly waitlistService = inject(WaitlistService);
  protected readonly authService = inject(AuthService);

  protected readonly loading = signal(true);
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly donation = signal<Donation | null>(null);
  protected readonly waitlistEntry = signal<WaitlistEntry | null>(null);

  readonly waitlistQty = this.fb.nonNullable.control(10, [Validators.required, Validators.min(0.1)]);
  readonly form = this.fb.group({
    requestedQuantity: [1, [Validators.required, Validators.min(0.01)]],
    expectedArrivalAt: ['']
  });

  ngOnInit(): void {
    const donationId = this.route.snapshot.paramMap.get('donationId') ?? '';
    forkJoin({
      donation: this.donationService.getById(donationId),
      waitlist: this.waitlistService.getMyEntry(donationId).pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ donation, waitlist }) => {
        this.donation.set(donation);
        this.waitlistEntry.set(waitlist);
        this.form.controls.requestedQuantity.setValidators([
          Validators.required,
          Validators.min(0.01),
          Validators.max(donation.remainingQuantity)
        ]);
        this.form.controls.requestedQuantity.updateValueAndValidity();
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load donation.');
        this.loading.set(false);
      }
    });
  }

  submitRequest(d: Donation): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    const raw = this.form.getRawValue();

    this.requestService
      .submit(d.donationId, {
        requestedQuantity: Number(raw.requestedQuantity),
        expectedArrivalAt: raw.expectedArrivalAt ? new Date(raw.expectedArrivalAt).toISOString() : null
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          void this.router.navigate(['/recipient/requests']);
        },
        error: (err: NormalizedApiError) => {
          this.submitting.set(false);
          this.error.set(err?.message ?? 'Failed to submit request.');
        }
      });
  }

  joinWaitlist(donationId: string): void {
    this.waitlistService.join(donationId, Number(this.waitlistQty.value)).subscribe({
      next: (entry) => {
        this.waitlistEntry.set(entry);
        this.success.set(`Joined waitlist at position #${entry.queuePosition}.`);
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to join waitlist.')
    });
  }

  leaveWaitlist(donationId: string): void {
    this.waitlistService.leave(donationId).subscribe({
      next: () => {
        this.waitlistEntry.set(null);
        this.success.set('Removed from waitlist.');
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to leave waitlist.')
    });
  }

  protected waitlistStatusLabel(status: WaitlistStatus): string {
    return WaitlistStatus[status] ?? 'Waiting';
  }
}
