import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, delay, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthTokens,
  LoginRequest,
  ROLE_DEFAULT_ROUTES,
  UserProfile,
  UserRole,
  UserSession,
} from '../models/auth.model';
import { NotificationService } from '../services/notification.service';

const SESSION_STORAGE_KEY = 'autoclaim_session_v1';

export const DEMO_ACCOUNTS: UserProfile[] = [
  {
    id: 'usr-insured-1',
    email: 'camille.laurent@autoclaim.fr',
    firstName: 'Camille',
    lastName: 'Laurent',
    role: 'INSURED',
    phone: '06 14 28 39 50',
    departmentOrAgency: 'Agence Paris Opéra',
    active: true,
    createdAt: '2025-03-10T09:00:00Z',
  },
  {
    id: 'usr-third-1',
    email: 'lucas.moreau@email.fr',
    firstName: 'Lucas',
    lastName: 'Moreau',
    role: 'THIRD_PARTY',
    phone: '06 72 19 44 82',
    departmentOrAgency: 'Conducteur Tiers B',
    active: true,
    createdAt: '2026-11-12T14:20:00Z',
  },
  {
    id: 'usr-manager-1',
    email: 'sophie.martin@autoclaim.fr',
    firstName: 'Sophie',
    lastName: 'Martin',
    role: 'MANAGER',
    phone: '01 44 55 12 09',
    departmentOrAgency: 'Pôle Sinistres Corporels & Matériels',
    active: true,
    createdAt: '2024-01-15T08:30:00Z',
  },
  {
    id: 'usr-expert-1',
    email: 'marc.lefevre@cabinet-expertise.fr',
    firstName: 'Marc',
    lastName: 'Lefèvre',
    role: 'EXPERT',
    phone: '06 88 31 04 17',
    departmentOrAgency: 'Cabinet BCA Île-de-France',
    active: true,
    createdAt: '2024-06-20T10:00:00Z',
  },
  {
    id: 'usr-garage-1',
    email: 'atelier@garage-etoile.fr',
    firstName: 'Karim',
    lastName: 'Benali',
    role: 'GARAGE',
    phone: '01 47 22 89 10',
    departmentOrAgency: 'Carrosserie de l\'Étoile (Agréé)',
    active: true,
    createdAt: '2024-09-05T11:15:00Z',
  },
  {
    id: 'usr-admin-1',
    email: 'admin@autoclaim.fr',
    firstName: 'Claire',
    lastName: 'Dubois',
    role: 'ADMIN',
    phone: '01 44 55 10 00',
    departmentOrAgency: 'Direction SI & Conformité',
    active: true,
    createdAt: '2023-11-01T08:00:00Z',
  },
];

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);

  private readonly sessionSignal = signal<UserSession | null>(this.restoreSession());

  readonly session = this.sessionSignal.asReadonly();
  readonly currentUser = computed(() => this.sessionSignal()?.user ?? null);
  readonly currentRole = computed<UserRole | null>(() => this.sessionSignal()?.user.role ?? null);
  readonly isAuthenticated = computed(() => {
    const sess = this.sessionSignal();
    return Boolean(sess?.tokens.accessToken && sess.tokens.expiresAt > Date.now());
  });

  login(payload: LoginRequest): Observable<UserSession> {
    if (!environment.useMockApi) {
      return this.http.post<UserSession>(`${environment.apiBaseUrl}/auth/login`, payload).pipe(
        tap((session) => this.persistSession(session))
      );
    }

    const normalizedEmail = payload.email.trim().toLowerCase();
    const matched = DEMO_ACCOUNTS.find((acc) => acc.email.toLowerCase() === normalizedEmail);

    if (!matched || payload.password.length < 4) {
      return throwError(() => ({
        status: 401,
        error: { message: 'Identifiants invalides. Vérifiez votre email et votre mot de passe.' },
      })).pipe(delay(environment.mockLatencyMs));
    }

    const session = this.buildMockSession(matched);
    return of(session).pipe(
      delay(environment.mockLatencyMs),
      tap((s) => this.persistSession(s))
    );
  }

  loginWithDemoRole(role: UserRole): Observable<UserSession> {
    const account = DEMO_ACCOUNTS.find((acc) => acc.role === role);
    if (!account) {
      return throwError(() => new Error(`Aucun profil de démonstration pour ${role}`));
    }
    const session = this.buildMockSession(account);
    return of(session).pipe(
      delay(180),
      tap((s) => this.persistSession(s))
    );
  }

  refreshToken(): Observable<AuthTokens> {
    const current = this.sessionSignal();
    if (!current?.tokens.refreshToken) {
      return throwError(() => ({ status: 401, error: { message: 'Session expirée.' } }));
    }

    if (!environment.useMockApi) {
      return this.http
        .post<AuthTokens>(`${environment.apiBaseUrl}/auth/refresh`, {
          refreshToken: current.tokens.refreshToken,
        })
        .pipe(
          tap((tokens) => {
            this.persistSession({ ...current, tokens });
          })
        );
    }

    const renewed: AuthTokens = {
      accessToken: `mock-jwt-${current.user.role.toLowerCase()}-${Date.now()}`,
      refreshToken: current.tokens.refreshToken,
      expiresAt: Date.now() + 1000 * 60 * 60 * 4,
    };
    return of(renewed).pipe(
      delay(150),
      tap((tokens) => this.persistSession({ ...current, tokens }))
    );
  }

  getAccessToken(): string | null {
    return this.sessionSignal()?.tokens.accessToken ?? null;
  }

  getDefaultRouteForRole(role?: UserRole | null): string {
    if (!role) return '/connexion';
    return ROLE_DEFAULT_ROUTES[role] ?? '/connexion';
  }

  hasAnyRole(allowedRoles: UserRole[]): boolean {
    const role = this.currentRole();
    return role !== null && allowedRoles.includes(role);
  }

  logout(notify = true): void {
    if (!environment.useMockApi) {
      this.http.post(`${environment.apiBaseUrl}/auth/logout`, {}).subscribe({ error: () => void 0 });
    }
    localStorage.removeItem(SESSION_STORAGE_KEY);
    this.sessionSignal.set(null);
    if (notify) {
      this.notifications.info('Déconnexion effectuée', 'Votre session a été fermée en toute sécurité.');
    }
    void this.router.navigate(['/connexion']);
  }

  private buildMockSession(user: UserProfile): UserSession {
    return {
      user,
      tokens: {
        accessToken: `mock-jwt-${user.role.toLowerCase()}-${Date.now()}`,
        refreshToken: `mock-refresh-${user.id}`,
        expiresAt: Date.now() + 1000 * 60 * 60 * 8,
      },
    };
  }

  private persistSession(session: UserSession): void {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    this.sessionSignal.set(session);
  }

  private restoreSession(): UserSession | null {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as UserSession;
      if (!parsed?.tokens?.expiresAt || parsed.tokens.expiresAt < Date.now()) {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
}
