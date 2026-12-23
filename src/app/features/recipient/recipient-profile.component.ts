import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { RecipientProfile } from '../../core/models/account.models';
import { RecipientService } from '../../core/services/recipient.service';
import { UserService } from '../../core/services/user.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-recipient-profile',
  standalone: true,
  imports: [ReactiveFormsModule, AlertBannerComponent, LoadingSpinnerComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Organization Profile</h1>
        <p>Manage capacity, service radius, collection capability, and primary address.</p>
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
      <app-loading-spinner message="Loading organization profile..." />
    } @else {
      <form class="card" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="form-grid">
          <div class="form-field">
            <label for="contactName">Contact Name</label>
            <input id="contactName" type="text" formControlName="contactName" />
          </div>
          <div class="form-field">
            <label for="organizationName">Organization Name</label>
            <input id="organizationName" type="text" formControlName="organizationName" />
          </div>
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label for="capacity">Capacity (meals)</label>
            <input id="capacity" type="number" min="1" formControlName="capacity" />
          </div>
          <div class="form-field">
            <label for="serviceRadiusKm">Service Radius (km)</label>
            <input id="serviceRadiusKm" type="number" min="1" formControlName="serviceRadiusKm" />
          </div>
          <div class="form-field">
            <label for="collectionCapability">Collection Capability</label>
            <select id="collectionCapability" formControlName="collectionCapability">
              <option value="SelfPickup">Self Pickup</option>
              <option value="InsulatedVehicle">Insulated Vehicle</option>
              <option value="RefrigeratedVan">Refrigerated Van</option>
            </select>
          </div>
        </div>

        <div class="form-field">
          <label for="address">Primary Address</label>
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
          {{ saving() ? 'Saving...' : 'Save Organization Profile' }}
        </button>
      </form>
    }
  `
})
export class RecipientProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly recipientService = inject(RecipientService);
  private readonly authService = inject(AuthService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly profile = signal<RecipientProfile | null>(null);

  readonly form = this.fb.nonNullable.group({
    contactName: ['', [Validators.required]],
    organizationName: ['', [Validators.required]],
    capacity: [50, [Validators.required, Validators.min(1)]],
    serviceRadiusKm: [10, [Validators.required, Validators.min(0.1)]],
    collectionCapability: ['SelfPickup', [Validators.required]],
    primaryLocationId: [''],
    address: ['', [Validators.required]],
    latitude: [0, [Validators.required]],
    longitude: [0, [Validators.required]]
  });

  ngOnInit(): void {
    forkJoin({
      user: this.userService.getMe(),
      recipient: this.recipientService.getMyProfile()
    }).subscribe({
      next: ({ user, recipient }) => {
        this.profile.set(recipient);
        const primaryLoc = recipient.serviceLocations[0];
        this.form.patchValue({
          contactName: user.name,
          organizationName: recipient.organizationName,
          capacity: recipient.capacity,
          serviceRadiusKm: recipient.serviceRadiusKm,
          collectionCapability: recipient.collectionCapability,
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
      recipient: this.recipientService.updateMyProfile({
        organizationName: raw.organizationName,
        capacity: Number(raw.capacity),
        serviceRadiusKm: Number(raw.serviceRadiusKm),
        collectionCapability: raw.collectionCapability,
        primaryLocationId: raw.primaryLocationId || null,
        address: raw.address,
        latitude: Number(raw.latitude),
        longitude: Number(raw.longitude)
      })
    }).subscribe({
      next: ({ user, recipient }) => {
        this.authService.syncUserProfile(user);
        this.profile.set(recipient);
        this.saving.set(false);
        this.success.set('Organization profile updated.');
      },
      error: (err: NormalizedApiError) => {
        this.saving.set(false);
        this.error.set(err?.message ?? 'Failed to update profile.');
      }
    });
  }

  protected verificationBadge(status: RecipientProfile['verificationStatus']) {
    return StatusBadgeComponent.forVerificationStatus(status);
  }
}
