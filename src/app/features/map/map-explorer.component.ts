import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, forkJoin, of, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { UserRole } from '../../core/models/enums';
import { DonationRequestItem, NearbyDonor, NearbyRecipient } from '../../core/models/donation.models';
import { DonationRequestService } from '../../core/services/donation-request.service';
import { DonationService } from '../../core/services/donation.service';
import { DonorService } from '../../core/services/donor.service';
import { RecipientService } from '../../core/services/recipient.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { NearbyMapComponent } from '../../shared/components/nearby-map.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-map-explorer',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    ReactiveFormsModule,
    AlertBannerComponent,
    EmptyStateComponent,
    NearbyMapComponent,
    SkeletonLoaderComponent,
    StatusBadgeComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>{{ pageTitle() }}</h1>
        <p>{{ pageSubtitle() }}</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary" [disabled]="locating()" (click)="useMyLocation()">
          {{ locating() ? 'Locating...' : 'Use My Location' }}
        </button>
      </div>
    </div>

    <app-alert-banner [message]="error()" type="error" (dismiss)="error.set(null)" />
    <app-alert-banner [message]="locationNotice()" type="info" (dismiss)="locationNotice.set(null)" />

    <form class="card filter-card" [formGroup]="filterForm" (ngSubmit)="loadNearby()">
      <div class="form-grid">
        <div class="form-field">
          <label for="mapLat">Latitude</label>
          <input id="mapLat" type="number" step="0.000001" formControlName="latitude" />
        </div>
        <div class="form-field">
          <label for="mapLng">Longitude</label>
          <input id="mapLng" type="number" step="0.000001" formControlName="longitude" />
        </div>
        <div class="form-field">
          <label for="mapRadius">Search Radius (km)</label>
          <input id="mapRadius" type="number" min="1" max="200" formControlName="radiusKm" />
        </div>
        @if (isAdmin()) {
          <div class="form-field layer-toggles">
            <label>Map Layers</label>
            <div class="toggle-pills">
              <label class="checkbox-pill">
                <input type="checkbox" [checked]="showDonors()" (change)="showDonors.set($any($event.target).checked)" />
                <span>Donors ({{ donors().length }})</span>
              </label>
              <label class="checkbox-pill">
                <input type="checkbox" [checked]="showRecipients()" (change)="showRecipients.set($any($event.target).checked)" />
                <span>NGOs ({{ recipients().length }})</span>
              </label>
            </div>
          </div>
        }
      </div>

      <div class="actions-row">
        <button type="submit" class="btn btn-primary" [disabled]="loading()">Search Area</button>
      </div>
    </form>

    @if (loading()) {
      <app-skeleton-loader [count]="4" />
    } @else {
      <div class="explorer-layout">
        <div class="map-column">
          <app-nearby-map
            [centerLat]="centerLat()"
            [centerLng]="centerLng()"
            [radiusKm]="radiusKm()"
            [isLiveLocation]="isLiveLocation()"
            [showAllAdminDetails]="isAdmin()"
            [donors]="visibleDonors()"
            [recipients]="visibleRecipients()"
            [requestsByDonationId]="requestsByDonationId()"
            [requestsByRecipientId]="requestsByRecipientId()"
            [showDonorLegend]="!isDonor() && showDonors()"
            [showRecipientLegend]="!isRecipient() && showRecipients()"
            height="540px"
            (donorSelected)="selectDonor($event)"
            (recipientSelected)="selectRecipient($event)"
          />

          @if (selectedDonor(); as selDonor) {
            <div class="card detail-panel">
              <div class="detail-header">
                <div>
                  <h3>{{ selDonor.businessName }}</h3>
                  <p class="entity-sub">Verified Donor · {{ selDonor.distanceKm.toFixed(1) }} km away</p>
                </div>
              </div>
              <div class="detail-meta-grid">
                <div><strong>Active Donations:</strong> {{ selDonor.activeDonationCount }}</div>
                <div class="full-span"><strong>Address:</strong> {{ selDonor.address }}</div>
                @if (isAdmin()) {
                  <div><strong>Coordinates:</strong> {{ selDonor.latitude.toFixed(5) }}, {{ selDonor.longitude.toFixed(5) }}</div>
                }
              </div>

              @if (selDonor.activeDonations.length > 0) {
                <div class="active-list">
                  <h4>Available Food Listings</h4>
                  @for (don of selDonor.activeDonations; track don.donationId) {
                    <div class="donation-subcard">
                      <div class="request-row">
                        <div>
                          <strong>{{ don.foodName }}</strong>
                          <span class="req-qty">{{ don.remainingQuantity }} {{ don.unit }} ({{ don.dietType }})</span>
                          <p class="entity-sub">Pickup by {{ don.pickupDeadline | date: 'medium' }}</p>
                        </div>
                        @if (isRecipient()) {
                          <button type="button" class="btn btn-primary btn-sm" (click)="openDonation(don.donationId)">
                            View & Request
                          </button>
                        }
                      </div>

                      @if (requestsByDonationId()[don.donationId] && requestsByDonationId()[don.donationId].length > 0) {
                        <div class="request-box">
                          <h4>Your Request Details</h4>
                          @for (req of requestsByDonationId()[don.donationId]; track req.requestId) {
                            <div class="request-row">
                              <div>
                                <app-status-badge [label]="statusLabel(req.status)" tone="amber" />
                                <span class="req-qty">Requested: {{ req.requestedQuantity }}</span>
                                @if (req.approvedQuantity != null) {
                                  <span class="req-qty">· Approved: {{ req.approvedQuantity }}</span>
                                }
                              </div>
                              <button type="button" class="btn btn-secondary btn-sm" (click)="openMyRequests()">
                                Manage Request
                              </button>
                            </div>
                          }
                        </div>
                      }
                    </div>
                  }
                </div>
              } @else {
                <p class="entity-sub" style="margin-top: 0.75rem;">This donor has no active food donations or orders right now.</p>
              }
            </div>
          }

          @if (selectedRecipient(); as selNgo) {
            <div class="card detail-panel">
              <div class="detail-header">
                <div>
                  <h3>{{ selNgo.organizationName }}</h3>
                  <p class="entity-sub">Verified NGO · {{ selNgo.distanceKm.toFixed(1) }} km away</p>
                </div>
              </div>
              <div class="detail-meta-grid">
                <div><strong>Capacity:</strong> {{ selNgo.capacity }} meals</div>
                <div><strong>Service Radius:</strong> {{ selNgo.serviceRadiusKm }} km</div>
                <div><strong>Collection:</strong> {{ selNgo.collectionCapability }}</div>
                <div class="full-span"><strong>Address:</strong> {{ selNgo.address }}</div>
                @if (isAdmin()) {
                  <div><strong>Total Requests:</strong> {{ selNgo.activeRequestCount ?? 0 }}</div>
                  <div><strong>Coordinates:</strong> {{ selNgo.latitude.toFixed(5) }}, {{ selNgo.longitude.toFixed(5) }}</div>
                }
              </div>

              @if (selectedRecipientRequests().length > 0) {
                <div class="request-box">
                  <h4>Requests from {{ selNgo.organizationName }}</h4>
                  @for (req of selectedRecipientRequests(); track req.requestId) {
                    <div class="request-row">
                      <div>
                        <app-status-badge [label]="statusLabel(req.status)" tone="amber" />
                        <span class="req-qty">Requested: {{ req.requestedQuantity }}</span>
                        @if (req.approvedQuantity != null) {
                          <span class="req-qty">· Approved: {{ req.approvedQuantity }}</span>
                        }
                        <p class="entity-sub">Created: {{ req.createdAt | date: 'medium' }}</p>
                      </div>
                      <button type="button" class="btn btn-primary btn-sm" (click)="openDonorDonation(req.donationId)">
                        Review Request
                      </button>
                    </div>
                  }
                </div>
              } @else if (isDonor()) {
                <p class="entity-sub" style="margin-top: 0.75rem;">No requests received from this NGO on your donations yet.</p>
              }
            </div>
          }
        </div>

        <aside class="side-list card">
          @if (isAdmin()) {
            <div class="tab-bar">
              <button
                type="button"
                class="tab-btn"
                [class.active]="activeTab() === 'donors'"
                (click)="activeTab.set('donors')"
              >
                Donors ({{ donors().length }})
              </button>
              <button
                type="button"
                class="tab-btn"
                [class.active]="activeTab() === 'ngos'"
                (click)="activeTab.set('ngos')"
              >
                NGOs ({{ recipients().length }})
              </button>
            </div>
          } @else {
            <h3 class="side-heading">
              {{ isDonor() ? 'All Nearby NGOs (' + recipients().length + ')' : 'All Nearby Donors (' + donors().length + ')' }}
            </h3>
          }

          @if (activeTab() === 'donors' && !isDonor()) {
            @if (donors().length === 0) {
              <app-empty-state
                title="No nearby donors"
                description="No verified donors found within this radius."
              />
            } @else {
              <div class="entity-list">
                @for (donor of donors(); track donor.donorId) {
                  <article
                    class="entity-item"
                    [class.entity-item--inactive]="!isDonorActive(donor)"
                    [class.selected]="selectedDonor()?.donorId === donor.donorId"
                    (click)="selectDonor(donor)"
                  >
                    <div class="entity-top">
                      <strong>{{ donor.businessName }}</strong>
                      <span class="dist-badge" [class.dist-badge--inactive]="!isDonorActive(donor)">
                        {{ donor.distanceKm.toFixed(1) }} km
                      </span>
                    </div>
                    <p class="entity-sub">
                      {{ donor.activeDonationCount > 0 ? donor.activeDonationCount + ' active donation(s)' : 'No active orders' }}
                    </p>
                    <p class="entity-addr">{{ donor.address }}</p>
                    @if (hasDonorRequest(donor)) {
                      <span class="req-pill">Request Submitted</span>
                    }
                  </article>
                }
              </div>
            }
          } @else if (!isRecipient()) {
            @if (recipients().length === 0) {
              <app-empty-state
                title="No nearby NGOs"
                description="No verified recipient organizations found within this radius."
              />
            } @else {
              <div class="entity-list">
                @for (ngo of recipients(); track ngo.recipientId) {
                  <article
                    class="entity-item"
                    [class.entity-item--inactive]="!isRecipientActive(ngo)"
                    [class.selected]="selectedRecipient()?.recipientId === ngo.recipientId"
                    (click)="selectRecipient(ngo)"
                  >
                    <div class="entity-top">
                      <strong>{{ ngo.organizationName }}</strong>
                      <span
                        class="dist-badge dist-badge--ngo"
                        [class.dist-badge--inactive]="!isRecipientActive(ngo)"
                      >
                        {{ ngo.distanceKm.toFixed(1) }} km
                      </span>
                    </div>
                    <p class="entity-sub">Capacity: {{ ngo.capacity }} meals · Radius: {{ ngo.serviceRadiusKm }} km</p>
                    <p class="entity-sub">Collection: {{ ngo.collectionCapability }}</p>
                    <p class="entity-addr">{{ ngo.address }}</p>
                    @if ((requestsByRecipientId()[ngo.recipientId] && requestsByRecipientId()[ngo.recipientId].length > 0)) {
                      <span class="req-pill">Has Request</span>
                    }
                  </article>
                }
              </div>
            }
          }
        </aside>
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
    .filter-card { margin-bottom: 1.25rem; }
    .layer-toggles .toggle-pills {
      display: flex;
      gap: 0.65rem;
      flex-wrap: wrap;
      padding-top: 0.3rem;
    }
    .checkbox-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.42rem 0.75rem;
      border: 1px solid var(--fb-border);
      border-radius: 999px;
      font-size: 0.84rem;
      background: #f8fafc;
      cursor: pointer;
    }
    .explorer-layout {
      display: grid;
      grid-template-columns: minmax(0, 1.7fr) minmax(290px, 1fr);
      gap: 1.25rem;
      align-items: start;
    }
    .detail-panel {
      margin-top: 1rem;
      padding: 1.1rem;
    }
    .detail-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
      margin-bottom: 0.75rem;
      h3 { margin: 0 0 0.2rem; font-size: 1.05rem; }
    }
    .detail-meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 0.45rem 1rem;
      font-size: 0.86rem;
      color: var(--fb-text-secondary);
      .full-span { grid-column: 1 / -1; }
    }
    .active-list {
      margin-top: 0.9rem;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      h4 { margin: 0; font-size: 0.92rem; }
    }
    .donation-subcard {
      padding: 0.75rem;
      border: 1px solid var(--fb-border);
      border-radius: 10px;
      background: #f8fafc;
    }
    .request-box {
      margin-top: 0.75rem;
      padding: 0.75rem;
      border-radius: 10px;
      background: #fffbeb;
      border: 1px solid #fde68a;
      h4 { margin: 0 0 0.45rem; font-size: 0.88rem; color: #92400e; }
    }
    .request-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
      padding: 0.25rem 0;
    }
    .req-qty {
      margin-left: 0.5rem;
      font-size: 0.84rem;
      font-weight: 600;
      color: #0f172a;
    }
    .side-list {
      max-height: 680px;
      overflow-y: auto;
      padding: 1rem;
    }
    .side-heading {
      margin: 0 0 0.85rem;
      font-size: 1rem;
    }
    .tab-bar {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }
    .tab-btn {
      padding: 0.55rem 0.75rem;
      border-radius: 8px;
      border: 1px solid var(--fb-border);
      background: #f8fafc;
      font-weight: 600;
      font-size: 0.85rem;
      cursor: pointer;
      &.active {
        background: var(--fb-primary);
        border-color: var(--fb-primary);
        color: #ffffff;
      }
    }
    .entity-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .entity-item {
      border: 1px solid var(--fb-border);
      border-radius: 10px;
      padding: 0.85rem;
      background: #ffffff;
      cursor: pointer;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
      &:hover { border-color: var(--fb-primary); }
      &.selected {
        border-color: var(--fb-primary);
        box-shadow: 0 0 0 2px rgba(27, 77, 62, 0.12);
      }
    }
    .entity-item--inactive {
      background: #f8fafc;
      border-color: #e2e8f0;
      color: #64748b;
      opacity: 0.86;
    }
    .entity-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.25rem;
    }
    .dist-badge {
      font-size: 0.75rem;
      font-weight: 700;
      color: #1b4d3e;
      background: #ecfdf5;
      padding: 0.18rem 0.5rem;
      border-radius: 999px;
      white-space: nowrap;
    }
    .dist-badge--ngo {
      color: #1d4ed8;
      background: #eff6ff;
    }
    .dist-badge--inactive {
      color: #475569;
      background: #e2e8f0;
    }
    .req-pill {
      display: inline-block;
      margin-top: 0.35rem;
      font-size: 0.74rem;
      font-weight: 700;
      color: #92400e;
      background: #fef3c7;
      border: 1px solid #fde68a;
      padding: 0.15rem 0.5rem;
      border-radius: 999px;
    }
    .entity-sub {
      margin: 0.15rem 0;
      font-size: 0.82rem;
      color: var(--fb-text-secondary);
    }
    .entity-addr {
      margin: 0.25rem 0 0;
      font-size: 0.8rem;
      color: var(--fb-muted);
    }
    @media (max-width: 980px) {
      .explorer-layout {
        grid-template-columns: 1fr;
      }
      .side-list {
        max-height: none;
      }
    }
  `]
})
export class MapExplorerComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly donationService = inject(DonationService);
  private readonly donationRequestService = inject(DonationRequestService);
  private readonly donorService = inject(DonorService);
  private readonly recipientService = inject(RecipientService);

  protected readonly loading = signal(false);
  protected readonly locating = signal(false);
  protected readonly isLiveLocation = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly locationNotice = signal<string | null>(null);

  protected readonly donors = signal<NearbyDonor[]>([]);
  protected readonly recipients = signal<NearbyRecipient[]>([]);
  protected readonly requestsByDonationId = signal<Record<string, DonationRequestItem[]>>({});
  protected readonly requestsByRecipientId = signal<Record<string, DonationRequestItem[]>>({});

  protected readonly selectedDonor = signal<NearbyDonor | null>(null);
  protected readonly selectedRecipient = signal<NearbyRecipient | null>(null);

  protected readonly showDonors = signal(true);
  protected readonly showRecipients = signal(true);
  protected readonly activeTab = signal<'donors' | 'ngos'>('donors');

  protected readonly centerLat = signal(26.9124);
  protected readonly centerLng = signal(75.7873);
  protected readonly radiusKm = signal(25);

  protected readonly isDonor = computed(() => this.authService.currentRole() === UserRole.Donor);
  protected readonly isRecipient = computed(() => this.authService.currentRole() === UserRole.RecipientOrganization);
  protected readonly isAdmin = computed(() => this.authService.currentRole() === UserRole.Admin);

  protected readonly visibleDonors = computed(() =>
    this.isDonor() ? [] : this.showDonors() ? this.donors() : []
  );
  protected readonly visibleRecipients = computed(() =>
    this.isRecipient() ? [] : this.showRecipients() ? this.recipients() : []
  );

  protected readonly selectedRecipientRequests = computed(() => {
    const sel = this.selectedRecipient();
    return sel ? this.requestsByRecipientId()[sel.recipientId] ?? [] : [];
  });

  protected readonly pageTitle = computed(() => {
    if (this.isDonor()) return 'All Nearby NGOs Map';
    if (this.isRecipient()) return 'All Nearby Donors Map';
    return 'Platform Map Explorer (Admin)';
  });

  protected readonly pageSubtitle = computed(() => {
    if (this.isDonor()) return 'View all verified NGOs in your radius. Gray pins have no active request yet.';
    if (this.isRecipient()) return 'View all verified donors in your radius. Gray pins have no active food orders right now.';
    return 'Full-visibility map of all verified donors and NGOs in the radius. Gray pins have no active orders or requests.';
  });

  readonly filterForm = this.fb.nonNullable.group({
    latitude: [26.9124],
    longitude: [75.7873],
    radiusKm: [25]
  });

  ngOnInit(): void {
    if (this.isDonor()) {
      this.activeTab.set('ngos');
    } else {
      this.activeTab.set('donors');
    }

    this.resolveInitialLocation();
  }

  private resolveInitialLocation(): void {
    if (navigator?.geolocation) {
      this.locating.set(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.isLiveLocation.set(true);
          this.locationNotice.set(null);
          this.filterForm.patchValue({
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6))
          });
          this.locating.set(false);
          this.loadNearby();
        },
        () => {
          this.locating.set(false);
          this.fallbackToProfileLocation();
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
      return;
    }

    this.fallbackToProfileLocation();
  }

  private fallbackToProfileLocation(): void {
    if (this.isDonor()) {
      this.donorService.getMyProfile().subscribe({
        next: (profile) => {
          const loc = profile.pickupLocations.find((l) => l.latitude !== 0 || l.longitude !== 0);
          if (loc) {
            this.filterForm.patchValue({ latitude: loc.latitude, longitude: loc.longitude });
          } else {
            this.locationNotice.set('Location permission was not granted. Showing default coordinates — click "Use My Location" or enter coordinates.');
          }
          this.loadNearby();
        },
        error: () => {
          this.locationNotice.set('Location permission was not granted. Showing default coordinates.');
          this.loadNearby();
        }
      });
      return;
    }

    if (this.isRecipient()) {
      this.recipientService.getMyProfile().subscribe({
        next: (profile) => {
          const loc = profile.serviceLocations.find((l) => l.latitude !== 0 || l.longitude !== 0);
          if (loc) {
            this.filterForm.patchValue({
              latitude: loc.latitude,
              longitude: loc.longitude,
              radiusKm: profile.serviceRadiusKm || 25
            });
          } else {
            this.locationNotice.set('Location permission was not granted. Showing default coordinates — click "Use My Location" or enter coordinates.');
          }
          this.loadNearby();
        },
        error: () => {
          this.locationNotice.set('Location permission was not granted. Showing default coordinates.');
          this.loadNearby();
        }
      });
      return;
    }

    this.locationNotice.set('Location permission was not granted. Showing default coordinates.');
    this.loadNearby();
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
        this.locationNotice.set(null);
        this.filterForm.patchValue({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6))
        });
        this.locating.set(false);
        this.loadNearby();
      },
      () => {
        this.locating.set(false);
        this.error.set('Unable to access your current location. Please check browser permissions.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  loadNearby(): void {
    const raw = this.filterForm.getRawValue();
    const lat = Number(raw.latitude);
    const lng = Number(raw.longitude);
    const radius = Number(raw.radiusKm) || 25;

    this.centerLat.set(lat);
    this.centerLng.set(lng);
    this.radiusKm.set(radius);
    this.loading.set(true);
    this.error.set(null);
    this.selectedDonor.set(null);
    this.selectedRecipient.set(null);

    if (this.isDonor()) {
      forkJoin({
        recipients: this.donationService
          .getNearbyRecipients({ latitude: lat, longitude: lng, radiusKm: radius, pageSize: 50 })
          .pipe(catchError(() => of(null))),
        myDonations: this.donationService.getMine(1, 50).pipe(catchError(() => of(null)))
      })
        .pipe(
          switchMap(({ recipients, myDonations }) => {
            this.donors.set([]);
            this.recipients.set(recipients?.items ?? []);
            const donationIds = (myDonations?.items ?? []).map((d) => d.donationId);
            if (donationIds.length === 0) {
              return of([] as DonationRequestItem[]);
            }
            return forkJoin(
              donationIds.map((id) =>
                this.donationRequestService.getForDonation(id, 1, 50).pipe(catchError(() => of(null)))
              )
            ).pipe(switchMap((pages) => of(pages.flatMap((p) => p?.items ?? []))));
          })
        )
        .subscribe({
          next: (allRequests) => {
            const grouped: Record<string, DonationRequestItem[]> = {};
            for (const req of allRequests) {
              grouped[req.recipientId] = [...(grouped[req.recipientId] ?? []), req];
            }
            this.requestsByRecipientId.set(grouped);
            this.loading.set(false);
          },
          error: () => {
            this.error.set('Unable to load nearby NGOs.');
            this.loading.set(false);
          }
        });
      return;
    }

    if (this.isRecipient()) {
      forkJoin({
        donors: this.donationService
          .getNearbyDonors({ latitude: lat, longitude: lng, radiusKm: radius, pageSize: 50 })
          .pipe(catchError(() => of(null))),
        myRequests: this.donationRequestService.getMyRequests(1, 50).pipe(catchError(() => of(null)))
      }).subscribe({
        next: ({ donors, myRequests }) => {
          this.recipients.set([]);
          this.donors.set(donors?.items ?? []);
          const grouped: Record<string, DonationRequestItem[]> = {};
          for (const req of myRequests?.items ?? []) {
            grouped[req.donationId] = [...(grouped[req.donationId] ?? []), req];
          }
          this.requestsByDonationId.set(grouped);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load nearby donors.');
          this.loading.set(false);
        }
      });
      return;
    }

    forkJoin({
      donors: this.donationService
        .getNearbyDonors({ latitude: lat, longitude: lng, radiusKm: radius, pageSize: 50 })
        .pipe(catchError(() => of(null))),
      recipients: this.donationService
        .getNearbyRecipients({ latitude: lat, longitude: lng, radiusKm: radius, pageSize: 50 })
        .pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ donors, recipients }) => {
        this.donors.set(donors?.items ?? []);
        this.recipients.set(recipients?.items ?? []);
        if (!donors && !recipients) {
          this.error.set('Unable to load nearby donors and NGOs.');
        }
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load nearby map data.');
        this.loading.set(false);
      }
    });
  }

  isDonorActive(donor: NearbyDonor): boolean {
    return donor.activeDonationCount > 0 || this.hasDonorRequest(donor);
  }

  hasDonorRequest(donor: NearbyDonor): boolean {
    const map = this.requestsByDonationId();
    return donor.activeDonations.some((d) => (map[d.donationId]?.length ?? 0) > 0);
  }

  isRecipientActive(ngo: NearbyRecipient): boolean {
    const hasIncoming = (this.requestsByRecipientId()[ngo.recipientId]?.length ?? 0) > 0;
    return hasIncoming || (this.isAdmin() && (ngo.activeRequestCount ?? 0) > 0);
  }

  selectDonor(donor: NearbyDonor): void {
    this.selectedRecipient.set(null);
    this.selectedDonor.set(donor);
  }

  selectRecipient(recipient: NearbyRecipient): void {
    this.selectedDonor.set(null);
    this.selectedRecipient.set(recipient);
  }

  statusLabel(status: unknown): string {
    return String(status ?? '');
  }

  openDonation(donationId: string): void {
    this.router.navigate(['/recipient/donations', donationId]);
  }

  openMyRequests(): void {
    this.router.navigate(['/recipient/requests']);
  }

  openDonorDonation(donationId: string): void {
    this.router.navigate(['/donor/donations', donationId]);
  }
}