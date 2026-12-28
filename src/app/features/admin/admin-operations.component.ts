import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { DonationStatus } from '../../core/models/enums';
import {
  AdminDonationItem,
  AdminService,
  AuditLogItem,
  FoodSafetyPolicyItem,
  ReliabilityAppealItem
} from '../../core/services/admin.service';
import {
  ComplaintFeedbackService,
  ComplaintItem
} from '../../core/services/complaint-feedback.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-admin-operations',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Platform Operations & Governance</h1>
        <p>Monitor donations, resolve complaints, configure food-safety holding policies, and inspect audit logs.</p>
      </div>
      <button type="button" class="btn btn-secondary" (click)="loadAll()">Refresh All</button>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />
    <app-alert-banner [message]="success()" type="success" (dismiss)="success.set(null)" />

    <div class="tab-strip" role="tablist">
      <button type="button" class="tab-pill" [class.active]="activeTab() === 'donations'" (click)="activeTab.set('donations')">
        Donations ({{ donations().length }})
      </button>
      <button type="button" class="tab-pill" [class.active]="activeTab() === 'complaints'" (click)="activeTab.set('complaints')">
        Complaints ({{ complaints().length }})
      </button>
      <button type="button" class="tab-pill" [class.active]="activeTab() === 'policies'" (click)="activeTab.set('policies')">
        Food Safety Policies ({{ policies().length }})
      </button>
      <button type="button" class="tab-pill" [class.active]="activeTab() === 'audit'" (click)="activeTab.set('audit')">
        Audit Logs ({{ auditLogs().length }})
      </button>
      <button type="button" class="tab-pill" [class.active]="activeTab() === 'reliability'" (click)="activeTab.set('reliability')">
        Reliability Appeals ({{ appeals().length }})
      </button>
    </div>

    @if (loading()) {
      <app-loading-spinner message="Loading operations console..." />
    } @else {
      @if (activeTab() === 'donations') {
        <div class="card table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Food Item</th>
                <th>Donor</th>
                <th>Category / Diet</th>
                <th>Quantity</th>
                <th>Pickup Deadline</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              @for (d of donations(); track d.donationId) {
                <tr>
                  <td><strong>{{ d.foodName }}</strong></td>
                  <td>{{ d.donorBusinessName }}</td>
                  <td>{{ d.category }} � {{ d.dietType }}</td>
                  <td>{{ d.quantity }} {{ d.unit }}</td>
                  <td>{{ d.pickupDeadline | date: 'short' }}</td>
                  <td>
                    <app-status-badge
                      [label]="donationBadge(d.status).label"
                      [tone]="donationBadge(d.status).tone"
                    />
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6">No donations recorded yet.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (activeTab() === 'complaints') {
        <div class="card table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Raised By</th>
                <th>Category</th>
                <th>Description</th>
                <th>Status</th>
                <th>Created</th>
                <th>Resolution</th>
              </tr>
            </thead>
            <tbody>
              @for (c of complaints(); track c.complaintId) {
                <tr>
                  <td><strong>{{ c.raisedByName || c.raisedByUserId }}</strong></td>
                  <td>{{ c.category }}</td>
                  <td>{{ c.description }}</td>
                  <td>
                    <app-status-badge
                      [label]="c.status"
                      [tone]="c.status === 'Resolved' ? 'green' : c.status === 'Dismissed' ? 'gray' : 'amber'"
                    />
                  </td>
                  <td>{{ c.createdAt | date: 'short' }}</td>
                  <td>
                    @if (c.status === 'Open' || c.status === 'UnderReview') {
                      <div class="resolve-row">
                        <input
                          type="text"
                          class="inline-input"
                          [ngModel]="resolutionNotes()[c.complaintId] ?? ''"
                          (ngModelChange)="setResolutionNote(c.complaintId, $event)"
                          placeholder="Resolution notes..."
                        />
                        <button type="button" class="btn btn-primary btn-sm" (click)="resolveComplaint(c, false)">
                          Resolve
                        </button>
                        <button type="button" class="btn btn-secondary btn-sm" (click)="resolveComplaint(c, true)">
                          Dismiss
                        </button>
                      </div>
                    } @else {
                      <span>{{ c.resolution || 'Closed' }}</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6">No complaints have been raised.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (activeTab() === 'policies') {
        <div class="card table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Food Category</th>
                <th>Max Holding Hours</th>
                <th>Active</th>
                <th>Effective From</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (p of policies(); track p.policyId) {
                <tr>
                  <td><strong>{{ p.foodCategory }}</strong></td>
                  <td>
                    <input
                      type="number"
                      min="1"
                      class="hours-input"
                      [ngModel]="policyHours()[p.policyId] ?? p.maxHoldingHours"
                      (ngModelChange)="setPolicyHours(p.policyId, $event)"
                    /> hrs
                  </td>
                  <td>
                    <input
                      type="checkbox"
                      [ngModel]="policyActive()[p.policyId] ?? p.isActive"
                      (ngModelChange)="setPolicyActive(p.policyId, $event)"
                    />
                  </td>
                  <td>{{ p.effectiveFrom | date: 'mediumDate' }}</td>
                  <td>
                    <button type="button" class="btn btn-primary btn-sm" (click)="savePolicy(p)">
                      Save Policy
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5">No food safety policies configured.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (activeTab() === 'reliability') {
        <div class="card table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Organization</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Adjusted Score (0-100)</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (a of appeals(); track a.appealId) {
                <tr>
                  <td><strong>{{ a.organizationName }}</strong></td>
                  <td>{{ a.reason }}</td>
                  <td>{{ a.status }}</td>
                  <td>
                    <input type="number" min="0" max="100" step="1" [value]="appealScores()[a.appealId] ?? ''" (input)="setAppealScore(a.appealId, $any($event.target).value)" placeholder="Optional" style="width:90px;" />
                  </td>
                  <td>
                    @if (a.status === 1 || a.status === 'Pending') {
                      <div style="display:flex;gap:0.4rem;">
                        <button type="button" class="btn btn-primary btn-sm" (click)="resolveAppeal(a, true)">Approve</button>
                        <button type="button" class="btn btn-danger btn-sm" (click)="resolveAppeal(a, false)">Reject</button>
                      </div>
                    } @else {
                      <span>{{ a.adminNotes ?? 'Resolved' }}</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5">No reliability appeals found.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (activeTab() === 'audit') {
        <div class="card filter-bar">
          <div class="form-field" style="max-width: 280px;">
            <label for="entityFilter">Filter by Entity Type</label>
            <select id="entityFilter" [ngModel]="auditEntityFilter()" (ngModelChange)="onAuditFilterChange($event)">
              <option value="">All Entities</option>
              <option value="User">User</option>
              <option value="Donor">Donor</option>
              <option value="RecipientOrganization">RecipientOrganization</option>
              <option value="Donation">Donation</option>
              <option value="DonationRequest">DonationRequest</option>
              <option value="Complaint">Complaint</option>
              <option value="Feedback">Feedback</option>
              <option value="FoodSafetyPolicy">FoodSafetyPolicy</option>
            </select>
          </div>
        </div>

        <div class="card table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Entity</th>
                <th>Action</th>
                <th>Actor User</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              @for (log of auditLogs(); track log.auditLogId) {
                <tr>
                  <td>{{ log.createdAt | date: 'short' }}</td>
                  <td><strong>{{ log.entityType }}</strong></td>
                  <td><app-status-badge [label]="log.action" tone="blue" /></td>
                  <td class="mono">{{ log.actorUserId ? log.actorUserId.slice(0, 8) + '...' : 'System' }}</td>
                  <td class="mono json-cell">{{ log.afterJson || log.beforeJson || '�' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="5">No audit logs found.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    }
  `,
  styles: [`
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; }
    .tab-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 1.25rem;
    }
    .tab-pill {
      padding: 0.5rem 1rem;
      border-radius: 999px;
      border: 1px solid var(--fb-border);
      background: #ffffff;
      font-weight: 600;
      font-size: 0.86rem;
      color: var(--fb-text-secondary);
      cursor: pointer;
      &.active {
        background: var(--fb-primary);
        border-color: var(--fb-primary);
        color: #ffffff;
      }
    }
    .filter-bar { margin-bottom: 1rem; padding: 1rem; }
    .resolve-row { display: flex; gap: 0.45rem; align-items: center; flex-wrap: wrap; }
    .inline-input {
      padding: 0.35rem 0.6rem;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      min-width: 170px;
    }
    .hours-input {
      width: 72px;
      padding: 0.32rem 0.5rem;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.78rem; }
    .json-cell { max-width: 320px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  `]
})
export class AdminOperationsComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly complaintService = inject(ComplaintFeedbackService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly activeTab = signal<'donations' | 'complaints' | 'policies' | 'audit' | 'reliability'>('donations');

  protected readonly donations = signal<AdminDonationItem[]>([]);
  protected readonly complaints = signal<ComplaintItem[]>([]);
  protected readonly policies = signal<FoodSafetyPolicyItem[]>([]);
  protected readonly auditLogs = signal<AuditLogItem[]>([]);
  protected readonly appeals = signal<ReliabilityAppealItem[]>([]);
  protected readonly appealScores = signal<Record<string, string>>({});
  protected readonly auditEntityFilter = signal('');

  protected readonly resolutionNotes = signal<Record<string, string>>({});
  protected readonly policyHours = signal<Record<string, number>>({});
  protected readonly policyActive = signal<Record<string, boolean>>({});

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      donations: this.adminService.getDonations({ pageSize: 50 }).pipe(catchError(() => of(null))),
      complaints: this.complaintService.getAdminComplaints(undefined, 1, 50).pipe(catchError(() => of(null))),
      policies: this.adminService.getFoodSafetyPolicies().pipe(catchError(() => of([] as FoodSafetyPolicyItem[]))),
      auditLogs: this.adminService.getAuditLogs({ entityType: this.auditEntityFilter() || undefined, pageSize: 50 }).pipe(catchError(() => of(null))),
      appeals: this.adminService.getReliabilityAppeals(undefined, 1, 50).pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ donations, complaints, policies, auditLogs, appeals }) => {
        this.appeals.set(appeals?.items ?? []);
        this.donations.set(donations?.items ?? []);
        this.complaints.set(complaints?.items ?? []);
        this.policies.set(policies);
        this.auditLogs.set(auditLogs?.items ?? []);

        const hoursMap: Record<string, number> = {};
        const activeMap: Record<string, boolean> = {};
        for (const p of policies) {
          hoursMap[p.policyId] = p.maxHoldingHours;
          activeMap[p.policyId] = p.isActive;
        }
        this.policyHours.set(hoursMap);
        this.policyActive.set(activeMap);
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load operations data.');
        this.loading.set(false);
      }
    });
  }

  onAuditFilterChange(entityType: string): void {
    this.auditEntityFilter.set(entityType);
    this.adminService.getAuditLogs({ entityType: entityType || undefined, pageSize: 50 }).subscribe({
      next: (res) => this.auditLogs.set(res.items),
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to filter audit logs.')
    });
  }

  setResolutionNote(complaintId: string, text: string): void {
    this.resolutionNotes.update((m) => ({ ...m, [complaintId]: text }));
  }

  resolveComplaint(complaint: ComplaintItem, dismiss: boolean): void {
    const note = (this.resolutionNotes()[complaint.complaintId] ?? '').trim();
    if (!note) {
      this.error.set('Please enter resolution notes before closing a complaint.');
      return;
    }

    this.complaintService.resolveComplaint(complaint.complaintId, note, dismiss).subscribe({
      next: () => {
        this.success.set(`Complaint ${dismiss ? 'dismissed' : 'resolved'}.`);
        this.loadAll();
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to update complaint.')
    });
  }

  setPolicyHours(policyId: string, hours: number): void {
    this.policyHours.update((m) => ({ ...m, [policyId]: Number(hours) }));
  }

  setPolicyActive(policyId: string, active: boolean): void {
    this.policyActive.update((m) => ({ ...m, [policyId]: active }));
  }

  savePolicy(policy: FoodSafetyPolicyItem): void {
    const hours = this.policyHours()[policy.policyId] ?? policy.maxHoldingHours;
    const isActive = this.policyActive()[policy.policyId] ?? policy.isActive;
    this.adminService.updateFoodSafetyPolicy(policy.policyId, hours, isActive).subscribe({
      next: () => {
        this.success.set(`Policy for ${policy.foodCategory} updated.`);
        this.loadAll();
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to update food safety policy.')
    });
  }

  setAppealScore(appealId: string, val: string): void {
    this.appealScores.update((m) => ({ ...m, [appealId]: val }));
  }

  resolveAppeal(appeal: ReliabilityAppealItem, approve: boolean): void {
    const rawScore = this.appealScores()[appeal.appealId];
    const score = rawScore !== undefined && rawScore !== '' ? Number(rawScore) : null;
    const notes = approve ? 'Appeal approved by administrator.' : 'Appeal rejected by administrator.';
    this.adminService.resolveReliabilityAppeal(appeal.appealId, approve, notes, score).subscribe({
      next: () => {
        this.success.set('Reliability appeal ' + (approve ? 'approved' : 'rejected') + '.');
        this.loadAll();
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Failed to resolve reliability appeal.')
    });
  }

  protected donationBadge(status: DonationStatus) {
    return StatusBadgeComponent.forDonationStatus(status);
  }
}