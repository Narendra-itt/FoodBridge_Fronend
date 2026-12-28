import { HttpBackend, HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, of } from 'rxjs';

export interface GeocodedAddress {
  displayName: string;
  latitude: number;
  longitude: number;
}

interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
}

@Injectable({ providedIn: 'root' })
export class GeocodingService {
  // Use HttpBackend directly so AuthInterceptor/ErrorInterceptor never attach app JWTs to third-party requests.
  private readonly rawHttp = new HttpClient(inject(HttpBackend));
  private readonly nominatimUrl = 'https://nominatim.openstreetmap.org/search';
  // Bounding box covering Jaipur metropolitan area (west, north, east, south)
  private readonly jaipurViewbox = '75.60,27.08,75.98,26.70';

  searchJaipurAddresses(query: string): Observable<GeocodedAddress[]> {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return of([]);
    }

    const searchQuery = trimmed.toLowerCase().includes('jaipur')
      ? trimmed
      : `${trimmed}, Jaipur, Rajasthan`;

    const params = new HttpParams()
      .set('format', 'json')
      .set('addressdetails', '1')
      .set('countrycodes', 'in')
      .set('viewbox', this.jaipurViewbox)
      .set('bounded', '1')
      .set('limit', '8')
      .set('q', searchQuery);

    return this.rawHttp.get<NominatimResult[]>(this.nominatimUrl, { params }).pipe(
      map((results) =>
        (results ?? [])
          .map((item) => ({
            displayName: item.display_name,
            latitude: Number(Number(item.lat).toFixed(6)),
            longitude: Number(Number(item.lon).toFixed(6))
          }))
          .filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
      )
    );
  }
}