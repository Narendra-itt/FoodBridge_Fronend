import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import * as L from 'leaflet';
import {
  DonationRequestItem,
  NearbyDonation,
  NearbyDonor,
  NearbyRecipient
} from '../../core/models/donation.models';

@Component({
  selector: 'app-nearby-map',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="map-shell">
      <div class="map-legend" aria-label="Map legend">
        <span class="legend-item">
          <span class="legend-dot legend-dot--center"></span>
          {{ isLiveLocation ? 'My Current Location' : 'Search Center' }} ({{ radiusKm }} km)
        </span>
        @if (showDonorLegend) {
          <span class="legend-item">
            <span class="legend-badge legend-badge--donor" aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              </svg>
            </span>
            Donors ({{ donors.length > 0 ? donors.length : donations.length }})
          </span>
        }
        @if (showRecipientLegend) {
          <span class="legend-item">
            <span class="legend-badge legend-badge--recipient" aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
                <path d="M3 21h18"/>
                <path d="M5 21V7l7-4 7 4v14"/>
                <path d="M9 21v-6h6v6"/>
              </svg>
            </span>
            NGOs ({{ recipients.length }})
          </span>
        }
        <span class="legend-item">
          <span class="legend-dot legend-dot--inactive"></span>
          No Active Order / Request
        </span>
      </div>
      <div #mapContainer class="map-canvas" [style.height]="height" role="region" aria-label="Nearby donors and recipient organizations map"></div>
    </div>
  `,
  styles: [`
    .map-shell {
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      overflow: hidden;
      background: #ffffff;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.05);
    }

    .map-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      align-items: center;
      padding: 0.7rem 1rem;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      font-size: 0.85rem;
      font-weight: 500;
      color: #334155;
    }

    .legend-item {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
    }

    .legend-dot {
      width: 12px;
      height: 12px;
      border-radius: 999px;
      display: inline-block;
      border: 2px solid #ffffff;
      box-shadow: 0 0 0 1px rgba(15, 23, 42, 0.25);
    }

    .legend-dot--center {
      background: #d97706;
    }

    .legend-dot--inactive {
      background: #94a3b8;
    }

    .legend-badge {
      width: 22px;
      height: 22px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
    }

    .legend-badge--donor {
      background: #1b4d3e;
    }

    .legend-badge--recipient {
      background: #1d4ed8;
    }

    .map-canvas {
      width: 100%;
      min-height: 320px;
      z-index: 1;
    }

    :host ::ng-deep .fb-pin {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      border-radius: 999px;
      color: #ffffff;
      border: 2px solid #ffffff;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.3);
    }

    :host ::ng-deep .fb-pin--donor {
      background: #1b4d3e;
    }

    :host ::ng-deep .fb-pin--recipient {
      background: #1d4ed8;
    }

    :host ::ng-deep .fb-pin--inactive {
      width: 28px;
      height: 28px;
      background: #94a3b8;
      opacity: 0.85;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.2);
    }

    :host ::ng-deep .fb-pin--center {
      width: 26px;
      height: 26px;
      background: #d97706;
      box-shadow: 0 0 0 6px rgba(217, 119, 6, 0.22), 0 3px 10px rgba(15, 23, 42, 0.28);
    }

    :host ::ng-deep .fb-pin-req-dot {
      position: absolute;
      top: -2px;
      right: -2px;
      width: 11px;
      height: 11px;
      border-radius: 999px;
      background: #f59e0b;
      border: 2px solid #ffffff;
    }

    :host ::ng-deep .fb-popup-title {
      font-weight: 700;
      font-size: 14px;
      color: #0f172a;
      margin-bottom: 4px;
    }

    :host ::ng-deep .fb-popup-meta {
      font-size: 12px;
      color: #475569;
      line-height: 1.48;
    }

    :host ::ng-deep .fb-popup-req-box {
      margin-top: 8px;
      padding: 6px 8px;
      border-radius: 8px;
      background: #fef3c7;
      border: 1px solid #fde68a;
      font-size: 11.5px;
      color: #78350f;
      line-height: 1.4;
    }

    :host ::ng-deep .fb-popup-muted-box {
      margin-top: 8px;
      padding: 6px 8px;
      border-radius: 8px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      font-size: 11.5px;
      color: #475569;
    }

    :host ::ng-deep .fb-popup-btn {
      margin-top: 8px;
      padding: 5px 10px;
      border: none;
      border-radius: 6px;
      background: #1b4d3e;
      color: #ffffff;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
  `]
})
export class NearbyMapComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('mapContainer', { static: true }) private mapContainer!: ElementRef<HTMLDivElement>;

  @Input() centerLat = 28.6139;
  @Input() centerLng = 77.2090;
  @Input() radiusKm = 10;
  @Input() isLiveLocation = false;
  @Input() showAllAdminDetails = false;
  @Input() donations: NearbyDonation[] = [];
  @Input() donors: NearbyDonor[] = [];
  @Input() recipients: NearbyRecipient[] = [];
  @Input() requestsByDonationId: Record<string, DonationRequestItem[]> = {};
  @Input() requestsByRecipientId: Record<string, DonationRequestItem[]> = {};
  @Input() showDonorLegend = true;
  @Input() showRecipientLegend = true;
  @Input() height = '440px';

  @Output() donationSelected = new EventEmitter<NearbyDonation>();
  @Output() donorSelected = new EventEmitter<NearbyDonor>();
  @Output() recipientSelected = new EventEmitter<NearbyRecipient>();

  private map?: L.Map;
  private markersLayer?: L.LayerGroup;

  ngAfterViewInit(): void {
    this.initMap();
    this.renderMarkers();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      this.map &&
      (changes['centerLat'] ||
        changes['centerLng'] ||
        changes['radiusKm'] ||
        changes['isLiveLocation'] ||
        changes['showAllAdminDetails'] ||
        changes['donations'] ||
        changes['donors'] ||
        changes['recipients'] ||
        changes['requestsByDonationId'] ||
        changes['requestsByRecipientId'])
    ) {
      this.renderMarkers();
    }
  }

  ngOnDestroy(): void {
    this.map?.remove();
    this.map = undefined;
  }

  private initMap(): void {
    this.map = L.map(this.mapContainer.nativeElement, {
      center: [this.centerLat, this.centerLng],
      zoom: 12,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(this.map);

    this.markersLayer = L.layerGroup().addTo(this.map);

    setTimeout(() => {
      this.map?.invalidateSize();
    }, 50);
  }

  private renderMarkers(): void {
    if (!this.map || !this.markersLayer) {
      return;
    }

    this.markersLayer.clearLayers();

    const boundsPoints: L.LatLngExpression[] = [[this.centerLat, this.centerLng]];

    L.circle([this.centerLat, this.centerLng], {
      radius: Math.max(this.radiusKm, 0.5) * 1000,
      color: '#1b4d3e',
      weight: 1.5,
      dashArray: '6 4',
      fillColor: '#2e7d32',
      fillOpacity: 0.06
    }).addTo(this.markersLayer);

    const centerIcon = L.divIcon({
      className: '',
      html: `<div class="fb-pin fb-pin--center" title="${this.isLiveLocation ? 'My Current Location' : 'Search Center'}">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="12" cy="12" r="4"/>
          <line x1="12" y1="2" x2="12" y2="6"/>
          <line x1="12" y1="18" x2="12" y2="22"/>
          <line x1="2" y1="12" x2="6" y2="12"/>
          <line x1="18" y1="12" x2="22" y2="12"/>
        </svg>
      </div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13]
    });

    const centerTitle = this.isLiveLocation ? 'My Current Location' : 'Search Center';
    L.marker([this.centerLat, this.centerLng], { icon: centerIcon })
      .bindPopup(
        `<div class="fb-popup-title">${centerTitle}</div>
         <div class="fb-popup-meta">Lat: ${this.centerLat.toFixed(4)}, Lng: ${this.centerLng.toFixed(4)}<br>Radius: ${this.radiusKm} km</div>`
      )
      .addTo(this.markersLayer);

    for (const donor of this.donors) {
      if (!this.hasValidCoordinates(donor.latitude, donor.longitude)) {
        continue;
      }

      const point: L.LatLngExpression = [donor.latitude, donor.longitude];
      boundsPoints.push(point);

      const donorRequests = donor.activeDonations.flatMap((d) => this.requestsByDonationId[d.donationId] ?? []);
      const isActive = donor.activeDonationCount > 0 || donorRequests.length > 0;
      const pinClass = isActive ? 'fb-pin--donor' : 'fb-pin--inactive';
      const iconSize: [number, number] = isActive ? [34, 34] : [28, 28];
      const iconAnchor: [number, number] = isActive ? [17, 17] : [14, 14];
      const reqDot = donorRequests.length > 0 ? '<span class="fb-pin-req-dot" title="Request submitted"></span>' : '';

      const donorIcon = L.divIcon({
        className: '',
        html: `<div class="fb-pin ${pinClass}" title="${this.escapeHtml(donor.businessName)}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
          </svg>
          ${reqDot}
        </div>`,
        iconSize,
        iconAnchor
      });

      const marker = L.marker(point, { icon: donorIcon });
      marker.bindPopup(this.buildDonorPopup(donor, donorRequests));
      marker.on('click', () => this.donorSelected.emit(donor));
      marker.addTo(this.markersLayer);
    }

    for (const donation of this.donations) {
      if (!this.hasValidCoordinates(donation.latitude, donation.longitude)) {
        continue;
      }

      const point: L.LatLngExpression = [donation.latitude, donation.longitude];
      boundsPoints.push(point);

      const reqs = this.requestsByDonationId[donation.donationId] ?? [];
      const reqDot = reqs.length > 0 ? '<span class="fb-pin-req-dot" title="Request submitted"></span>' : '';

      const donorIcon = L.divIcon({
        className: '',
        html: `<div class="fb-pin fb-pin--donor" title="Donor / Food Donation">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
          </svg>
          ${reqDot}
        </div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17]
      });

      const marker = L.marker(point, { icon: donorIcon });
      marker.bindPopup(this.buildDonationPopup(donation, reqs));
      marker.on('click', () => this.donationSelected.emit(donation));
      marker.addTo(this.markersLayer);
    }

    for (const recipient of this.recipients) {
      if (!this.hasValidCoordinates(recipient.latitude, recipient.longitude)) {
        continue;
      }

      const point: L.LatLngExpression = [recipient.latitude, recipient.longitude];
      boundsPoints.push(point);

      const reqs = this.requestsByRecipientId[recipient.recipientId] ?? [];
      const hasOrderOrRequest = reqs.length > 0 || (this.showAllAdminDetails && (recipient.activeRequestCount ?? 0) > 0);
      const pinClass = hasOrderOrRequest ? 'fb-pin--recipient' : 'fb-pin--inactive';
      const iconSize: [number, number] = hasOrderOrRequest ? [34, 34] : [28, 28];
      const iconAnchor: [number, number] = hasOrderOrRequest ? [17, 17] : [14, 14];
      const reqDot = reqs.length > 0 ? '<span class="fb-pin-req-dot" title="Active request"></span>' : '';

      const recipientIcon = L.divIcon({
        className: '',
        html: `<div class="fb-pin ${pinClass}" title="NGO / Recipient Organization">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="M3 21h18"/>
            <path d="M5 21V7l7-4 7 4v14"/>
            <path d="M9 21v-6h6v6"/>
          </svg>
          ${reqDot}
        </div>`,
        iconSize,
        iconAnchor
      });

      const marker = L.marker(point, { icon: recipientIcon });
      marker.bindPopup(this.buildRecipientPopup(recipient, reqs));
      marker.on('click', () => this.recipientSelected.emit(recipient));
      marker.addTo(this.markersLayer);
    }

    if (boundsPoints.length > 1) {
      this.map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 14 });
    } else {
      this.map.setView([this.centerLat, this.centerLng], 12);
    }
  }

  private buildDonorPopup(donor: NearbyDonor, requests: DonationRequestItem[]): HTMLElement {
    const wrapper = document.createElement('div');
    const adminExtras = this.showAllAdminDetails
      ? `<br><strong>Coords:</strong> ${donor.latitude.toFixed(4)}, ${donor.longitude.toFixed(4)}`
      : '';

    const activeBox = donor.activeDonations.length > 0
      ? `<div class="fb-popup-req-box">
          <strong>Active Donations (${donor.activeDonations.length}):</strong><br>
          ${donor.activeDonations
            .slice(0, 3)
            .map((d) => `${this.escapeHtml(d.foodName)} (${d.remainingQuantity} ${this.escapeHtml(d.unit)})`)
            .join('<br>')}
        </div>`
      : `<div class="fb-popup-muted-box">No active food donations or orders right now.</div>`;

    const requestSummary = requests.length > 0
      ? `<div class="fb-popup-req-box">
          <strong>Your Request(s) (${requests.length}):</strong><br>
          ${requests
            .map(
              (r) =>
                `Status: <strong>${this.escapeHtml(String(r.status))}</strong> � Qty: ${r.requestedQuantity}${
                  r.approvedQuantity != null ? ` (Approved: ${r.approvedQuantity})` : ''
                }`
            )
            .join('<br>')}
        </div>`
      : '';

    wrapper.innerHTML = `
      <div class="fb-popup-title">${this.escapeHtml(donor.businessName)}</div>
      <div class="fb-popup-meta">
        <strong>Type:</strong> Verified Donor<br>
        <strong>Distance:</strong> ${donor.distanceKm.toFixed(1)} km<br>
        <strong>Address:</strong> ${this.escapeHtml(donor.address)}
        ${adminExtras}
      </div>
      ${activeBox}
      ${requestSummary}
    `;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fb-popup-btn';
    button.textContent = donor.activeDonations.length > 0 ? 'Inspect Donations' : 'Inspect Donor';
    button.addEventListener('click', () => this.donorSelected.emit(donor));
    wrapper.appendChild(button);
    return wrapper;
  }

  private buildDonationPopup(donation: NearbyDonation, requests: DonationRequestItem[]): HTMLElement {
    const wrapper = document.createElement('div');
    const adminExtras = this.showAllAdminDetails
      ? `<br><strong>Category:</strong> ${this.escapeHtml(donation.category)}<br>
         <strong>Pickup Window:</strong> ${this.formatDate(donation.pickupStart)} - ${this.formatDate(donation.pickupDeadline)}<br>
         <strong>Safe Until:</strong> ${this.formatDate(donation.safeUntil)}<br>
         <strong>Coords:</strong> ${donation.latitude.toFixed(4)}, ${donation.longitude.toFixed(4)}`
      : '';

    const requestSummary = requests.length > 0
      ? `<div class="fb-popup-req-box">
          <strong>Request Submitted (${requests.length}):</strong><br>
          ${requests
            .map(
              (r) =>
                `Status: <strong>${this.escapeHtml(String(r.status))}</strong> � Requested: ${r.requestedQuantity}${
                  r.approvedQuantity != null ? ` � Approved: ${r.approvedQuantity}` : ''
                }`
            )
            .join('<br>')}
        </div>`
      : '';

    wrapper.innerHTML = `
      <div class="fb-popup-title">${this.escapeHtml(donation.foodName)}</div>
      <div class="fb-popup-meta">
        <strong>Donor:</strong> ${this.escapeHtml(donation.donorBusinessName)}<br>
        <strong>Available:</strong> ${donation.remainingQuantity} ${this.escapeHtml(donation.unit)} (${this.escapeHtml(donation.dietType)})<br>
        <strong>Distance:</strong> ${donation.distanceKm.toFixed(1)} km<br>
        <strong>Address:</strong> ${this.escapeHtml(donation.address)}
        ${adminExtras}
      </div>
      ${requestSummary}
    `;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fb-popup-btn';
    button.textContent = requests.length > 0 ? 'View Request & Donation' : 'View / Request';
    button.addEventListener('click', () => this.donationSelected.emit(donation));
    wrapper.appendChild(button);
    return wrapper;
  }

  private buildRecipientPopup(recipient: NearbyRecipient, requests: DonationRequestItem[]): HTMLElement {
    const wrapper = document.createElement('div');
    const adminExtras = this.showAllAdminDetails
      ? `<br><strong>Total Requests:</strong> ${recipient.activeRequestCount ?? 0}<br>
         <strong>Coords:</strong> ${recipient.latitude.toFixed(4)}, ${recipient.longitude.toFixed(4)}`
      : '';

    const requestSummary = requests.length > 0
      ? `<div class="fb-popup-req-box">
          <strong>Incoming Request(s) (${requests.length}):</strong><br>
          ${requests
            .map(
              (r) =>
                `Status: <strong>${this.escapeHtml(String(r.status))}</strong> � Qty: ${r.requestedQuantity}${
                  r.approvedQuantity != null ? ` (Approved: ${r.approvedQuantity})` : ''
                }`
            )
            .join('<br>')}
        </div>`
      : `<div class="fb-popup-muted-box">No active order or request right now.</div>`;

    wrapper.innerHTML = `
      <div class="fb-popup-title">${this.escapeHtml(recipient.organizationName)}</div>
      <div class="fb-popup-meta">
        <strong>Type:</strong> Verified NGO<br>
        <strong>Capacity:</strong> ${recipient.capacity} meals<br>
        <strong>Service Radius:</strong> ${recipient.serviceRadiusKm} km<br>
        <strong>Collection:</strong> ${this.escapeHtml(recipient.collectionCapability)}<br>
        <strong>Distance:</strong> ${recipient.distanceKm.toFixed(1)} km<br>
        <strong>Address:</strong> ${this.escapeHtml(recipient.address)}
        ${adminExtras}
      </div>
      ${requestSummary}
    `;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fb-popup-btn';
    button.textContent = requests.length > 0 ? 'Inspect Request Details' : 'Inspect NGO';
    button.addEventListener('click', () => this.recipientSelected.emit(recipient));
    wrapper.appendChild(button);
    return wrapper;
  }

  private hasValidCoordinates(lat: number, lng: number): boolean {
    return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
  }

  private formatDate(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}