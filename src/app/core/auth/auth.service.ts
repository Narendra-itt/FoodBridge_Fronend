import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
  UserProfile
} from '../models/account.models';
import { ApiResponse } from '../models/api.models';
import { AccountStatus, UserRole } from '../models/enums';

interface StoredSession {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  accountStatus: AccountStatus;
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
}

const SESSION_STORAGE_KEY = 'foodbridge_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;

  private readonly sessionSignal = signal<StoredSession | null>(this.loadStoredSession());

  readonly session = this.sessionSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.sessionSignal() !== null);
  readonly currentRole = computed(() => this.sessionSignal()?.role ?? null);
  readonly currentUserName = computed(() => this.sessionSignal()?.name ?? '');
  readonly currentAccountStatus = computed(() => this.sessionSignal()?.accountStatus ?? null);
  readonly isPendingVerification = computed(
    () => this.sessionSignal()?.accountStatus === AccountStatus.PendingVerification
  );

  getAccessToken(): string | null {
    return this.sessionSignal()?.accessToken ?? null;
  }

  getRefreshToken(): string | null {
    return this.sessionSignal()?.refreshToken ?? null;
  }

  register(payload: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<ApiResponse<RegisterResponse>>(`${this.baseUrl}/register`, payload).pipe(
      map((res) => this.unwrap(res))
    );
  }

  sendOtp(email: string, purpose = 'Registration'): Observable<{ email: string; expiresAt: string; emailDispatched: boolean }> {
    return this.http
      .post<ApiResponse<{ email: string; expiresAt: string; emailDispatched: boolean }>>(`${this.baseUrl}/send-otp`, {
        email,
        purpose
      })
      .pipe(map((res) => this.unwrap(res)));
  }

  verifyOtp(email: string, code: string, purpose = 'Registration'): Observable<{ verified: boolean; message: string }> {
    return this.http
      .post<ApiResponse<{ verified: boolean; message: string }>>(`${this.baseUrl}/verify-otp`, {
        email,
        code,
        purpose
      })
      .pipe(map((res) => this.unwrap(res)));
  }

  login(payload: LoginRequest): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.baseUrl}/login`, payload).pipe(
      map((res) => this.unwrap(res)),
      tap((auth) => this.persistSession(auth))
    );
  }

  refreshToken(): Observable<AuthResponse> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('No refresh token available.'));
    }

    return this.http.post<ApiResponse<AuthResponse>>(`${this.baseUrl}/refresh`, { refreshToken }).pipe(
      map((res) => this.unwrap(res)),
      tap((auth) => this.persistSession(auth))
    );
  }

  logout(navigateToLogin = true): Observable<void> {
    const refreshToken = this.getRefreshToken();
    const request$ = this.getAccessToken()
      ? this.http.post<ApiResponse<unknown>>(`${this.baseUrl}/logout`, { refreshToken }).pipe(
          map(() => void 0),
          catchError(() => of(void 0))
        )
      : of(void 0);

    return request$.pipe(
      tap(() => {
        this.clearSession();
        if (navigateToLogin) {
          void this.router.navigate(['/login']);
        }
      })
    );
  }

  syncUserProfile(profile: UserProfile): void {
    const current = this.sessionSignal();
    if (!current) return;

    const updated: StoredSession = {
      ...current,
      name: profile.name,
      email: profile.email,
      role: profile.role,
      accountStatus: profile.accountStatus
    };
    this.persistSession(updated);
  }

  clearSession(): void {
    this.sessionSignal.set(null);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }

  getDashboardRouteForRole(role: UserRole | null): string {
    switch (role) {
      case UserRole.Donor:
        return '/donor/dashboard';
      case UserRole.RecipientOrganization:
        return '/recipient/dashboard';
      case UserRole.Admin:
        return '/admin/dashboard';
      default:
        return '/';
    }
  }

  private persistSession(auth: AuthResponse | StoredSession): void {
    const session: StoredSession = {
      userId: auth.userId,
      name: auth.name,
      email: auth.email,
      role: auth.role,
      accountStatus: auth.accountStatus,
      accessToken: auth.accessToken,
      accessTokenExpiresAt: auth.accessTokenExpiresAt,
      refreshToken: auth.refreshToken
    };

    this.sessionSignal.set(session);
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  }

  private loadStoredSession(): StoredSession | null {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as StoredSession) : null;
    } catch {
      return null;
    }
  }

  private unwrap<T>(res: ApiResponse<T>): T {
    if (!res.success || res.data === null) {
      throw new Error(res.message ?? 'Request failed.');
    }
    return res.data;
  }
}
