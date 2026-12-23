import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { DonationRequestItem, ImpactReport } from '../../core/models/donation.models';
import { DonationRequestStatus } from '../../core/models/enums';
import { MatchingRecommendation, RecipientAnalytics } from '../../core/models/phase4.models';
import { DonationRequestService } from '../../core/services/donation-request.service';
import { AnalyticsService, MatchingService } from '../../core/services/phase4.services';
import { ReportService } from '../../core/services/report.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { BarChartComponent, BarChartDatum } from '../../shared/components/bar-chart.component';
import { MetricCardComponent } from '../../shared/components/metric-card.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-recipient-dashboard',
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
        <h1>Recipient Overview</h1>
        <p>Discover matched surplus food nearby, manage requests, and confirm pickups.</p>
      </div>
      <a routerLink="/recipient/explore" class="btn btn-primary">Explore Nearby Donations</a>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />

    @if (loading()) {
      <app-skeleton-loader [count]="4" />
    } @else {
      <div class="stats-grid">
        <app-metric-card label="Pending Requests" [value]="activeCount()" tone="amber" />
        <app-metric-card label="Approved Pickups" [value]="approvedCount()" tone="blue" />
        <app-metric-card label="Completed Collections" [value]="impact()?.completedRequestsCount ?? 0" tone="green" />
        <app-metric-card
          label="Total Received Quantity"
          [value]="impact()?.totalRescuedQuantity ?? 0"
          [hint]="analytics() ? analytics()!.acceptanceRatePercent + '% acceptance rate' : null"
          tone="green"
        />
      </div>

      @if (recommendations().length > 0) {
        <div class="card section-card">
          <div class="page-header">
            <div><h2>Recommended For Your Organization</h2></div>
            <a routerLink="/recipient/explore" class="btn btn-outline btn-sm">Explore All</a>
          </div>
          <div class="rec-grid">
            @for (rec of recommendations().slice(0, 3); track rec.targetId) {
              <div class="rec-item">
                <div class="rec-top">
                  <strong>{{ rec.title }}</strong>
                  <span class="score-pill">{{ rec.matchScore }}/100</span>
                </div>
                <span class="rec-dist">{{ rec.distanceKm }} km away</span>
                <a [routerLink]="['/recipient/donations', rec.targetId]" class="btn btn-secondary btn-sm">
                  View &amp; Request
                </a>
              </div>
            }
          </div>
        </div>
      }

      @if (analytics(); as a) {
        <div class="charts-grid">
          <app-bar-chart title="Received Food by Category" [data]="categoryBars()" />
          <app-bar-chart title="Monthly Collection Trend" [data]="trendBars()" />
        </div>
      }

      <div class="card">
        <div class="page-header">
          <div><h2>Recent Requests</h2></div>
          <a routerLink="/recipient/requests" class="btn btn-outline btn-sm">View All Requests</a>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Requested</th>
                <th>Approved</th>
                <th>Submitted</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              @for (req of requests().slice(0, 5); track req.requestId) {
                <tr>
                  <td class="tabular-nums">{{ req.requestedQuantity }}</td>
                  <td class="tabular-nums">{{ req.approvedQuantity ?? '—' }}</td>
                  <td>{{ req.createdAt | date: 'short' }}</td>
                  <td>
                    <app-status-badge
                      [label]="statusBadge(req.status).label"
                      [tone]="statusBadge(req.status).tone"
                    />
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="4">No requests submitted yet.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  `,
  styles: [`
    .section-card { margin-bottom: 1.5rem; }
    .rec-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 1rem; }
    .rec-item {
      border: 1px solid var(--fb-border);
      border-radius: 10px;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      background: var(--fb-surface-subtle);
    }
    .rec-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem; }
    .score-pill { background: var(--fb-light-green); color: var(--fb-primary); font-weight: 700; font-size: 0.76rem; padding: 0.2rem 0.55rem; border-radius: 9999px; }
    .rec-dist { font-size: 0.82rem; color: var(--fb-muted); margin-bottom: 0.25rem; }
    .charts-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.25rem; margin-bottom: 1.5rem; }
  `]
})
export class RecipientDashboardComponent implements OnInit {
  private readonly requestService = inject(DonationRequestService);
  private readonly reportService = inject(ReportService);
  private readonly analyticsService = inject(AnalyticsService);
  private readonly matchingService = inject(MatchingService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly requests = signal<DonationRequestItem[]>([]);
  protected readonly impact = signal<ImpactReport | null>(null);
  protected readonly analytics = signal<RecipientAnalytics | null>(null);
  protected readonly recommendations = signal<MatchingRecommendation[]>([]);

  protected readonly activeCount = computed(() =>
    this.requests().filter((r) => r.status === DonationRequestStatus.Pending).length
  );

  protected readonly approvedCount = computed(() =>
    this.requests().filter(
      (r) =>
        r.status === DonationRequestStatus.Accepted ||
        r.status === DonationRequestStatus.PartiallyAccepted ||
        r.status === DonationRequestStatus.AwaitingPickup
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
      requests: this.requestService.getMyRequests(1, 20),
      impact: this.reportService.getImpactReport(),
      analytics: this.analyticsService.getRecipientAnalytics().pipe(catchError(() => of(null))),
      recommendations: this.matchingService.getRecommendations(1, 5).pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ requests, impact, analytics, recommendations }) => {
        this.requests.set(requests.items);
        this.impact.set(impact);
        this.analytics.set(analytics);
        this.recommendations.set(recommendations?.items ?? []);
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load recipient dashboard.');
        this.loading.set(false);
      }
    });
  }

  protected statusBadge(status: DonationRequestStatus) {
    return StatusBadgeComponent.forRequestStatus(status);
  }
}
