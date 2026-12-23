import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { Donation } from '../../core/models/donation.models';
import { DonationStatus } from '../../core/models/enums';
import { DonationService } from '../../core/services/donation.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { ToastService } from '../../shared/components/toast.component';

@Component({
  selector: 'app-donor-donations',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    FormsModule,
    AlertBannerComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    StatusBadgeComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>My Donations</h1>
        <p>Manage surplus food listings, safety windows, and lifecycle states.</p>
      </div>
      <a routerLink="/donor/donations/new" class="btn btn-primary">+ Create Donation</a>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />

    <div class="toolbar">
      <div class="pill-tabs" role="tablist" aria-label="Filter donations by status">
        <button type="button" class="pill-tab" [class.active]="statusFilter() === 'all'" (click)="statusFilter.set('all')">All</button>
        <button type="button" class="pill-tab" [class.active]="statusFilter() === 'active'" (click)="statusFilter.set('active')">Active</button>
        <button type="button" class="pill-tab" [class.active]="statusFilter() === 'draft'" (click)="statusFilter.set('draft')">Drafts</button>
        <button type="button" class="pill-tab" [class.active]="statusFilter() === 'paused'" (click)="statusFilter.set('paused')">Paused</button>
        <button type="button" class="pill-tab" [class.active]="statusFilter() === 'closed'" (click)="statusFilter.set('closed')">Completed / Ended</button>
      </div>
      <input
        type="search"
        class="search-input"
        placeholder="Search food name..."
        [ngModel]="searchQuery()"
        (ngModelChange)="searchQuery.set($event)"
        aria-label="Search donations"
      />
    </div>

    @if (loading()) {
      <app-skeleton-loader [count]="3" />
    } @else if (filteredDonations().length === 0) {
      <app-empty-state
        title="No matching donations"
        description="Publish your first surplus food listing or adjust your active filters."
      >
        <a routerLink="/donor/donations/new" class="btn btn-primary">Create Donation</a>
      </app-empty-state>
    } @else {
      <div class="card table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Food</th>
              <th>Remaining / Total</th>
              <th>Pickup Deadline</th>
              <th>Safe Until</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (d of filteredDonations(); track d.donationId) {
              <tr>
                <td>
                  <strong>{{ d.foodName }}</strong>
                  <div class="sub-cell">{{ d.category }} · {{ d.dietType }}</div>
                </td>
                <td class="tabular-nums">{{ d.remainingQuantity }} / {{ d.quantity }} {{ d.unit }}</td>
                <td>{{ d.pickupDeadline | date: 'short' }}</td>
                <td>{{ d.safeUntil | date: 'short' }}</td>
                <td>
                  <app-status-badge
                    [label]="statusBadge(d.status).label"
                    [tone]="statusBadge(d.status).tone"
                  />
                </td>
                <td>
                  <div class="actions-row">
                    <a [routerLink]="['/donor/donations', d.donationId]" class="btn btn-secondary btn-sm">Details</a>
                    @if (d.status === DonationStatus.Draft) {
                      <a [routerLink]="['/donor/donations', d.donationId, 'edit']" class="btn btn-outline btn-sm">Edit</a>
                      <button type="button" class="btn btn-primary btn-sm" (click)="runAction('publish', d)">Publish</button>
                      <button type="button" class="btn btn-danger btn-sm" (click)="askConfirm('delete', d)">Delete</button>
                    }
                    @if (d.status === DonationStatus.Available || d.status === DonationStatus.PartiallyReserved || d.status === DonationStatus.FullyReserved) {
                      <button type="button" class="btn btn-secondary btn-sm" (click)="runAction('pause', d)">Pause</button>
                      <button type="button" class="btn btn-danger btn-sm" (click)="askConfirm('cancel', d)">Cancel</button>
                    }
                    @if (d.status === DonationStatus.Paused) {
                      <button type="button" class="btn btn-primary btn-sm" (click)="runAction('resume', d)">Resume</button>
                      <button type="button" class="btn btn-danger btn-sm" (click)="askConfirm('cancel', d)">Cancel</button>
                    }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }

    <app-confirm-dialog
      [open]="pendingConfirm() !== null"
      [title]="pendingConfirm()?.action === 'delete' ? 'Delete Draft Donation' : 'Cancel Donation'"
      [message]="pendingConfirm()?.action === 'delete'
        ? 'Are you sure you want to permanently delete this draft?'
        : 'Cancelling will release any active reservations and notify affected recipients.'"
      [destructive]="true"
      (confirmed)="confirmPendingAction()"
      (cancelled)="pendingConfirm.set(null)"
    />
  `,
  styles: [`
    .toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 0.5rem; }
    .search-input {
      padding: 0.52rem 0.85rem;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.88rem;
      min-width: 230px;
      background: #ffffff;
    }
    .sub-cell { font-size: 0.78rem; color: var(--fb-muted); margin-top: 0.15rem; }
  `]
})
export class DonorDonationsComponent implements OnInit {
  private readonly donationService = inject(DonationService);
  private readonly toast = inject(ToastService);

  protected readonly DonationStatus = DonationStatus;
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly donations = signal<Donation[]>([]);
  protected readonly statusFilter = signal<'all' | 'active' | 'draft' | 'paused' | 'closed'>('all');
  protected readonly searchQuery = signal('');
  protected readonly pendingConfirm = signal<{ action: 'delete' | 'cancel'; donation: Donation } | null>(null);

  protected readonly filteredDonations = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const filter = this.statusFilter();

    return this.donations().filter((d) => {
      if (q && !d.foodName.toLowerCase().includes(q)) return false;
      if (filter === 'draft') return d.status === DonationStatus.Draft;
      if (filter === 'paused') return d.status === DonationStatus.Paused;
      if (filter === 'active') {
        return (
          d.status === DonationStatus.Available ||
          d.status === DonationStatus.PartiallyReserved ||
          d.status === DonationStatus.FullyReserved
        );
      }
      if (filter === 'closed') {
        return (
          d.status === DonationStatus.Completed ||
          d.status === DonationStatus.Cancelled ||
          d.status === DonationStatus.Expired ||
          d.status === DonationStatus.Closed
        );
      }
      return true;
    });
  });

  ngOnInit(): void {
    this.loadDonations();
  }

  loadDonations(): void {
    this.loading.set(true);
    this.donationService.getMine(1, 50).subscribe({
      next: (res) => {
        this.donations.set(res.items);
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load donations.');
        this.loading.set(false);
      }
    });
  }

  runAction(action: 'publish' | 'pause' | 'resume', donation: Donation): void {
    this.error.set(null);

    const req$ =
      action === 'publish'
        ? this.donationService.publish(donation.donationId)
        : action === 'pause'
          ? this.donationService.pause(donation.donationId)
          : this.donationService.resume(donation.donationId);

    req$.subscribe({
      next: () => {
        this.toast.show(`Donation '${donation.foodName}' updated.`, 'success');
        this.loadDonations();
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? `Failed to ${action} donation.`);
      }
    });
  }

  askConfirm(action: 'delete' | 'cancel', donation: Donation): void {
    this.pendingConfirm.set({ action, donation });
  }

  confirmPendingAction(): void {
    const pending = this.pendingConfirm();
    this.pendingConfirm.set(null);
    if (!pending) return;

    if (pending.action === 'delete') {
      this.donationService.deleteDraft(pending.donation.donationId).subscribe({
        next: () => {
          this.toast.show('Draft deleted.', 'success');
          this.loadDonations();
        },
        error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to delete draft.')
      });
    } else {
      this.donationService.cancel(pending.donation.donationId).subscribe({
        next: () => {
          this.toast.show('Donation cancelled.', 'info');
          this.loadDonations();
        },
        error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to cancel donation.')
      });
    }
  }

  protected statusBadge(status: DonationStatus) {
    return StatusBadgeComponent.forDonationStatus(status);
  }
}
