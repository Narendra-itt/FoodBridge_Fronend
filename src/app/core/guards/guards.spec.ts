import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { UserRole } from '../models/enums';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';

describe('Auth & Role Guards', () => {
  it('authGuard redirects unauthenticated users to /login', () => {
    const authSpy = jasmine.createSpyObj<AuthService>('AuthService', ['isAuthenticated']);
    authSpy.isAuthenticated.and.returnValue(false);

    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: authSpy }]
    });

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );
    const router = TestBed.inject(Router);
    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result as UrlTree)).toBe('/login');
  });

  it('roleGuard allows matching role and redirects mismatched role', () => {
    const authSpy = jasmine.createSpyObj<AuthService>('AuthService', [
      'isAuthenticated',
      'currentRole',
      'getDashboardRouteForRole'
    ]);
    authSpy.isAuthenticated.and.returnValue(true);
    authSpy.currentRole.and.returnValue(UserRole.Donor);
    authSpy.getDashboardRouteForRole.and.returnValue('/donor/dashboard');

    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: authSpy }]
    });

    const donorRoute = { data: { roles: [UserRole.Donor] } } as unknown as ActivatedRouteSnapshot;
    const adminRoute = { data: { roles: [UserRole.Admin] } } as unknown as ActivatedRouteSnapshot;

    const allowed = TestBed.runInInjectionContext(() => roleGuard(donorRoute, {} as RouterStateSnapshot));
    expect(allowed).toBeTrue();

    const denied = TestBed.runInInjectionContext(() => roleGuard(adminRoute, {} as RouterStateSnapshot));
    const router = TestBed.inject(Router);
    expect(denied instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(denied as UrlTree)).toBe('/donor/dashboard');
  });
});
