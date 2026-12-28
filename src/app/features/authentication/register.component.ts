import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { UserRole } from '../../core/models/enums';
import { GeocodedAddress, GeocodingService } from '../../core/services/geocoding.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, RouterLink, AlertBannerComponent],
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
            <div class="email-otp-row">
              <input
                id="email"
                type="email"
                formControlName="email"
                placeholder="you@organization.org"
                (input)="onEmailChanged()"
              />
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                [disabled]="sendingOtp() || form.controls.email.invalid"
                (click)="sendEmailOtp()"
              >
                {{ sendingOtp() ? 'Sending...' : (otpSent() ? 'Resend OTP' : 'Send OTP') }}
              </button>
            </div>
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <span class="field-error">Valid email is required.</span>
            }
            @if (emailVerified()) {
              <span class="otp-verified">Email verified via OTP</span>
            }
          </div>
        </div>

        @if (otpSent() && !emailVerified()) {
          <div class="otp-panel">
            <label for="otpInput">Enter 6-digit OTP sent to your email</label>
            <div class="email-otp-row">
              <input
                id="otpInput"
                type="text"
                maxlength="6"
                [ngModel]="otpCode()"
                (ngModelChange)="otpCode.set($event)"
                [ngModelOptions]="{ standalone: true }"
                placeholder="6-digit code"
              />
              <button
                type="button"
                class="btn btn-primary btn-sm"
                [disabled]="verifyingOtp() || otpCode().trim().length < 6"
                (click)="verifyEmailOtp()"
              >
                {{ verifyingOtp() ? 'Verifying...' : 'Verify OTP' }}
              </button>
            </div>
            @if (otpFeedback()) {
              <span class="otp-hint">{{ otpFeedback() }}</span>
            }
          </div>
        }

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

        <div class="form-field address-autocomplete">
          <label for="addressQuery">Jaipur Address (Select from dropdown)</label>
          <div class="address-search-row">
            <input
              id="addressQuery"
              type="text"
              formControlName="addressQuery"
              placeholder="Type area or street in Jaipur (e.g. Malviya Nagar, C-Scheme)..."
              autocomplete="off"
              (input)="onAddressInput()"
            />
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="searchingAddress()"
              (click)="triggerManualSearch()"
            >
              {{ searchingAddress() ? 'Searching...' : 'Find Address' }}
            </button>
          </div>

          @if (addressSearchError()) {
            <span class="field-error">{{ addressSearchError() }}</span>
          }

          @if (showDropdown()) {
            <div class="address-dropdown" role="listbox" aria-label="Jaipur address suggestions">
              @if (searchingAddress()) {
                <div class="dropdown-status">Searching Jaipur addresses...</div>
              } @else if (addressSuggestions().length === 0) {
                <div class="dropdown-status">No Jaipur addresses found. Try another locality or landmark.</div>
              } @else {
                @for (item of addressSuggestions(); track item.displayName) {
                  <button
                    type="button"
                    class="dropdown-option"
                    role="option"
                    (click)="selectAddress(item)"
                  >
                    <span class="option-title">{{ item.displayName }}</span>
                    <span class="option-coords">{{ item.latitude.toFixed(4) }}, {{ item.longitude.toFixed(4) }}</span>
                  </button>
                }
              }
            </div>
          }

          @if ((form.controls.address.touched || form.controls.addressQuery.touched) && (form.controls.latitude.invalid || form.controls.longitude.invalid)) {
            <span class="field-error">Please search and select a Jaipur address from the dropdown.</span>
          }
        </div>

        @if (form.controls.latitude.value !== null && form.controls.longitude.value !== null) {
          <div class="location-preview">
            <strong>Verified Jaipur Address:</strong> {{ form.controls.address.value }}
            <span>(Lat: {{ form.controls.latitude.value }}, Lng: {{ form.controls.longitude.value }})</span>
          </div>
        }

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
    .email-otp-row {
      display: flex;
      gap: 0.5rem;
      align-items: stretch;
      input { flex: 1; }
    }
    .otp-panel {
      margin: 0 0 1rem;
      padding: 0.85rem;
      border-radius: 10px;
      background: #f8fafc;
      border: 1px solid var(--fb-border);
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      label { font-size: 0.84rem; font-weight: 600; color: #0f172a; }
    }
    .otp-verified {
      font-size: 0.78rem;
      font-weight: 700;
      color: #166534;
    }
    .otp-hint {
      font-size: 0.8rem;
      color: var(--fb-primary);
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
    .address-autocomplete { position: relative; }
    .address-search-row {
      display: flex;
      gap: 0.5rem;
      align-items: stretch;
      input { flex: 1; }
    }
    .address-dropdown {
      position: relative;
      margin-top: 0.35rem;
      border: 1px solid var(--fb-border);
      border-radius: 10px;
      background: #ffffff;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.1);
      max-height: 240px;
      overflow-y: auto;
      z-index: 20;
    }
    .dropdown-status {
      padding: 0.75rem 0.9rem;
      font-size: 0.84rem;
      color: var(--fb-muted);
    }
    .dropdown-option {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.2rem;
      padding: 0.65rem 0.9rem;
      border: none;
      border-bottom: 1px solid #f1f5f9;
      background: #ffffff;
      text-align: left;
      cursor: pointer;
      &:last-child { border-bottom: none; }
      &:hover { background: #f0fdf4; }
    }
    .option-title { font-size: 0.85rem; color: #0f172a; font-weight: 500; line-height: 1.35; }
    .option-coords { font-size: 0.75rem; color: var(--fb-primary); font-weight: 600; }
    .location-preview {
      margin: 0.25rem 0 0.85rem;
      padding: 0.65rem 0.85rem;
      border-radius: 8px;
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #065f46;
      font-size: 0.83rem;
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      align-items: center;
      span { color: #047857; font-size: 0.78rem; font-weight: 600; }
    }
    .submit-btn { width: 100%; padding: 0.7rem 1rem; font-size: 0.95rem; margin-top: 0.25rem; }
    .footer-link { margin: 1.25rem 0 0; text-align: center; font-size: 0.9rem; color: var(--fb-muted); }
    .footer-link a { color: var(--fb-primary); font-weight: 600; text-decoration: none; }
    @media (max-width: 520px) {
      .role-tabs { grid-template-columns: 1fr; }
      .address-search-row, .email-otp-row { flex-direction: column; }
    }
  `]
})
export class RegisterComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly geocodingService = inject(GeocodingService);
  private readonly route = inject(ActivatedRoute);
  private readonly addressSearch$ = new Subject<string>();

  protected readonly UserRole = UserRole;
  protected readonly selectedRole = signal<UserRole>(UserRole.Donor);
  protected readonly loading = signal(false);
  protected readonly sendingOtp = signal(false);
  protected readonly verifyingOtp = signal(false);
  protected readonly otpSent = signal(false);
  protected readonly emailVerified = signal(false);
  protected readonly otpCode = signal('');
  protected readonly otpFeedback = signal<string | null>(null);
  protected readonly searchingAddress = signal(false);
  protected readonly showDropdown = signal(false);
  protected readonly addressSuggestions = signal<GeocodedAddress[]>([]);
  protected readonly addressSearchError = signal<string | null>(null);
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
    addressQuery: ['', [Validators.required]],
    address: ['', [Validators.required]],
    latitude: [null as number | null, [Validators.required]],
    longitude: [null as number | null, [Validators.required]]
  });

  ngOnInit(): void {
    const roleParam = this.route.snapshot.queryParamMap.get('role');
    if (roleParam === 'recipient') {
      this.selectRole(UserRole.RecipientOrganization);
    }

    this.addressSearch$
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        switchMap((query) => {
          const trimmed = query.trim();
          if (trimmed.length < 2) {
            this.showDropdown.set(false);
            this.addressSuggestions.set([]);
            this.searchingAddress.set(false);
            return of([] as GeocodedAddress[]);
          }
          this.searchingAddress.set(true);
          this.showDropdown.set(true);
          this.addressSearchError.set(null);
          return this.geocodingService.searchJaipurAddresses(trimmed).pipe(
            catchError(() => {
              this.addressSearchError.set('Unable to fetch Jaipur addresses right now. Please try again.');
              return of([] as GeocodedAddress[]);
            })
          );
        })
      )
      .subscribe((results) => {
        this.addressSuggestions.set(results);
        this.searchingAddress.set(false);
      });
  }

  onEmailChanged(): void {
    this.emailVerified.set(false);
    this.otpSent.set(false);
    this.otpCode.set('');
    this.otpFeedback.set(null);
  }

  sendEmailOtp(): void {
    if (this.form.controls.email.invalid) {
      this.form.controls.email.markAsTouched();
      return;
    }

    const email = (this.form.controls.email.value ?? '').trim();
    this.sendingOtp.set(true);
    this.clearError();
    this.authService.sendOtp(email, 'Registration').subscribe({
      next: (res) => {
        this.sendingOtp.set(false);
        this.otpSent.set(true);
        this.otpFeedback.set(
          res.emailDispatched
            ? `OTP sent to ${res.email} via Brevo. Check your inbox.`
            : `OTP generated for ${res.email}. Configure BREVO_API_KEY for live email delivery.`
        );
      },
      error: (err: NormalizedApiError) => {
        this.sendingOtp.set(false);
        this.errorMessage.set(err?.message ?? 'Failed to send OTP.');
      }
    });
  }

  verifyEmailOtp(): void {
    const email = (this.form.controls.email.value ?? '').trim();
    const code = this.otpCode().trim();
    if (!email || !code) return;

    this.verifyingOtp.set(true);
    this.clearError();
    this.authService.verifyOtp(email, code, 'Registration').subscribe({
      next: (res) => {
        this.verifyingOtp.set(false);
        if (res.verified) {
          this.emailVerified.set(true);
          this.otpFeedback.set(null);
        }
      },
      error: (err: NormalizedApiError) => {
        this.verifyingOtp.set(false);
        this.errorMessage.set(err?.message ?? 'Invalid or expired OTP.');
      }
    });
  }

  onAddressInput(): void {
    this.form.patchValue({ address: '', latitude: null, longitude: null });
    this.addressSearch$.next(this.form.controls.addressQuery.value ?? '');
  }

  triggerManualSearch(): void {
    const query = (this.form.controls.addressQuery.value ?? '').trim();
    if (query.length < 2) {
      this.addressSearchError.set('Please enter at least 2 characters to search in Jaipur.');
      return;
    }
    this.searchingAddress.set(true);
    this.showDropdown.set(true);
    this.addressSearchError.set(null);
    this.geocodingService
      .searchJaipurAddresses(query)
      .pipe(
        catchError(() => {
          this.addressSearchError.set('Unable to fetch Jaipur addresses right now. Please try again.');
          return of([] as GeocodedAddress[]);
        })
      )
      .subscribe((results) => {
        this.addressSuggestions.set(results);
        this.searchingAddress.set(false);
      });
  }

  selectAddress(item: GeocodedAddress): void {
    this.form.patchValue({
      addressQuery: item.displayName,
      address: item.displayName,
      latitude: item.latitude,
      longitude: item.longitude
    });
    this.showDropdown.set(false);
    this.addressSearchError.set(null);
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
            'Registration successful! Your account and Jaipur location are saved and Pending Verification.'
          );
          this.addressSuggestions.set([]);
          this.showDropdown.set(false);
          this.otpSent.set(false);
          this.emailVerified.set(false);
          this.otpCode.set('');
          this.form.reset({
            capacity: 50,
            serviceRadiusKm: 10,
            collectionCapability: 'SelfPickup',
            addressQuery: '',
            address: '',
            latitude: null,
            longitude: null
          });
        },
        error: (err: NormalizedApiError) => {
          this.loading.set(false);
          this.errorMessage.set(err?.message ?? 'Registration failed.');
          this.errorDetails.set(err?.details);
        }
      });
  }
}