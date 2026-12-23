import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { AdminAnalytics } from '../../core/models/phase4.models';
import { AdminService } from '../../core/services/admin.service';
import { AnalyticsService } from '../../core/services/phase4.services';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { BarChartComponent, BarChartDatum } from '../../shared/components/bar-chart.component';
import { MetricCardComponent } from '../../shared/components/metric-card.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    AlertBannerComponent,
    BarChartComponent,
    MetricCardComponent,
    SkeletonLoaderComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Administration Overview</h1>
        <p>Monitor platform verifications, active donations, and verified food rescue impact.</p>
      </div>
      <a routerLink="/admin/verifications" class="btn btn-primary">Review Verification Queue</a>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />

    @if (loading()) {
      <app-skeleton-loader [count]="4" />
    } @else {
      <div class="stats-grid">
        <app-metric-card label="Pending Verifications" [value]="pendingCount()" tone="amber" />
        <app-metric-card label="Registered Donors" [value]="analytics()?.totalRegisteredDonors ?? 0" tone="blue" />
        <app-metric-card label="Registered Recipients" [value]="analytics()?.totalRegisteredRecipients ?? 0" tone="blue" />
        <app-metric-card label="Active Donations" [value]="analytics()?.totalActiveDonations ?? 0" tone="green" />
        <app-metric-card label="Completed Donations" [value]="analytics()?.totalCompletedDonations ?? 0" tone="green" />
        <app-metric-card
          label="Total Rescued Quantity"
          [value]="analytics()?.totalActualFoodRescued ?? 0"
          [hint]="analytics()?.estimatedImpact ? 'Est. ' + analytics()!.estimatedImpact.estimatedMealsSupported + ' meals' : null"
          tone="green"
        />
      </div>

      @if (analytics(); as a) {
        <div class="charts-grid">
          <app-bar-chart title="Rescued Food by Category" [data]="categoryBars()" />
          <app-bar-chart title="Monthly Platform Rescue Trend" [data]="trendBars()" />
        </div>

        <div class="charts-grid">
          <div class="card">
            <h2>Most Active Donors</h2>
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr><th>Donor</th><th>Handovers</th><th>Quantity</th></tr>
                </thead>
                <tbody>
                  @for (d of a.topDonors; track d.id) {
                    <tr>
                      <td><strong>{{ d.name }}</strong></td>
                      <td class="tabular-nums">{{ d.completedCount }}</td>
                      <td class="tabular-nums">{{ d.totalQuantity }}</td>
                    </tr>
                  } @empty {
                    <tr><td colspan="3">No completed donor handovers yet.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <h2>Most Active Recipients</h2>
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr><th>Organization</th><th>Collections</th><th>Quantity</th></tr>
                </thead>
                <tbody>
                  @for (r of a.topRecipients; track r.id) {
                    <tr>
                      <td><strong>{{ r.name }}</strong></td>
                      <td class="tabular-nums">{{ r.completedCount }}</td>
                      <td class="tabular-nums">{{ r.totalQuantity }}</td>
                    </tr>
                  } @empty {
                    <tr><td colspan="3">No completed recipient collections yet.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }

      <div class="quick-grid">
        <div class="card card-interactive">
          <h3>Verification Queue</h3>
          <p>Approve or reject pending donor and recipient organization applications.</p>
          <a routerLink="/admin/verifications" class="btn btn-outline btn-sm">Open Queue</a>
        </div>
        <div class="card card-interactive">
          <h3>Account Status Controls</h3>
          <p>Suspend or reactivate platform accounts using verified User IDs.</p>
          <a routerLink="/admin/users" class="btn btn-outline btn-sm">Manage Accounts</a>
        </div>
        <div class="card card-interactive">
          <h3>Donation &amp; Impact Reports</h3>
          <p>Filter platform history and exportable impact metrics by date range.</p>
          <a routerLink="/admin/reports" class="btn btn-outline btn-sm">View Reports</a>
        </div>
      </div>
    }
  `,
  styles: [`
    .charts-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.25rem; margin-bottom: 1.5rem; }
    .quick-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem; }
    h2 { margin: 0 0 1rem; font-size: 1.05rem; }
    h3 { margin: 0 0 0.45rem; font-size: 1rem; }
    p { color: var(--fb-muted); font-size: 0.88rem; margin: 0 0 1rem; }
  `]
})
export class AdminDashboardComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly analyticsService = inject(AnalyticsService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly pendingCount = signal(0);
  protected readonly analytics = signal<AdminAnalytics | null>(null);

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
      pending: this.adminService.getPendingVerifications(1, 1),
      analytics: this.analyticsService.getAdminAnalytics().pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ pending, analytics }) => {
        this.pendingCount.set(pending.totalCount);
        this.analytics.set(analytics);
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load admin overview.');
        this.loading.set(false);
      }
    });
  }
}
