import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { DonorProfile } from '../../core/models/account.models';
import { DonorService } from '../../core/services/donor.service';
import { UserService } from '../../core/services/user.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-donor-profile',
  standalone: true,
  imports: [ReactiveFormsModule, AlertBannerComponent, LoadingSpinnerComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Donor Profile & Pickup Locations</h1>
        <p>Keep your business details and pickup coordinates up to date.</p>
      </div>
      @if (profile(); as p) {
        <app-status-badge
          [label]="verificationBadge(p.verificationStatus).label"
          [tone]="verificationBadge(p.verificationStatus).tone"
        />
      }
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />
    <app-alert-banner [message]="success()" type="success" (dismiss)="success.set(null)" />

    @if (loading()) {
      <app-loading-spinner message="Loading donor profile..." />
    } @else {
      <form class="card" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="form-grid">
          <div class="form-field">
            <label for="contactName">Contact Name</label>
            <input id="contactName" type="text" formControlName="contactName" />
          </div>
          <div class="form-field">
            <label for="businessName">Business Name</label>
            <input id="businessName" type="text" formControlName="businessName" />
          </div>
        </div>

        <div class="form-field">
          <label for="address">Primary Pickup Address</label>
          <input id="address" type="text" formControlName="address" />
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label for="lat">Latitude</label>
            <input id="lat" type="number" step="0.000001" formControlName="latitude" />
          </div>
          <div class="form-field">
            <label for="lng">Longitude</label>
            <input id="lng" type="number" step="0.000001" formControlName="longitude" />
          </div>
        </div>

        <button type="submit" class="btn btn-primary" [disabled]="saving()">
          {{ saving() ? 'Saving...' : 'Save Profile' }}
        </button>
      </form>
    }
  `
})
export class DonorProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly donorService = inject(DonorService);
  private readonly authService = inject(AuthService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly profile = signal<DonorProfile | null>(null);

  readonly form = this.fb.nonNullable.group({
    contactName: ['', [Validators.required]],
    businessName: ['', [Validators.required]],
    primaryLocationId: [''],
    address: ['', [Validators.required]],
    latitude: [0, [Validators.required]],
    longitude: [0, [Validators.required]]
  });

  ngOnInit(): void {
    forkJoin({
      user: this.userService.getMe(),
      donor: this.donorService.getMyProfile()
    }).subscribe({
      next: ({ user, donor }) => {
        this.profile.set(donor);
        const primaryLoc = donor.pickupLocations[0];
        this.form.patchValue({
          contactName: user.name,
          businessName: donor.businessName,
          primaryLocationId: primaryLoc?.locationId ?? '',
          address: primaryLoc?.address ?? '',
          latitude: primaryLoc?.latitude ?? 0,
          longitude: primaryLoc?.longitude ?? 0
        });
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load profile.');
        this.loading.set(false);
      }
    });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.success.set(null);
    const raw = this.form.getRawValue();

    forkJoin({
      user: this.userService.updateMe({ name: raw.contactName }),
      donor: this.donorService.updateMyProfile({
        businessName: raw.businessName,
        primaryLocationId: raw.primaryLocationId || null,
        address: raw.address,
        latitude: Number(raw.latitude),
        longitude: Number(raw.longitude)
      })
    }).subscribe({
      next: ({ user, donor }) => {
        this.authService.syncUserProfile(user);
        this.profile.set(donor);
        this.saving.set(false);
        this.success.set('Donor profile updated.');
      },
      error: (err: NormalizedApiError) => {
        this.saving.set(false);
        this.error.set(err?.message ?? 'Failed to update donor profile.');
      }
    });
  }

  protected verificationBadge(status: DonorProfile['verificationStatus']) {
    return StatusBadgeComponent.forVerificationStatus(status);
  }
}
