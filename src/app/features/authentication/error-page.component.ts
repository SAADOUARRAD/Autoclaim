import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/auth/auth.service';
import { ROLE_LABELS } from '../../core/models/auth.model';

@Component({
  selector: 'app-error-page',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="error-wrap">
      <div class="ac-card error-card">
        <div class="error-card__code" [class.is-danger]="code() === '403'">
          {{ code() }}
        </div>
        <h1>{{ title() }}</h1>
        <p>{{ description() }}</p>

        @if (auth.currentRole(); as role) {
          <div class="ac-banner ac-banner--info">
            <lucide-icon name="info" [size]="18"></lucide-icon>
            <span>Vous êtes actuellement connecté en tant que <strong>{{ roleLabels[role] }}</strong>.</span>
          </div>
        }

        <div class="error-card__actions">
          @if (auth.isAuthenticated()) {
            <a [routerLink]="homeRoute()" class="ac-btn ac-btn--primary">
              Retour à mon tableau de bord
            </a>
            <button type="button" class="ac-btn ac-btn--secondary" (click)="auth.logout()">
              Changer de compte
            </button>
          } @else {
            <a routerLink="/connexion" class="ac-btn ac-btn--primary">
              Se connecter
            </a>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .error-wrap {
      min-height: 75vh;
      display: grid;
      place-items: center;
      padding: 24px;
    }

    .error-card {
      max-width: 500px;
      width: 100%;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      padding: 36px 28px;

      &__code {
        font-family: var(--ac-font-display);
        font-size: 46px;
        font-weight: 800;
        color: var(--ac-warning);
        line-height: 1;

        &.is-danger {
          color: var(--ac-danger);
        }
      }

      h1 {
        font-size: 22px;
      }

      p {
        margin: 0;
        color: var(--ac-text-secondary);
      }

      &__actions {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        justify-content: center;
        margin-top: 8px;
      }
    }
  `],
})
export class ErrorPageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);
  readonly router = inject(Router);
  readonly roleLabels = ROLE_LABELS;

  readonly code = computed(() => (this.route.snapshot.data?.['code'] as string) || '403');
  readonly title = computed(() =>
    this.code() === '401' ? 'Authentification requise (401)' : 'Accès non autorisé (403)'
  );
  readonly description = computed(() =>
    this.code() === '401'
      ? 'Votre session a expiré ou vous devez être authentifié pour consulter cette ressource.'
      : 'Votre profil utilisateur ne dispose pas des permissions requises pour accéder à cette page.'
  );
  readonly homeRoute = computed(() => this.auth.getDefaultRouteForRole(this.auth.currentRole()));
}
