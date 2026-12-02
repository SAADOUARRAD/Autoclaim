import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/auth/auth.service';
import { ROLE_LABELS, UserRole } from '../../core/models/auth.model';
import { NotificationService } from '../../core/services/notification.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="auth-page">
      <section class="auth-hero">
        <div class="auth-hero__brand">
          <div class="auth-hero__logo">
            <lucide-icon name="shield-check" [size]="24"></lucide-icon>
          </div>
          <span>AutoClaim InsurTech</span>
        </div>

        <h1>Gestion intelligente des sinistres automobiles</h1>
        <p>
          Plateforme unifiée pour les assurés, conducteurs tiers, gestionnaires,
          experts automobiles et garages agréés. Constat numérique, détection de risque
          et assistant contractuel RAG.
        </p>

        <div class="auth-hero__highlights">
          <div class="auth-hero__item">
            <lucide-icon name="qr-code" [size]="18"></lucide-icon>
            <span>Constat amiable numérique partagé par QR Code sans création de compte pour le tiers</span>
          </div>
          <div class="auth-hero__item">
            <lucide-icon name="shield-alert" [size]="18"></lucide-icon>
            <span>Scoring de fraude assisté : la décision finale reste toujours humaine</span>
          </div>
          <div class="auth-hero__item">
            <lucide-icon name="bot" [size]="18"></lucide-icon>
            <span>Assistant RAG sourcé avec citations exactes des clauses et pages PDF</span>
          </div>
        </div>

        <div class="auth-hero__public-link">
          <span>Vous êtes un conducteur tiers invité à compléter un constat ?</span>
          <a routerLink="/tiers/constat/INV-MAILLOT-2026" class="ac-btn ac-btn--secondary ac-btn--sm">
            Accéder au constat public (Démo INV-MAILLOT-2026)
          </a>
        </div>
      </section>

      <section class="auth-panel">
        <div class="ac-card auth-card">
          <div class="auth-card__head">
            <h2>Connexion à votre espace</h2>
            <p>Authentification sécurisée JWT • Redirection automatique selon votre profil</p>
          </div>

          @if (errorMessage()) {
            <div class="ac-banner ac-banner--danger" role="alert">
              <lucide-icon name="triangle-alert" [size]="18"></lucide-icon>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="auth-form">
            <div class="ac-field">
              <label for="email">Adresse e-mail professionnelle ou assuré</label>
              <input
                id="email"
                type="email"
                formControlName="email"
                placeholder="ex: camille.laurent@autoclaim.fr"
                [class.is-invalid]="loginForm.controls.email.touched && loginForm.controls.email.invalid"
              />
              @if (loginForm.controls.email.touched && loginForm.controls.email.errors) {
                <span class="ac-error">Veuillez saisir une adresse e-mail valide.</span>
              }
            </div>

            <div class="ac-field">
              <label for="password">Mot de passe</label>
              <input
                id="password"
                type="password"
                formControlName="password"
                placeholder="••••••••"
                [class.is-invalid]="loginForm.controls.password.touched && loginForm.controls.password.invalid"
              />
              @if (loginForm.controls.password.touched && loginForm.controls.password.errors) {
                <span class="ac-error">Le mot de passe doit contenir au moins 4 caractères.</span>
              }
            </div>

            <button type="submit" class="ac-btn ac-btn--primary auth-submit" [disabled]="loading()">
              @if (loading()) {
                <span class="ac-spinner"></span>
                Connexion en cours...
              } @else {
                <lucide-icon name="lock" [size]="16"></lucide-icon>
                Se connecter
              }
            </button>
          </form>

          @if (isMockMode) {
            <div class="demo-roles">
              <div class="demo-roles__title">
                <span>Mode Démonstration (API simulée) — Accès rapide par rôle</span>
              </div>
              <div class="demo-roles__grid">
                @for (item of demoRoles; track item.role) {
                  <button
                    type="button"
                    class="demo-role-btn"
                    [disabled]="loading()"
                    (click)="loginAsDemo(item.role)"
                  >
                    <lucide-icon [name]="item.icon" [size]="16"></lucide-icon>
                    <div>
                      <strong>{{ item.label }}</strong>
                      <span>{{ item.hint }}</span>
                    </div>
                  </button>
                }
              </div>
            </div>
          }
        </div>
      </section>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: grid;
      grid-template-columns: 1.05fr 1fr;
      background: var(--ac-bg);

      @media (max-width: 960px) {
        grid-template-columns: 1fr;
      }
    }

    .auth-hero {
      background: linear-gradient(155deg, var(--ac-navy-950) 0%, var(--ac-navy-900) 55%, #163766 100%);
      color: #fff;
      padding: 48px 52px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 24px;

      &__brand {
        display: flex;
        align-items: center;
        gap: 12px;
        font-family: var(--ac-font-display);
        font-size: 20px;
        font-weight: 800;
      }

      &__logo {
        width: 44px;
        height: 44px;
        border-radius: 11px;
        background: var(--ac-blue-600);
        display: grid;
        place-items: center;
      }

      h1 {
        color: #fff;
        font-size: 34px;
        line-height: 1.18;
        max-width: 520px;
      }

      p {
        margin: 0;
        color: #cbd5e1;
        font-size: 15px;
        max-width: 520px;
      }

      &__highlights {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-top: 4px;
      }

      &__item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        font-size: 13.5px;
        color: #e2e8f0;

        lucide-icon { color: #60a5fa; flex-shrink: 0; }
      }

      &__public-link {
        margin-top: 8px;
        padding-top: 18px;
        border-top: 1px solid rgba(255, 255, 255, 0.12);
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
        font-size: 13px;
        color: #cbd5e1;
      }
    }

    .auth-panel {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 36px 24px;
    }

    .auth-card {
      width: 100%;
      max-width: 480px;
      display: flex;
      flex-direction: column;
      gap: 18px;
      padding: 28px;

      &__head {
        h2 { font-size: 22px; color: var(--ac-navy-900); }
        p { margin: 4px 0 0; font-size: 13px; color: var(--ac-text-muted); }
      }
    }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .auth-submit {
      width: 100%;
      padding: 11px 16px;
      margin-top: 4px;
    }

    .demo-roles {
      border-top: 1px solid var(--ac-border);
      padding-top: 16px;

      &__title {
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--ac-text-muted);
        margin-bottom: 10px;
      }

      &__grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;

        @media (max-width: 500px) {
          grid-template-columns: 1fr;
        }
      }
    }

    .demo-role-btn {
      display: flex;
      align-items: center;
      gap: 9px;
      text-align: left;
      padding: 9px 11px;
      border-radius: 8px;
      border: 1px solid var(--ac-border);
      background: var(--ac-bg);
      cursor: pointer;
      transition: border-color 0.15s ease, background-color 0.15s ease;

      lucide-icon { color: var(--ac-blue-600); flex-shrink: 0; }

      strong {
        display: block;
        font-size: 12.5px;
        color: var(--ac-navy-900);
      }
      span {
        font-size: 11px;
        color: var(--ac-text-muted);
      }

      &:hover:not(:disabled) {
        background: var(--ac-blue-50);
        border-color: var(--ac-blue-500);
      }
    }
  `],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);

  readonly isMockMode = environment.useMockApi;
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly loginForm = this.fb.nonNullable.group({
    email: ['camille.laurent@autoclaim.fr', [Validators.required, Validators.email]],
    password: ['Demo2026!', [Validators.required, Validators.minLength(4)]],
  });

  readonly demoRoles: { role: UserRole; label: string; hint: string; icon: string }[] = [
    { role: 'INSURED', label: ROLE_LABELS.INSURED, hint: 'Camille Laurent', icon: 'car' },
    { role: 'THIRD_PARTY', label: ROLE_LABELS.THIRD_PARTY, hint: 'Tiers B', icon: 'file-text' },
    { role: 'MANAGER', label: ROLE_LABELS.MANAGER, hint: 'Sophie Martin', icon: 'shield-check' },
    { role: 'EXPERT', label: ROLE_LABELS.EXPERT, hint: 'Marc Lefèvre', icon: 'scale' },
    { role: 'GARAGE', label: ROLE_LABELS.GARAGE, hint: 'Karim Benali', icon: 'wrench' },
    { role: 'ADMIN', label: ROLE_LABELS.ADMIN, hint: 'Claire Dubois', icon: 'users' },
  ];

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    this.auth.login(this.loginForm.getRawValue()).subscribe({
      next: (session) => {
        this.loading.set(false);
        this.notifications.success(
          `Bienvenue ${session.user.firstName}`,
          `Connecté en tant que ${ROLE_LABELS[session.user.role]}.`
        );
        void this.router.navigate([this.auth.getDefaultRouteForRole(session.user.role)]);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err?.error?.message || 'Impossible de vous authentifier.');
      },
    });
  }

  loginAsDemo(role: UserRole): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.auth.loginWithDemoRole(role).subscribe({
      next: (session) => {
        this.loading.set(false);
        this.notifications.success(
          `Session ${ROLE_LABELS[role]} activée`,
          `${session.user.firstName} ${session.user.lastName}`
        );
        void this.router.navigate([this.auth.getDefaultRouteForRole(role)]);
      },
      error: () => {
        this.loading.set(false);
        this.errorMessage.set('Erreur lors du chargement du profil de démonstration.');
      },
    });
  }
}
