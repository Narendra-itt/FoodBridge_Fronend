import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { AccountStatus, UserRole } from '../../core/models/enums';
import { AdminService, AdminUserItem } from '../../core/services/admin.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    AlertBannerComponent,
    ConfirmDialogComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>User & Account Management</h1>
        <p>Search registered users, filter by role or status, and suspend or reactivate accounts.</p>
      </div>
      <button type="button" class="btn btn-secondary" (click)="loadUsers()">Refresh</button>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />
    <app-alert-banner [message]="success()" type="success" (dismiss)="success.set(null)" />

    <div class="card filter-card">
      <div class="form-grid">
        <div class="form-field">
          <label for="userSearch">Search Name / Email</label>
          <input
            id="userSearch"
            type="search"
            [ngModel]="searchText()"
            (ngModelChange)="searchText.set($event)"
            placeholder="Filter by name or email..."
          />
        </div>
        <div class="form-field">
          <label for="roleFilter">Role</label>
          <select id="roleFilter" [ngModel]="roleFilter()" (ngModelChange)="onFilterChange('role', $event)">
            <option value="">All Roles</option>
            <option value="Donor">Donor</option>
            <option value="RecipientOrganization">Recipient NGO</option>
            <option value="Admin">Admin</option>
          </select>
        </div>
        <div class="form-field">
          <label for="statusFilter">Account Status</label>
          <select id="statusFilter" [ngModel]="statusFilter()" (ngModelChange)="onFilterChange('status', $event)">
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="PendingVerification">Pending Verification</option>
            <option value="Suspended">Suspended</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>
    </div>

    @if (loading()) {
      <app-loading-spinner message="Loading platform users..." />
    } @else {
      <div class="card table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (user of filteredUsers(); track user.userId) {
              <tr>
                <td><strong>{{ user.name }}</strong></td>
                <td>{{ user.email }}</td>
                <td>{{ roleLabel(user.role) }}</td>
                <td>
                  <app-status-badge
                    [label]="statusBadge(user.accountStatus).label"
                    [tone]="statusBadge(user.accountStatus).tone"
                  />
                </td>
                <td>{{ user.createdAt | date: 'mediumDate' }}</td>
                <td>
                  @if (user.role !== UserRole.Admin) {
                    @if (user.accountStatus === AccountStatus.Suspended) {
                      <button type="button" class="btn btn-primary btn-sm" (click)="askConfirm(user, 'reactivate')">
                        Reactivate
                      </button>
                    } @else if (user.accountStatus === AccountStatus.Active) {
                      <button type="button" class="btn btn-danger btn-sm" (click)="askConfirm(user, 'suspend')">
                        Suspend
                      </button>
                    } @else {
                      <span class="muted">�</span>
                    }
                  } @else {
                    <span class="muted">Protected</span>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6">No users match the selected filters.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }

    <div class="card" style="margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem;"><input id="cancelListingsChk" type="checkbox" [checked]="cancelActiveListingsOnSuspend()" (change)="cancelActiveListingsOnSuspend.set($any($event.target).checked)" /><label for="cancelListingsChk">When suspending a donor, immediately cancel their active listings and notify recipients</label></div>

    <app-confirm-dialog
      [open]="pendingTarget() !== null"
      [title]="pendingAction() === 'suspend' ? 'Suspend User Account' : 'Reactivate User Account'"
      [message]="pendingTarget()
        ? (pendingAction() === 'suspend'
          ? 'Suspend ' + pendingTarget()!.name + ' (' + pendingTarget()!.email + ')? This immediately blocks new listings and requests.'
          : 'Reactivate ' + pendingTarget()!.name + ' (' + pendingTarget()!.email + ')?')
        : ''"
      [destructive]="pendingAction() === 'suspend'"
      (confirmed)="confirmAction()"
      (cancelled)="pendingTarget.set(null)"
    />
  `,
  styles: [`
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; }
    .filter-card { margin-bottom: 1.25rem; }
    .muted { color: var(--fb-muted); font-size: 0.82rem; }
  `]
})
export class AdminUsersComponent implements OnInit {
  private readonly adminService = inject(AdminService);

  protected readonly UserRole = UserRole;
  protected readonly AccountStatus = AccountStatus;
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly users = signal<AdminUserItem[]>([]);
  protected readonly searchText = signal('');
  protected readonly roleFilter = signal('');
  protected readonly statusFilter = signal('');
  protected readonly pendingTarget = signal<AdminUserItem | null>(null);
  protected readonly pendingAction = signal<'suspend' | 'reactivate'>('suspend');
  protected readonly cancelActiveListingsOnSuspend = signal(false);

  protected readonly filteredUsers = computed(() => {
    const q = this.searchText().trim().toLowerCase();
    if (!q) return this.users();
    return this.users().filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  onFilterChange(kind: 'role' | 'status', value: string): void {
    if (kind === 'role') this.roleFilter.set(value);
    else this.statusFilter.set(value);
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.error.set(null);
    this.adminService
      .getUsers({
        role: this.roleFilter() || undefined,
        status: this.statusFilter() || undefined,
        pageSize: 50
      })
      .subscribe({
        next: (res) => {
          this.users.set(res.items);
          this.loading.set(false);
        },
        error: (err: NormalizedApiError) => {
          this.error.set(err?.message ?? 'Failed to load users.');
          this.loading.set(false);
        }
      });
  }

  askConfirm(user: AdminUserItem, action: 'suspend' | 'reactivate'): void {
    this.pendingTarget.set(user);
    this.pendingAction.set(action);
  }

  confirmAction(): void {
    const user = this.pendingTarget();
    const action = this.pendingAction();
    this.pendingTarget.set(null);
    if (!user) return;

    this.error.set(null);
    this.success.set(null);

    const req$ =
      action === 'suspend'
        ? this.adminService.suspendUser(user.userId, this.cancelActiveListingsOnSuspend())
        : this.adminService.reactivateUser(user.userId);

    req$.subscribe({
      next: (res) => {
        this.success.set(`${user.name} status updated to ${res.accountStatus}.`);
        this.loadUsers();
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to update user status.');
      }
    });
  }

  protected roleLabel(role: UserRole): string {
    return StatusBadgeComponent.forRole(role);
  }

  protected statusBadge(status: AccountStatus) {
    return StatusBadgeComponent.forAccountStatus(status);
  }
}