import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { Donation } from '../../core/models/donation.models';
import { DonationStatus } from '../../core/models/enums';
import { DonationService } from '../../core/services/donation.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-donor-pickups',
  standalone: true,
  imports: [RouterLink, DatePipe, AlertBannerComponent, LoadingSpinnerComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Pickup Management</h1>
        <p>Select a reserved donation to confirm donor handover or record a no-show.</p>
      </div>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />

    @if (loading()) {
      <app-loading-spinner message="Loading active pickups..." />
    } @else {
      <div class="card table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Food Item</th>
              <th>Reserved / Total</th>
              <th>Pickup Deadline</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (item of donations(); track item.donationId) {
              <tr>
                <td><strong>{{ item.foodName }}</strong></td>
                <td>{{ item.reservedQuantity }} / {{ item.quantity }} {{ item.unit }}</td>
                <td>{{ item.pickupDeadline | date: 'short' }}</td>
                <td>
                  <app-status-badge
                    [label]="statusBadge(item.status).label"
                    [tone]="statusBadge(item.status).tone"
                  />
                </td>
                <td>
                  <a [routerLink]="['/donor/donations', item.donationId]" class="btn btn-primary btn-sm">
                    Open Handover Console
                  </a>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5">No donations with active reservations right now.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `
})
export class DonorPickupsComponent implements OnInit {
  private readonly donationService = inject(DonationService);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly donations = signal<Donation[]>([]);

  ngOnInit(): void {
    this.donationService.getMine(1, 50).subscribe({
      next: (res) => {
        this.donations.set(res.items.filter((d) => d.reservedQuantity > 0));
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load pickups.');
        this.loading.set(false);
      }
    });
  }

  protected statusBadge(status: DonationStatus) {
    return StatusBadgeComponent.forDonationStatus(status);
  }
}
