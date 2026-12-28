import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, forkJoin, of } from 'rxjs';
import { NormalizedApiError } from '../../core/interceptors/error.interceptor';
import { DonationRequestItem, NearbyDonation } from '../../core/models/donation.models';
import { DonationRequestService } from '../../core/services/donation-request.service';
import { DonationService } from '../../core/services/donation.service';
import { RecipientService } from '../../core/services/recipient.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { DonationCardComponent } from '../../shared/components/donation-card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { NearbyMapComponent } from '../../shared/components/nearby-map.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';

@Component({
  selector: 'app-explore-donations',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AlertBannerComponent,
    DonationCardComponent,
    EmptyStateComponent,
    NearbyMapComponent,
    SkeletonLoaderComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Explore Nearby Donations</h1>
        <p>Filter surplus food by category, dietary type, distance, and pickup deadline.</p>
      </div>
      <div class="view-toggle" role="group" aria-label="View mode">
        <button
          type="button"
          class="toggle-btn"
          [class.active]="viewMode() === 'grid'"
          (click)="viewMode.set('grid')"
        >
          Grid View
        </button>
        <button
          type="button"
          class="toggle-btn"
          [class.active]="viewMode() === 'map'"
          (click)="viewMode.set('map')"
        >
          Map View
        </button>
      </div>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />

    <form class="card filter-card" [formGroup]="filterForm" (ngSubmit)="search()">
      <div class="form-grid">
        <div class="form-field">
          <label for="searchText">Search Food</label>
          <input id="searchText" type="search" formControlName="searchText" placeholder="e.g. Rice, Sandwiches..." />
        </div>
        <div class="form-field">
          <label for="category">Category</label>
          <select id="category" formControlName="category">
            <option value="">All Categories</option>
            <option value="PreparedMeals">Prepared Meals</option>
            <option value="BakedGoods">Baked Goods</option>
            <option value="FreshProduce">Fresh Produce</option>
            <option value="PackagedDryGoods">Packaged Dry Goods</option>
          </select>
        </div>
        <div class="form-field">
          <label for="dietType">Dietary Type</label>
          <select id="dietType" formControlName="dietType">
            <option value="">Any Diet</option>
            <option value="Vegetarian">Vegetarian</option>
            <option value="Vegan">Vegan</option>
            <option value="Non-Vegetarian">Non-Vegetarian</option>
            <option value="Halal">Halal</option>
          </select>
        </div>
        <div class="form-field">
          <label for="sortBy">Sort By</label>
          <select id="sortBy" formControlName="sortBy">
            <option value="distance">Nearest Distance</option>
            <option value="deadline">Earliest Deadline</option>
            <option value="quantity">Highest Quantity</option>
          </select>
        </div>
      </div>

      <div class="form-grid">
        <div class="form-field">
          <label for="radiusKm">Radius (km)</label>
          <input id="radiusKm" type="number" min="1" formControlName="radiusKm" />
        </div>
        <div class="form-field">
          <label for="lat">Latitude</label>
          <input id="lat" type="number" step="0.000001" formControlName="latitude" />
        </div>
        <div class="form-field">
          <label for="lng">Longitude</label>
          <input id="lng" type="number" step="0.000001" formControlName="longitude" />
        </div>
        <div class="form-field">
          <label for="minQty">Min Quantity</label>
          <input id="minQty" type="number" min="0" step="0.1" formControlName="minQuantity" />
        </div>
      </div>

      <div class="actions-row">
        <button type="submit" class="btn btn-primary">Search Nearby</button>
        <button type="button" class="btn btn-secondary" [disabled]="locating()" (click)="useMyLocation()">
          {{ locating() ? 'Locating...' : 'Use My Location' }}
        </button>
        <button type="button" class="btn btn-secondary" (click)="resetFilters()">Reset</button>
      </div>
    </form>

    @if (loading()) {
      <app-skeleton-loader [count]="6" />
    } @else if (filteredResults().length === 0 && viewMode() === 'grid') {
      <app-empty-state
        title="No matching donations found"
        description="Try widening your search radius or clearing category filters."
      />
    } @else if (viewMode() === 'map') {
      <app-nearby-map
        [centerLat]="mapCenterLat()"
        [centerLng]="mapCenterLng()"
        [radiusKm]="mapRadiusKm()"
        [isLiveLocation]="isLiveLocation()"
        [donations]="filteredResults()"
        [requestsByDonationId]="requestsByDonationId()"
        [showRecipientLegend]="false"
        height="520px"
        (donationSelected)="openDonation($event)"
      />
    } @else {
      <div class="results-grid">
        @for (item of filteredResults(); track item.donationId) {
          <app-donation-card
            [foodName]="item.foodName"
            [category]="item.category"
            [dietType]="item.dietType"
            [donorName]="item.donorBusinessName"
            [remainingQuantity]="item.remainingQuantity"
            [unit]="item.unit"
            [address]="item.address"
            [distanceKm]="item.distanceKm"
            [pickupDeadline]="item.pickupDeadline"
            [safeUntil]="item.safeUntil"
            [detailRoute]="['/recipient/donations', item.donationId]"
          />
        }
      </div>
    }
  `,
  styles: [`
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .view-toggle {
      display: inline-flex;
      background: #f1f5f9;
      padding: 0.25rem;
      border-radius: 10px;
      border: 1px solid var(--fb-border);
      gap: 0.25rem;
    }
    .toggle-btn {
      border: none;
      background: transparent;
      padding: 0.45rem 0.9rem;
      border-radius: 7px;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--fb-text-secondary);
      cursor: pointer;
      &.active {
        background: #ffffff;
        color: var(--fb-primary);
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1);
      }
    }
    .filter-card { margin-bottom: 1.5rem; }
    .results-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(295px, 1fr));
      gap: 1.25rem;
    }
  `]
})
export class ExploreDonationsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly donationService = inject(DonationService);
  private readonly donationRequestService = inject(DonationRequestService);
  private readonly recipientService = inject(RecipientService);

  protected readonly loading = signal(false);
  protected readonly locating = signal(false);
  protected readonly isLiveLocation = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly results = signal<NearbyDonation[]>([]);
  protected readonly requestsByDonationId = signal<Record<string, DonationRequestItem[]>>({});
  protected readonly searchTerm = signal('');
  protected readonly viewMode = signal<'grid' | 'map'>('grid');
  protected readonly mapCenterLat = signal(26.9124);
  protected readonly mapCenterLng = signal(75.7873);
  protected readonly mapRadiusKm = signal(10);

  readonly filterForm = this.fb.nonNullable.group({
    searchText: [''],
    category: [''],
    dietType: [''],
    sortBy: ['distance'],
    radiusKm: [10],
    latitude: [26.9124],
    longitude: [75.7873],
    minQuantity: [null as number | null]
  });

  protected readonly filteredResults = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    if (!query) return this.results();
    return this.results().filter((item) => item.foodName.toLowerCase().includes(query));
  });

  ngOnInit(): void {
    this.filterForm.controls.searchText.valueChanges
      .pipe(debounceTime(200), distinctUntilChanged())
      .subscribe((val) => this.searchTerm.set(val));

    if (navigator?.geolocation) {
      this.locating.set(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.isLiveLocation.set(true);
          this.filterForm.patchValue({
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6))
          });
          this.locating.set(false);
          this.search();
        },
        () => {
          this.locating.set(false);
          this.loadProfileOrSearch();
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
      return;
    }

    this.loadProfileOrSearch();
  }

  private loadProfileOrSearch(): void {
    this.recipientService.getMyProfile().subscribe({
      next: (profile) => {
        const loc = profile.serviceLocations.find((l) => l.latitude !== 0 || l.longitude !== 0);
        if (loc) {
          this.filterForm.patchValue({
            latitude: loc.latitude,
            longitude: loc.longitude,
            radiusKm: profile.serviceRadiusKm || 10
          });
        }
        this.search();
      },
      error: () => this.search()
    });
  }

  useMyLocation(): void {
    if (!navigator?.geolocation) {
      this.error.set('Browser geolocation is not supported on this device.');
      return;
    }

    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.isLiveLocation.set(true);
        this.filterForm.patchValue({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6))
        });
        this.locating.set(false);
        this.search();
      },
      () => {
        this.locating.set(false);
        this.error.set('Unable to access your current location. Please check browser permissions.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  search(): void {
    this.loading.set(true);
    this.error.set(null);
    const raw = this.filterForm.getRawValue();
    const lat = Number(raw.latitude);
    const lng = Number(raw.longitude);
    const radius = Number(raw.radiusKm) || 10;

    this.mapCenterLat.set(lat);
    this.mapCenterLng.set(lng);
    this.mapRadiusKm.set(radius);

    forkJoin({
      nearby: this.donationService.getNearbyDonations({
        latitude: lat,
        longitude: lng,
        radiusKm: radius,
        category: raw.category || undefined,
        dietType: raw.dietType || undefined,
        minQuantity: raw.minQuantity,
        sortBy: raw.sortBy
      }),
      myRequests: this.donationRequestService.getMyRequests(1, 50).pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ nearby, myRequests }) => {
        this.results.set(nearby.items);
        const grouped: Record<string, DonationRequestItem[]> = {};
        for (const req of myRequests?.items ?? []) {
          grouped[req.donationId] = [...(grouped[req.donationId] ?? []), req];
        }
        this.requestsByDonationId.set(grouped);
        this.loading.set(false);
      },
      error: (err: NormalizedApiError) => {
        this.error.set(err?.message ?? 'Failed to search nearby donations.');
        this.loading.set(false);
      }
    });
  }

  openDonation(donation: NearbyDonation): void {
    this.router.navigate(['/recipient/donations', donation.donationId]);
  }

  resetFilters(): void {
    this.filterForm.patchValue({
      searchText: '',
      category: '',
      dietType: '',
      sortBy: 'distance',
      minQuantity: null
    });
    this.searchTerm.set('');
    this.search();
  }
}