import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AlertBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-card">
      <div class="auth-heading">
        <h1>Welcome back</h1>
        <p>Sign in to your Donor, Recipient, or Administrator workspace.</p>
      </div>

      <app-alert-banner
        [message]="errorMessage()"
        [details]="errorDetails()"
        type="error"
        (dismiss)="clearError()"
      />

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="form-field">
          <label for="email">Email Address</label>
          <input
            id="email"
            type="email"
            formControlName="email"
            autocomplete="email"
            placeholder="you@organization.org"
          />
          @if (form.controls.email.touched && form.controls.email.invalid) {
            <span class="field-error">Please enter a valid email address.</span>
          }
        </div>

        <div class="form-field">
          <label for="password">Password</label>
          <div class="password-wrap">
            <input
              id="password"
              [type]="showPassword() ? 'text' : 'password'"
              formControlName="password"
              autocomplete="current-password"
              placeholder="Enter your password"
            />
            <button
              type="button"
              class="toggle-pw"
              (click)="showPassword.set(!showPassword())"
              [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
            >
              {{ showPassword() ? 'Hide' : 'Show' }}
            </button>
          </div>
          @if (form.controls.password.touched && form.controls.password.invalid) {
            <span class="field-error">Password is required.</span>
          }
        </div>

        <button type="submit" class="btn btn-primary submit-btn" [disabled]="loading()">
          {{ loading() ? 'Signing in...' : 'Sign In' }}
        </button>
      </form>

      <div class="admin-hint">
        <strong>Administrator Access:</strong> Admin accounts are provisioned directly rather than self-registered.
        Sign in with your admin credentials to open the Admin Panel.
      </div>

      <p class="footer-link">
        New to FoodBridge? <a routerLink="/register">Create an account</a>
      </p>
    </div>
  `,
  styles: [`
    .auth-heading { margin-bottom: 1.5rem; }
    h1 { margin: 0 0 0.35rem; font-size: 1.6rem; color: #0f172a; }
    .auth-heading p { margin: 0; color: var(--fb-muted); font-size: 0.92rem; }
    .password-wrap {
      position: relative;
      display: flex;
      align-items: center;
      input { padding-right: 4rem; }
    }
    .toggle-pw {
      position: absolute;
      right: 0.65rem;
      background: transparent;
      border: none;
      color: var(--fb-primary);
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
    }
    .submit-btn { width: 100%; padding: 0.7rem 1rem; font-size: 0.95rem; margin-top: 0.25rem; }
    .admin-hint {
      margin-top: 1.25rem;
      padding: 0.75rem 0.9rem;
      background: #f8fafc;
      border: 1px solid var(--fb-border);
      border-radius: 8px;
      font-size: 0.82rem;
      color: var(--fb-muted);
    }
    .footer-link { margin: 1.25rem 0 0; text-align: center; font-size: 0.9rem; color: var(--fb-muted); }
    .footer-link a { color: var(--fb-primary); font-weight: 600; text-decoration: none; }
  `]
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly loading = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly errorDetails = signal<string[] | undefined>(undefined);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  clearError(): void {
    this.errorMessage.set(null);
    this.errorDetails.set(undefined);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.clearError();

    this.authService.login(this.form.getRawValue()).subscribe({
      next: (auth) => {
        this.loading.set(false);
        void this.router.navigate([this.authService.getDashboardRouteForRole(auth.role)]);
      },
      error: (err: NormalizedApiError) => {
        this.loading.set(false);
        this.errorMessage.set(err?.message ?? 'Unable to sign in.');
        this.errorDetails.set(err?.details);
      }
    });
  }
}
