import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { DonationHistoryItem, ImpactReport } from '../../core/models/donation.models';
import { UserRole } from '../../core/models/enums';
import { AdminAnalytics, DonorAnalytics, RecipientAnalytics } from '../../core/models/phase4.models';
import { AnalyticsService } from '../../core/services/phase4.services';
import { ReportService } from '../../core/services/report.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { BarChartComponent, BarChartDatum } from '../../shared/components/bar-chart.component';
import { MetricCardComponent } from '../../shared/components/metric-card.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    AlertBannerComponent,
    BarChartComponent,
    MetricCardComponent,
    SkeletonLoaderComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Analytics &amp; Impact Reports</h1>
        <p>Verified rescued quantities are displayed separately from configurable impact estimates.</p>
      </div>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />

    <form class="card filter-card" [formGroup]="filterForm" (ngSubmit)="loadReports()">
      <div class="form-grid">
        <div class="form-field">
          <label for="from">From Date</label>
          <input id="from" type="date" formControlName="from" />
        </div>
        <div class="form-field">
          <label for="to">To Date</label>
          <input id="to" type="date" formControlName="to" />
        </div>
      </div>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;"><button type="submit" class="btn btn-primary btn-sm">Apply Date Filter</button><button type="button" class="btn btn-secondary btn-sm" (click)="downloadDonationsCsv()">Export Donations CSV</button><button type="button" class="btn btn-secondary btn-sm" (click)="downloadImpactCsv()">Export Impact CSV</button></div>
    </form>

    @if (loading()) {
      <app-skeleton-loader [count]="4" />
    } @else {
      <div class="stats-grid">
        <app-metric-card label="Completed Donations" [value]="impact()?.completedDonationsCount ?? 0" tone="green" />
        <app-metric-card label="Completed Handovers" [value]="impact()?.completedRequestsCount ?? 0" tone="blue" />
        <app-metric-card label="Actual Rescued Quantity" [value]="impact()?.totalRescuedQuantity ?? 0" tone="green" />
        @if (estimatedImpact(); as est) {
          <app-metric-card label="Estimated Meals Supported" [value]="est.estimatedMealsSupported" hint="Estimated value" tone="amber" />
          <app-metric-card label="Estimated CO2e Prevented (kg)" [value]="est.estimatedCo2PreventedKg" hint="Estimated value" tone="amber" />
        }
      </div>

      @if (estimatedImpact(); as est) {
        <p class="est-note">? {{ est.methodologyNote }}</p>
      }

      <div class="charts-grid">
        <app-bar-chart title="Category Distribution" [data]="categoryBars()" />
        <app-bar-chart title="Monthly Rescued Trend" [data]="trendBars()" />
      </div>

      <div class="card table-responsive">
        <h2>Donation &amp; Collection History</h2>
        <table class="data-table">
          <thead>
            <tr>
              <th>Food</th>
              <th>Category</th>
              <th>Quantity</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            @for (row of history(); track row.id) {
              <tr>
                <td><strong>{{ row.foodName || '�' }}</strong></td>
                <td>{{ row.category || '�' }}</td>
                <td class="tabular-nums">{{ row.quantity }} {{ row.unit }}</td>
                <td>{{ row.status }}</td>
                <td>{{ row.timestamp | date: 'medium' }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5">No records found for the selected date range.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [`
    .filter-card { margin-bottom: 1.5rem; }
    .charts-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.25rem; margin-bottom: 1.5rem; }
    h2 { margin-top: 0; font-size: 1.1rem; }
    .est-note { color: var(--fb-muted); font-size: 0.84rem; margin: -0.5rem 0 1.25rem; }
  `]
})
export class ReportsPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly reportService = inject(ReportService);
  private readonly analyticsService = inject(AnalyticsService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly impact = signal<ImpactReport | null>(null);
  protected readonly history = signal<DonationHistoryItem[]>([]);
  protected readonly donorAnalytics = signal<DonorAnalytics | null>(null);
  protected readonly recipientAnalytics = signal<RecipientAnalytics | null>(null);
  protected readonly adminAnalytics = signal<AdminAnalytics | null>(null);
  protected readonly estimatedImpact = signal<DonorAnalytics['estimatedImpact'] | null>(null);

  protected readonly categoryBars = computed<BarChartDatum[]>(() => {
    const cats =
      this.donorAnalytics()?.categories ??
      this.recipientAnalytics()?.categories ??
      this.adminAnalytics()?.categories ??
      [];
    return cats.map((c) => ({ label: c.category, value: c.totalQuantity }));
  });

  protected readonly trendBars = computed<BarChartDatum[]>(() => {
    const trends =
      this.donorAnalytics()?.monthlyTrends ??
      this.recipientAnalytics()?.monthlyTrends ??
      this.adminAnalytics()?.monthlyTrends ??
      [];
    return trends.map((t) => ({
      label: `${t.year}-${String(t.month).padStart(2, '0')}`,
      value: t.rescuedQuantity
    }));
  });

  readonly filterForm = this.fb.nonNullable.group({
    from: [''],
    to: ['']
  });

  ngOnInit(): void {
    this.loadReports();
  }

  loadReports(): void {
    this.loading.set(true);
    this.error.set(null);
    const { from, to } = this.filterForm.getRawValue();
    const fromIso = from ? new Date(from).toISOString() : null;
    const toIso = to ? new Date(to).toISOString() : null;
    const role = this.authService.currentRole();

    forkJoin({
      impact: this.reportService.getImpactReport({ from: fromIso, to: toIso }),
      history: this.reportService.getDonationHistory({ from: fromIso, to: toIso, pageNumber: 1, pageSize: 50 }),
      donor: role === UserRole.Donor ? this.analyticsService.getDonorAnalytics(fromIso, toIso) : of(null),
      recipient: role === UserRole.RecipientOrganization ? this.analyticsService.getRecipientAnalytics(fromIso, toIso) : of(null),
      admin: role === UserRole.Admin ? this.analyticsService.getAdminAnalytics(fromIso, toIso) : of(null)
    }).subscribe({
      next: ({ impact, history, donor, recipient, admin }) => {
        this.impact.set(impact);
        this.history.set(history.items);
        this.donorAnalytics.set(donor);
        this.recipientAnalytics.set(recipient);
        this.adminAnalytics.set(admin);
        this.estimatedImpact.set(donor?.estimatedImpact ?? recipient?.estimatedImpact ?? admin?.estimatedImpact ?? null);
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load reports.');
        this.loading.set(false);
      }
    });
  }

  downloadDonationsCsv(): void {
    const raw = this.filterForm.getRawValue();
    this.reportService.exportDonationsCsv({
      from: raw.from ? new Date(raw.from).toISOString() : null,
      to: raw.to ? new Date(raw.to).toISOString() : null
    }).subscribe({
      next: (b) => this.triggerDownload(b, 'donations-report.csv'),
      error: (e: NormalizedApiError) => this.error.set(e?.message ?? 'Failed to export donations CSV.')
    });
  }

  downloadImpactCsv(): void {
    const raw = this.filterForm.getRawValue();
    this.reportService.exportImpactCsv({
      from: raw.from ? new Date(raw.from).toISOString() : null,
      to: raw.to ? new Date(raw.to).toISOString() : null
    }).subscribe({
      next: (b) => this.triggerDownload(b, 'impact-report.csv'),
      error: (e: NormalizedApiError) => this.error.set(e?.message ?? 'Failed to export impact CSV.')
    });
  }

  private triggerDownload(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }
}
