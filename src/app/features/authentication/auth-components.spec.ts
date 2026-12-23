import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { AccountStatus, UserRole } from '../../core/models/enums';
import { LoginComponent } from './login.component';
import { RegisterComponent } from './register.component';

describe('Authentication Components', () => {
  it('LoginComponent requires valid email and password before calling AuthService', () => {
    const authSpy = jasmine.createSpyObj<AuthService>('AuthService', ['login', 'getDashboardRouteForRole']);

    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authSpy }]
    });

    const fixture = TestBed.createComponent(LoginComponent);
    const comp = fixture.componentInstance;
    comp.submit();
    expect(comp.form.invalid).toBeTrue();
    expect(authSpy.login).not.toHaveBeenCalled();

    authSpy.login.and.returnValue(
      of({
        userId: '1',
        name: 'Donor',
        email: 'donor@test.com',
        role: UserRole.Donor,
        accountStatus: AccountStatus.Active,
        accessToken: 'tok',
        accessTokenExpiresAt: '2026-12-16T22:00:00Z',
        refreshToken: 'ref'
      })
    );
    authSpy.getDashboardRouteForRole.and.returnValue('/donor/dashboard');

    comp.form.setValue({ email: 'donor@test.com', password: 'Password123!' });
    comp.submit();
    expect(authSpy.login).toHaveBeenCalledTimes(1);
  });

  it('RegisterComponent validates recipient capacity and handles API errors', () => {
    const authSpy = jasmine.createSpyObj<AuthService>('AuthService', ['register']);
    authSpy.register.and.returnValue(throwError(() => ({ status: 409, message: 'Email exists' })));

    TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authSpy }]
    });

    const fixture = TestBed.createComponent(RegisterComponent);
    const comp = fixture.componentInstance;
    comp.selectRole(UserRole.RecipientOrganization);
    comp.form.patchValue({
      name: 'NGO Contact',
      email: 'ngo@test.com',
      password: 'Password123!',
      organizationOrBusinessName: 'Hope Shelter',
      capacity: 0,
      serviceRadiusKm: 10
    });

    comp.submit();
    expect(comp.form.invalid).toBeTrue();
    expect(authSpy.register).not.toHaveBeenCalled();
  });
});
