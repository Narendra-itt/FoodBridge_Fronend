import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { Donation, ImpactReport } from '../../core/models/donation.models';
import { DonationStatus } from '../../core/models/enums';
import { DonorAnalytics } from '../../core/models/phase4.models';
import { DonationService } from '../../core/services/donation.service';
import { AnalyticsService } from '../../core/services/phase4.services';
import { ReportService } from '../../core/services/report.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { BarChartComponent, BarChartDatum } from '../../shared/components/bar-chart.component';
import { MetricCardComponent } from '../../shared/components/metric-card.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-donor-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    AlertBannerComponent,
    BarChartComponent,
    MetricCardComponent,
    SkeletonLoaderComponent,
    StatusBadgeComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Donor Overview</h1>
        <p>Track surplus listings, incoming NGO requests, and verified food rescue impact.</p>
      </div>
      <a routerLink="/donor/donations/new" class="btn btn-primary">+ Create Donation</a>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />

    @if (loading()) {
      <app-skeleton-loader [count]="4" />
    } @else {
      <div class="stats-grid">
        <app-metric-card label="Total Donations" [value]="totalDonations()" tone="blue" />
        <app-metric-card label="Active Listings" [value]="activeCount()" tone="green" hint="Currently discoverable or reserved" />
        <app-metric-card label="Completed Handovers" [value]="impact()?.completedRequestsCount ?? 0" tone="green" />
        <app-metric-card
          label="Rescued Quantity"
          [value]="impact()?.totalRescuedQuantity ?? 0"
          [hint]="analytics() ? analytics()!.completionRatePercent + '% completion rate' : null"
          tone="amber"
        />
      </div>

      @if (analytics(); as a) {
        <div class="charts-grid">
          <app-bar-chart
            title="Donated Quantities by Category"
            subtitle="All-time breakdown"
            [data]="categoryBars()"
          />
          <app-bar-chart
            title="Monthly Rescued Trend"
            subtitle="Verified handovers"
            [data]="trendBars()"
          />
        </div>
      }

      <div class="card">
        <div class="page-header">
          <div><h2>Recent Donations</h2></div>
          <a routerLink="/donor/donations" class="btn btn-outline btn-sm">View All Listings</a>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Food Item</th>
                <th>Remaining / Total</th>
                <th>Pickup Deadline</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (item of donations().slice(0, 6); track item.donationId) {
                <tr>
                  <td>
                    <strong>{{ item.foodName }}</strong>
                    <div class="sub-cell">{{ item.category }} · {{ item.dietType }}</div>
                  </td>
                  <td class="tabular-nums">{{ item.remainingQuantity }} / {{ item.quantity }} {{ item.unit }}</td>
                  <td>{{ item.pickupDeadline | date: 'short' }}</td>
                  <td>
                    <app-status-badge
                      [label]="statusBadge(item.status).label"
                      [tone]="statusBadge(item.status).tone"
                    />
                  </td>
                  <td>
                    <a [routerLink]="['/donor/donations', item.donationId]" class="btn btn-secondary btn-sm">
                      Manage
                    </a>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5">No donations created yet.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  `,
  styles: [`
    .charts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1.25rem;
      margin-bottom: 1.5rem;
    }
    .sub-cell { font-size: 0.78rem; color: var(--fb-muted); margin-top: 0.15rem; }
  `]
})
export class DonorDashboardComponent implements OnInit {
  private readonly donationService = inject(DonationService);
  private readonly reportService = inject(ReportService);
  private readonly analyticsService = inject(AnalyticsService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly donations = signal<Donation[]>([]);
  protected readonly totalDonations = signal(0);
  protected readonly impact = signal<ImpactReport | null>(null);
  protected readonly analytics = signal<DonorAnalytics | null>(null);

  protected readonly activeCount = computed(() =>
    this.donations().filter((d) =>
      d.status === DonationStatus.Available ||
      d.status === DonationStatus.PartiallyReserved ||
      d.status === DonationStatus.FullyReserved
    ).length
  );

  protected readonly categoryBars = computed<BarChartDatum[]>(() =>
    (this.analytics()?.categories ?? []).map((c) => ({ label: c.category, value: c.totalQuantity }))
  );

  protected readonly trendBars = computed<BarChartDatum[]>(() =>
    (this.analytics()?.monthlyTrends ?? []).map((t) => ({
      label: `${t.year}-${String(t.month).padStart(2, '0')}`,
      value: t.rescuedQuantity
    }))
  );

  ngOnInit(): void {
    forkJoin({
      donations: this.donationService.getMine(1, 20),
      impact: this.reportService.getImpactReport(),
      analytics: this.analyticsService.getDonorAnalytics().pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ donations, impact, analytics }) => {
        this.donations.set(donations.items);
        this.totalDonations.set(donations.totalCount);
        this.impact.set(impact);
        this.analytics.set(analytics);
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load donor dashboard.');
        this.loading.set(false);
      }
    });
  }

  protected statusBadge(status: DonationStatus) {
    return StatusBadgeComponent.forDonationStatus(status);
  }
}
