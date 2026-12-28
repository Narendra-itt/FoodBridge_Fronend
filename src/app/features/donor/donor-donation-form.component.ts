import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { LocationDto } from '../../core/models/account.models';
import { DonationService } from '../../core/services/donation.service';
import { DonorService } from '../../core/services/donor.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';

@Component({
  selector: 'app-donor-donation-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AlertBannerComponent, LoadingSpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>{{ isEditMode() ? 'Edit Donation' : 'Create Donation' }}</h1>
        <p>Food-safety deadlines are calculated automatically from your preparation time and category policy.</p>
      </div>
      <a routerLink="/donor/donations" class="btn btn-secondary">Back to Donations</a>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />

    @if (duplicateWarning()) {
      <div class="card warning-card" style="border-left: 4px solid #d97706; margin-bottom: 1rem;">
        <p style="margin: 0 0 0.75rem;">{{ duplicateWarning() }}</p>
        <div style="display: flex; gap: 0.5rem;">
          <button type="button" class="btn btn-primary btn-sm" (click)="save(pendingPublish(), true)">
            Create Anyway
          </button>
          <button type="button" class="btn btn-secondary btn-sm" (click)="duplicateWarning.set(null)">
            Dismiss
          </button>
        </div>
      </div>
    }

    @if (loading()) {
      <app-loading-spinner message="Loading donation form..." />
    } @else if (locations().length === 0) {
      <div class="card">
        <p>You need at least one pickup location before creating a donation.</p>
        <a routerLink="/donor/profile" class="btn btn-primary">Add Pickup Location</a>
      </div>
    } @else {
      <form class="card" [formGroup]="form" (ngSubmit)="save(false)" novalidate>
        <div class="form-grid">
          <div class="form-field">
            <label for="foodName">Food Name</label>
            <input id="foodName" type="text" formControlName="foodName" />
            @if (form.controls.foodName.touched && form.controls.foodName.invalid) {
              <span class="field-error">Food name is required.</span>
            }
          </div>

          <div class="form-field">
            <label for="category">Food Category</label>
            <select id="category" formControlName="category">
              <option value="PreparedMeals">Prepared Meals (4h policy)</option>
              <option value="BakedGoods">Baked Goods (24h policy)</option>
              <option value="FreshProduce">Fresh Produce (24h policy)</option>
              <option value="PackagedDryGoods">Packaged Dry Goods (72h policy)</option>
            </select>
          </div>

          <div class="form-field">
            <label for="dietType">Dietary Type</label>
            <select id="dietType" formControlName="dietType">
              <option value="Vegetarian">Vegetarian</option>
              <option value="Vegan">Vegan</option>
              <option value="Non-Vegetarian">Non-Vegetarian</option>
              <option value="Halal">Halal</option>
              <option value="Gluten-Free">Gluten-Free</option>
            </select>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label for="quantity">Quantity</label>
            <input id="quantity" type="number" step="0.1" min="0.1" formControlName="quantity" />
            @if (form.controls.quantity.touched && form.controls.quantity.invalid) {
              <span class="field-error">Quantity must be greater than zero.</span>
            }
          </div>

          <div class="form-field">
            <label for="unit">Unit</label>
            <input id="unit" type="text" formControlName="unit" placeholder="meals, kg, packs" />
          </div>

          <div class="form-field">
            <label for="locationId">Pickup Location</label>
            <select id="locationId" formControlName="locationId">
              @for (loc of locations(); track loc.locationId) {
                <option [value]="loc.locationId">{{ loc.address }}</option>
              }
            </select>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label for="preparedAt">Preparation Date & Time</label>
            <input id="preparedAt" type="datetime-local" formControlName="preparedAt" />
          </div>
          <div class="form-field">
            <label for="pickupStart">Pickup Start</label>
            <input id="pickupStart" type="datetime-local" formControlName="pickupStart" />
          </div>
          <div class="form-field">
            <label for="pickupDeadline">Pickup Deadline</label>
            <input id="pickupDeadline" type="datetime-local" formControlName="pickupDeadline" />
          </div>
        </div>

        <div class="form-field">
          <label for="description">Description (optional)</label>
          <textarea id="description" rows="2" formControlName="description"></textarea>
        </div>

        <div class="form-field">
          <label for="storageNotes">Storage & Handling Notes (optional)</label>
          <textarea id="storageNotes" rows="2" formControlName="storageNotes"></textarea>
        </div>

        <div class="actions-row">
          <button type="submit" class="btn btn-secondary" [disabled]="saving()">
            {{ saving() ? 'Saving...' : 'Save Draft' }}
          </button>
          @if (!isEditMode()) {
            <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="save(true)">
              {{ saving() ? 'Publishing...' : 'Save & Publish' }}
            </button>
          }
        </div>
      </form>
    }
  `
})
export class DonorDonationFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly donorService = inject(DonorService);
  private readonly donationService = inject(DonationService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly duplicateWarning = signal<string | null>(null);
  protected readonly pendingPublish = signal(false);
  protected readonly locations = signal<LocationDto[]>([]);
  protected readonly donationId = signal<string | null>(null);
  protected readonly isEditMode = signal(false);

  readonly form = this.fb.nonNullable.group({
    locationId: ['', [Validators.required]],
    foodName: ['', [Validators.required]],
    category: ['PreparedMeals', [Validators.required]],
    dietType: ['Vegetarian', [Validators.required]],
    quantity: [10, [Validators.required, Validators.min(0.01)]],
    unit: ['meals', [Validators.required]],
    preparedAt: ['', [Validators.required]],
    pickupStart: ['', [Validators.required]],
    pickupDeadline: ['', [Validators.required]],
    description: [''],
    storageNotes: ['']
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('donationId');
    this.donationId.set(id);
    this.isEditMode.set(Boolean(id));

    this.donorService.getMyProfile().subscribe({
      next: (profile) => {
        this.locations.set(profile.pickupLocations);
        if (profile.pickupLocations.length > 0) {
          this.form.controls.locationId.setValue(profile.pickupLocations[0].locationId);
        }

        if (id) {
          this.donationService.getById(id).subscribe({
            next: (donation) => {
              this.form.patchValue({
                locationId: donation.locationId,
                foodName: donation.foodName,
                category: donation.category,
                dietType: donation.dietType,
                quantity: donation.quantity,
                unit: donation.unit,
                preparedAt: this.toDateTimeLocal(donation.preparedAt),
                pickupStart: this.toDateTimeLocal(donation.pickupStart),
                pickupDeadline: this.toDateTimeLocal(donation.pickupDeadline),
                description: donation.description ?? '',
                storageNotes: donation.storageNotes ?? ''
              });
              this.loading.set(false);
            },
            error: (err: NormalizedApiError) => {
              this.error.set(err?.message ?? 'Failed to load donation.');
              this.loading.set(false);
            }
          });
        } else {
          const now = new Date();
          this.form.patchValue({
            preparedAt: this.toDateTimeLocal(now.toISOString()),
            pickupStart: this.toDateTimeLocal(new Date(now.getTime() + 15 * 60000).toISOString()),
            pickupDeadline: this.toDateTimeLocal(new Date(now.getTime() + 3 * 3600000).toISOString())
          });
          this.loading.set(false);
        }
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to load donor profile.');
        this.loading.set(false);
      }
    });
  }

  save(publishImmediately: boolean, acknowledgeDuplicate = false): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.duplicateWarning.set(null);
    this.pendingPublish.set(publishImmediately);
    const raw = this.form.getRawValue();

    const payload = {
      locationId: raw.locationId,
      foodName: raw.foodName,
      category: raw.category,
      dietType: raw.dietType,
      description: raw.description || null,
      quantity: Number(raw.quantity),
      unit: raw.unit,
      preparedAt: new Date(raw.preparedAt).toISOString(),
      pickupStart: new Date(raw.pickupStart).toISOString(),
      pickupDeadline: new Date(raw.pickupDeadline).toISOString(),
      storageNotes: raw.storageNotes || null,
      acknowledgeDuplicate
    };

    const id = this.donationId();
    if (id) {
      this.donationService.update(id, payload).subscribe({
        next: () => {
          this.saving.set(false);
          void this.router.navigate(['/donor/donations', id]);
        },
        error: (err: NormalizedApiError) => {
          this.saving.set(false);
          this.error.set(err?.message ?? 'Failed to update donation.');
        }
      });
      return;
    }

    const create$ = publishImmediately
      ? this.donationService.create(payload).pipe(switchMap((created) => this.donationService.publish(created.donationId)))
      : this.donationService.create(payload);

    create$.subscribe({
      next: (donation) => {
        this.saving.set(false);
        void this.router.navigate(['/donor/donations', donation.donationId]);
      },
      error: (err: NormalizedApiError) => {
        this.saving.set(false);
        const msg = err?.message ?? 'Failed to save donation.';
        if (msg.includes('DUPLICATE_LISTING_WARNING')) {
          this.duplicateWarning.set(msg.replace('DUPLICATE_LISTING_WARNING:', '').trim());
        } else {
          this.error.set(msg);
        }
      }
    });
  }

  private toDateTimeLocal(iso: string): string {
    const date = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
}
