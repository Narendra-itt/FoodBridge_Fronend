import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AccountStatus, UserRole } from '../models/enums';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should store session signals on login', () => {
    service.login({ email: 'donor@test.com', password: 'Password123!' }).subscribe((res) => {
      expect(res.email).toBe('donor@test.com');
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush({
      success: true,
      data: {
        userId: '11111111-1111-1111-1111-111111111111',
        name: 'Test Donor',
        email: 'donor@test.com',
        role: UserRole.Donor,
        accountStatus: AccountStatus.Active,
        accessToken: 'jwt-token',
        accessTokenExpiresAt: '2026-12-16T22:00:00Z',
        refreshToken: 'refresh-token'
      }
    });

    expect(service.isAuthenticated()).toBeTrue();
    expect(service.currentRole()).toBe(UserRole.Donor);
    expect(service.getAccessToken()).toBe('jwt-token');
  });

  it('should return role-specific dashboard routes', () => {
    expect(service.getDashboardRouteForRole(UserRole.Donor)).toBe('/donor/dashboard');
    expect(service.getDashboardRouteForRole(UserRole.RecipientOrganization)).toBe('/recipient/dashboard');
    expect(service.getDashboardRouteForRole(UserRole.Admin)).toBe('/admin/dashboard');
  });
});
