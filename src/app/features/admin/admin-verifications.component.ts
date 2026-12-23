import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { PendingVerification } from '../../core/models/account.models';
import { UserRole } from '../../core/models/enums';
import { AdminService } from '../../core/services/admin.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { ToastService } from '../../shared/components/toast.component';

@Component({
  selector: 'app-admin-verifications',
  standalone: true,
  imports: [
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
        <h1>Verification Queue</h1>
        <p>Review, approve, or reject pending donor and recipient organization profiles.</p>
      </div>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />

    <div class="toolbar">
      <div class="pill-tabs" role="tablist">
        <button type="button" class="pill-tab" [class.active]="roleFilter() === 'all'" (click)="roleFilter.set('all')">All</button>
        <button type="button" class="pill-tab" [class.active]="roleFilter() === 'donor'" (click)="roleFilter.set('donor')">Donors</button>
        <button type="button" class="pill-tab" [class.active]="roleFilter() === 'recipient'" (click)="roleFilter.set('recipient')">Recipients</button>
      </div>
      <input
        type="search"
        class="search-input"
        placeholder="Search organization..."
        [ngModel]="searchQuery()"
        (ngModelChange)="searchQuery.set($event)"
        aria-label="Search pending verifications"
      />
    </div>

    @if (loading()) {
      <app-skeleton-loader [count]="3" />
    } @else if (filteredItems().length === 0) {
      <app-empty-state title="No pending verifications" description="All submitted accounts matching this filter have been reviewed." />
    } @else {
      <div class="card table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Organization / Business</th>
              <th>Role</th>
              <th>Status</th>
              <th>Rejection Reason (if rejecting)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (item of filteredItems(); track item.profileId) {
              <tr>
                <td>
                  <strong>{{ item.organizationOrBusinessName }}</strong>
                  <div class="sub-id">User ID: {{ item.userId }}</div>
                </td>
                <td>{{ roleLabel(item.role) }}</td>
                <td><app-status-badge label="Pending Verification" tone="amber" /></td>
                <td>
                  <input
                    type="text"
                    class="reason-input"
                    placeholder="Reason for rejection..."
                    [ngModel]="rejectionReasons()[item.profileId] || ''"
                    (ngModelChange)="setReason(item.profileId, $event)"
                  />
                </td>
                <td>
                  <div class="actions-row">
                    <button type="button" class="btn btn-primary btn-sm" (click)="askConfirm('approve', item)">
                      Approve
                    </button>
                    <button type="button" class="btn btn-danger btn-sm" (click)="askConfirm('reject', item)">
                      Reject
                    </button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }

    <app-confirm-dialog
      [open]="pendingAction() !== null"
      [title]="pendingAction()?.type === 'approve' ? 'Approve Verification' : 'Reject Verification'"
      [message]="pendingAction()?.type === 'approve'
        ? 'Approve this organization and activate its account?'
        : 'Reject this organization verification request?'"
      [destructive]="pendingAction()?.type === 'reject'"
      (confirmed)="confirmAction()"
      (cancelled)="pendingAction.set(null)"
    />
  `,
  styles: [`
    .toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 0.5rem; }
    .search-input, .reason-input {
      padding: 0.45rem 0.7rem;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.86rem;
      background: #ffffff;
    }
    .reason-input { width: 220px; }
    .sub-id { font-size: 0.74rem; color: var(--fb-muted); font-family: monospace; margin-top: 0.15rem; }
  `]
})
export class AdminVerificationsComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly items = signal<PendingVerification[]>([]);
  protected readonly roleFilter = signal<'all' | 'donor' | 'recipient'>('all');
  protected readonly searchQuery = signal('');
  protected readonly rejectionReasons = signal<Record<string, string>>({});
  protected readonly pendingAction = signal<{ type: 'approve' | 'reject'; item: PendingVerification } | null>(null);

  protected readonly filteredItems = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const filter = this.roleFilter();
    return this.items().filter((i) => {
      if (q && !i.organizationOrBusinessName.toLowerCase().includes(q)) return false;
      if (filter === 'donor') return i.role === UserRole.Donor;
      if (filter === 'recipient') return i.role === UserRole.RecipientOrganization;
      return true;
    });
  });

  ngOnInit(): void {
    this.loadPending();
  }

  loadPending(): void {
    this.loading.set(true);
    this.adminService.getPendingVerifications(1, 50).subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load pending verifications.');
        this.loading.set(false);
      }
    });
  }

  setReason(profileId: string, reason: string): void {
    this.rejectionReasons.update((m) => ({ ...m, [profileId]: reason }));
  }

  askConfirm(type: 'approve' | 'reject', item: PendingVerification): void {
    if (type === 'reject' && !(this.rejectionReasons()[item.profileId] ?? '').trim()) {
      this.error.set('Please enter a rejection reason before rejecting.');
      return;
    }
    this.pendingAction.set({ type, item });
  }

  confirmAction(): void {
    const action = this.pendingAction();
    this.pendingAction.set(null);
    if (!action) return;

    if (action.type === 'approve') {
      this.adminService.approveVerification(action.item.profileId).subscribe({
        next: () => {
          this.toast.show(`Approved '${action.item.organizationOrBusinessName}'.`, 'success');
          this.loadPending();
        },
        error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Approval failed.')
      });
    } else {
      const reason = this.rejectionReasons()[action.item.profileId] ?? '';
      this.adminService.rejectVerification(action.item.profileId, { reason }).subscribe({
        next: () => {
          this.toast.show(`Rejected '${action.item.organizationOrBusinessName}'.`, 'info');
          this.loadPending();
        },
        error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Rejection failed.')
      });
    }
  }

  protected roleLabel(role: PendingVerification['role']): string {
    return StatusBadgeComponent.forRole(role);
  }
}
