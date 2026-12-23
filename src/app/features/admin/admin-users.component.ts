import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { AccountStatus } from '../../core/models/enums';
import { AdminService } from '../../core/services/admin.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [ReactiveFormsModule, AlertBannerComponent, ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>User Account Status Management</h1>
        <p>Suspend or reactivate user accounts by User ID.</p>
      </div>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />
    <app-alert-banner [message]="success()" type="success" (dismiss)="success.set(null)" />

    <form class="card" [formGroup]="form" novalidate>
      <div class="form-field">
        <label for="userId">Target User ID (GUID)</label>
        <input id="userId" type="text" formControlName="userId" placeholder="00000000-0000-0000-0000-000000000000" />
        @if (form.controls.userId.touched && form.controls.userId.invalid) {
          <span class="field-error">A valid User ID is required.</span>
        }
      </div>

      <div class="actions-row">
        <button type="button" class="btn btn-danger" (click)="askConfirm('suspend')">Suspend Account</button>
        <button type="button" class="btn btn-primary" (click)="askConfirm('reactivate')">Reactivate Account</button>
      </div>
    </form>

    <app-confirm-dialog
      [open]="pendingAction() !== null"
      [title]="pendingAction() === 'suspend' ? 'Suspend User Account' : 'Reactivate User Account'"
      [message]="pendingAction() === 'suspend'
        ? 'Suspending this account will immediately block new listings and requests.'
        : 'Reactivate this suspended user account?'"
      [destructive]="pendingAction() === 'suspend'"
      (confirmed)="confirmAction()"
      (cancelled)="pendingAction.set(null)"
    />
  `
})
export class AdminUsersComponent {
  private readonly fb = inject(FormBuilder);
  private readonly adminService = inject(AdminService);

  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly pendingAction = signal<'suspend' | 'reactivate' | null>(null);

  readonly form = this.fb.nonNullable.group({
    userId: ['', [Validators.required]]
  });

  askConfirm(action: 'suspend' | 'reactivate'): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.pendingAction.set(action);
  }

  confirmAction(): void {
    const action = this.pendingAction();
    this.pendingAction.set(null);
    if (!action) return;

    const userId = this.form.controls.userId.value.trim();
    const req$ =
      action === 'suspend'
        ? this.adminService.suspendUser(userId)
        : this.adminService.reactivateUser(userId);

    req$.subscribe({
      next: (res) => {
        this.error.set(null);
        this.success.set(`User ${res.userId} is now ${AccountStatus[res.accountStatus]}.`);
      },
      error: (err: NormalizedApiError) => this.error.set(err?.message ?? 'Operation failed.')
    });
  }
}
