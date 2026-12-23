import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { UserRole } from '../../core/models/enums';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AlertBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-card">
      <div class="auth-heading">
        <h1>Create your FoodBridge account</h1>
        <p>Donor and recipient profiles require administrator verification before trading.</p>
      </div>

      <app-alert-banner
        [message]="errorMessage()"
        [details]="errorDetails()"
        type="error"
        (dismiss)="clearError()"
      />
      <app-alert-banner [message]="successMessage()" type="success" [dismissible]="false" />

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="role-tabs" role="radiogroup" aria-label="Account role">
          <button
            type="button"
            class="role-tab"
            [class.active]="selectedRole() === UserRole.Donor"
            (click)="selectRole(UserRole.Donor)"
          >
            <strong>Food Donor</strong>
            <span>Restaurants, hotels, caterers</span>
          </button>
          <button
            type="button"
            class="role-tab"
            [class.active]="selectedRole() === UserRole.RecipientOrganization"
            (click)="selectRole(UserRole.RecipientOrganization)"
          >
            <strong>Recipient Organization</strong>
            <span>NGOs, shelters, community kitchens</span>
          </button>
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label for="name">Contact Name</label>
            <input id="name" type="text" formControlName="name" placeholder="Full name" />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <span class="field-error">Contact name is required.</span>
            }
          </div>

          <div class="form-field">
            <label for="email">Email Address</label>
            <input id="email" type="email" formControlName="email" placeholder="you@organization.org" />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <span class="field-error">Valid email is required.</span>
            }
          </div>
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label for="orgName">
              {{ selectedRole() === UserRole.Donor ? 'Business Name' : 'Organization Name' }}
            </label>
            <input id="orgName" type="text" formControlName="organizationOrBusinessName" />
            @if (form.controls.organizationOrBusinessName.touched && form.controls.organizationOrBusinessName.invalid) {
              <span class="field-error">This field is required.</span>
            }
          </div>

          <div class="form-field">
            <label for="password">Password (min 8 characters)</label>
            <div class="password-wrap">
              <input
                id="password"
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="password"
                placeholder="At least 8 characters"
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
              <span class="field-error">Password must be at least 8 characters.</span>
            }
          </div>
        </div>

        @if (selectedRole() === UserRole.RecipientOrganization) {
          <div class="form-grid">
            <div class="form-field">
              <label for="capacity">Daily Meal Capacity</label>
              <input id="capacity" type="number" min="1" formControlName="capacity" />
              @if (form.controls.capacity.touched && form.controls.capacity.invalid) {
                <span class="field-error">Capacity must be at least 1.</span>
              }
            </div>

            <div class="form-field">
              <label for="radius">Service Radius (km)</label>
              <input id="radius" type="number" min="1" formControlName="serviceRadiusKm" />
              @if (form.controls.serviceRadiusKm.touched && form.controls.serviceRadiusKm.invalid) {
                <span class="field-error">Service radius must be greater than 0.</span>
              }
            </div>

            <div class="form-field">
              <label for="capability">Collection Capability</label>
              <select id="capability" formControlName="collectionCapability">
                <option value="SelfPickup">Self Pickup</option>
                <option value="InsulatedVehicle">Insulated Vehicle</option>
                <option value="RefrigeratedVan">Refrigerated Van</option>
              </select>
            </div>
          </div>
        }

        <div class="form-field">
          <label for="address">Primary Address (optional)</label>
          <input id="address" type="text" formControlName="address" placeholder="Street, City" />
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label for="lat">Latitude (optional)</label>
            <input id="lat" type="number" step="0.000001" formControlName="latitude" />
          </div>
          <div class="form-field">
            <label for="lng">Longitude (optional)</label>
            <input id="lng" type="number" step="0.000001" formControlName="longitude" />
          </div>
        </div>

        <button type="submit" class="btn btn-primary submit-btn" [disabled]="loading()">
          {{ loading() ? 'Submitting registration...' : 'Create Account' }}
        </button>
      </form>

      <p class="footer-link">
        Already registered? <a routerLink="/login">Sign in</a>
      </p>
    </div>
  `,
  styles: [`
    .auth-heading { margin-bottom: 1.25rem; }
    h1 { margin: 0 0 0.35rem; font-size: 1.55rem; color: #0f172a; }
    .auth-heading p { margin: 0; color: var(--fb-muted); font-size: 0.9rem; }
    .role-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 0.65rem; margin-bottom: 1.25rem; }
    .role-tab {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.15rem;
      padding: 0.75rem 0.9rem;
      border-radius: 10px;
      border: 1.5px solid var(--fb-border);
      background: #f8fafc;
      text-align: left;
      cursor: pointer;
      strong { font-size: 0.9rem; color: #0f172a; }
      span { font-size: 0.78rem; color: var(--fb-muted); }
      &.active {
        background: var(--fb-light-green);
        border-color: var(--fb-primary);
        strong { color: var(--fb-primary); }
      }
    }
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
    .footer-link { margin: 1.25rem 0 0; text-align: center; font-size: 0.9rem; color: var(--fb-muted); }
    .footer-link a { color: var(--fb-primary); font-weight: 600; text-decoration: none; }
    @media (max-width: 520px) {
      .role-tabs { grid-template-columns: 1fr; }
    }
  `]
})
export class RegisterComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  protected readonly UserRole = UserRole;
  protected readonly selectedRole = signal<UserRole>(UserRole.Donor);
  protected readonly loading = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly errorDetails = signal<string[] | undefined>(undefined);
  protected readonly successMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    organizationOrBusinessName: ['', [Validators.required]],
    capacity: [50 as number | null],
    serviceRadiusKm: [10 as number | null],
    collectionCapability: ['SelfPickup'],
    address: [''],
    latitude: [null as number | null],
    longitude: [null as number | null]
  });

  ngOnInit(): void {
    const roleParam = this.route.snapshot.queryParamMap.get('role');
    if (roleParam === 'recipient') {
      this.selectRole(UserRole.RecipientOrganization);
    }
  }

  clearError(): void {
    this.errorMessage.set(null);
    this.errorDetails.set(undefined);
  }

  selectRole(role: UserRole): void {
    this.selectedRole.set(role);
    if (role === UserRole.RecipientOrganization) {
      this.form.controls.capacity.setValidators([Validators.required, Validators.min(1)]);
      this.form.controls.serviceRadiusKm.setValidators([Validators.required, Validators.min(0.1)]);
    } else {
      this.form.controls.capacity.clearValidators();
      this.form.controls.serviceRadiusKm.clearValidators();
    }
    this.form.controls.capacity.updateValueAndValidity();
    this.form.controls.serviceRadiusKm.updateValueAndValidity();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.clearError();
    this.successMessage.set(null);

    const raw = this.form.getRawValue();
    this.authService
      .register({
        name: raw.name ?? '',
        email: raw.email ?? '',
        password: raw.password ?? '',
        role: this.selectedRole(),
        organizationOrBusinessName: raw.organizationOrBusinessName ?? '',
        capacity: this.selectedRole() === UserRole.RecipientOrganization ? raw.capacity : null,
        serviceRadiusKm: this.selectedRole() === UserRole.RecipientOrganization ? raw.serviceRadiusKm : null,
        collectionCapability: this.selectedRole() === UserRole.RecipientOrganization ? raw.collectionCapability : null,
        address: raw.address || null,
        latitude: raw.latitude,
        longitude: raw.longitude
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.successMessage.set(
            'Registration successful! Your account is Pending Verification by an administrator.'
          );
          this.form.reset({ capacity: 50, serviceRadiusKm: 10, collectionCapability: 'SelfPickup' });
        },
        error: (err: NormalizedApiError) => {
          this.loading.set(false);
          this.errorMessage.set(err?.message ?? 'Registration failed.');
          this.errorDetails.set(err?.details);
        }
      });
  }
}
