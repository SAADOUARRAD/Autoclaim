import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/auth/auth.service';
import { Claim, ClaimStatus } from '../../core/models/claim.model';
import { ClaimApiService } from '../../core/services/claim-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-insured-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    CurrencyPipe,
    LucideAngularModule,
    StatCardComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Bonjour {{ auth.currentUser()?.firstName }}</h1>
        <p>Suivez l'avancement de vos sinistres, vos contrats et accédez à vos services assuré.</p>
      </div>
      <div class="ac-page-actions">
        <a routerLink="/constat-amiable" class="ac-btn ac-btn--secondary">
          <lucide-icon name="file-text" [size]="16"></lucide-icon>
          Constat amiable numérique
        </a>
        <a routerLink="/assure/declarer" class="ac-btn ac-btn--primary">
          <lucide-icon name="plus" [size]="16"></lucide-icon>
          Déclarer un sinistre
        </a>
      </div>
    </div>

    <div class="ac-grid ac-grid--4 stats-row">
      <app-stat-card
        label="Total de mes sinistres"
        [value]="claims().length"
        icon="clipboard-list"
        tone="navy"
      ></app-stat-card>
      <app-stat-card
        label="Dossiers en cours"
        [value]="inProgressCount()"
        icon="clock"
        tone="warning"
        subtitle="Instruction, expertise ou réparation"
      ></app-stat-card>
      <app-stat-card
        label="Dossiers indemnisés"
        [value]="indemnifiedCount()"
        icon="circle-check"
        tone="success"
      ></app-stat-card>
      <app-stat-card
        label="Véhicules couverts"
        [value]="vehicleCount()"
        icon="car"
        tone="blue"
      ></app-stat-card>
    </div>

    <div class="ac-grid ac-grid--sidebar-layout">
      <section class="ac-card">
        <div class="ac-card-header">
          <div>
            <h2 class="ac-card-title">Mes derniers sinistres & avancement</h2>
            <p class="ac-card-subtitle">Suivi en temps réel des étapes de traitement</p>
          </div>
          <a routerLink="/assure/sinistres" class="ac-btn ac-btn--ghost ac-btn--sm">
            Tout voir
            <lucide-icon name="arrow-right" [size]="14"></lucide-icon>
          </a>
        </div>

        @if (loading()) {
          <div class="loading-box">
            <span class="ac-spinner"></span>
            Chargement de vos sinistres...
          </div>
        } @else if (claims().length === 0) {
          <app-empty-state
            icon="shield-check"
            title="Aucun sinistre déclaré"
            description="Tout est en ordre sur vos contrats. En cas d'incident, vous pouvez ouvrir une déclaration en quelques minutes."
          ></app-empty-state>
        } @else {
          <div class="claims-stack">
            @for (claim of claims().slice(0, 4); track claim.id) {
              <article class="claim-progress-card">
                <div class="claim-progress-card__top">
                  <div>
                    <a [routerLink]="['/sinistres', claim.id]" class="claim-ref">{{ claim.reference }}</a>
                    <span class="claim-vehicle">{{ claim.vehicleLabel }} ({{ claim.registrationNumber }})</span>
                  </div>
                  <app-status-badge [status]="claim.status"></app-status-badge>
                </div>

                <p class="claim-progress-card__desc">{{ claim.accidentType }} — {{ claim.accidentLocation }}</p>

                <div class="progress-steps" aria-label="Avancement du dossier">
                  @for (step of progressSteps; track step.key; let idx = $index) {
                    <div
                      class="progress-step"
                      [class.is-done]="getStepIndex(claim.status) >= idx && claim.status !== 'REJECTED'"
                      [class.is-rejected]="claim.status === 'REJECTED' && idx === 0"
                    >
                      <span class="progress-step__bar"></span>
                      <span class="progress-step__label">{{ step.label }}</span>
                    </div>
                  }
                </div>

                <div class="claim-progress-card__foot">
                  <span>Sinistre du {{ claim.accidentDate | date: 'dd/MM/yyyy' }}</span>
                  <div class="claim-progress-card__right">
                    @if (claim.estimatedAmount > 0) {
                      <strong>{{ claim.estimatedAmount | currency: 'EUR' : 'symbol' : '1.0-0' }}</strong>
                    }
                    <a [routerLink]="['/sinistres', claim.id]" class="ac-btn ac-btn--secondary ac-btn--sm">
                      <lucide-icon name="eye" [size]="14"></lucide-icon>
                      Détails
                    </a>
                  </div>
                </div>
              </article>
            }
          </div>
        }
      </section>

      <aside class="side-panels">
        <div class="ac-card rag-promo">
          <div class="rag-promo__badge">
            <lucide-icon name="sparkles" [size]="16"></lucide-icon>
            Assistant Contrat RAG
          </div>
          <h3>Une question sur vos garanties ou votre franchise ?</h3>
          <p>
            Posez vos questions en langage naturel : l'assistant recherche dans les clauses
            exactes de votre contrat et cite les articles et pages sources.
          </p>
          <a routerLink="/assistant-rag" class="ac-btn ac-btn--navy">
            <lucide-icon name="bot" [size]="16"></lucide-icon>
            Ouvrir l'assistant RAG
          </a>
        </div>

        <div class="ac-card">
          <div class="ac-card-header">
            <h3 class="ac-card-title">Accès rapides</h3>
          </div>
          <div class="quick-links">
            <a routerLink="/assure/vehicules-contrats" class="quick-link">
              <lucide-icon name="car" [size]="18"></lucide-icon>
              <div>
                <strong>Consulter mes véhicules & garanties</strong>
                <span>Plafonds, franchises et validité</span>
              </div>
            </a>
            <a routerLink="/constat-amiable" class="quick-link">
              <lucide-icon name="qr-code" [size]="18"></lucide-icon>
              <div>
                <strong>Créer ou suivre un constat amiable</strong>
                <span>QR code et signature conducteur B</span>
              </div>
            </a>
          </div>
        </div>
      </aside>
    </div>
  `,
  styles: [`
    .stats-row {
      margin-bottom: 22px;
    }

    .loading-box {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 28px;
      color: var(--ac-text-secondary);
    }

    .claims-stack {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .claim-progress-card {
      border: 1px solid var(--ac-border);
      border-radius: var(--ac-radius-md);
      padding: 16px;
      background: var(--ac-bg);
      display: flex;
      flex-direction: column;
      gap: 10px;

      &__top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }

      &__desc {
        margin: 0;
        font-size: 13px;
        color: var(--ac-text-secondary);
      }

      &__foot {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        font-size: 12.5px;
        color: var(--ac-text-muted);
      }

      &__right {
        display: flex;
        align-items: center;
        gap: 12px;
        strong { color: var(--ac-navy-900); font-size: 14px; }
      }
    }

    .claim-ref {
      font-weight: 700;
      font-size: 14.5px;
      color: var(--ac-navy-900);
      margin-right: 10px;
    }

    .claim-vehicle {
      font-size: 12.5px;
      color: var(--ac-text-secondary);
    }

    .progress-steps {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 6px;
    }

    .progress-step {
      display: flex;
      flex-direction: column;
      gap: 4px;

      &__bar {
        height: 5px;
        border-radius: 99px;
        background: var(--ac-border-strong);
      }

      &__label {
        font-size: 11px;
        color: var(--ac-text-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      &.is-done {
        .progress-step__bar { background: var(--ac-blue-600); }
        .progress-step__label { color: var(--ac-navy-900); font-weight: 600; }
      }

      &.is-rejected {
        .progress-step__bar { background: var(--ac-danger); }
        .progress-step__label { color: var(--ac-danger); font-weight: 600; }
      }
    }

    .side-panels {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .rag-promo {
      background: linear-gradient(150deg, #ffffff 0%, #eff6ff 100%);
      border-color: var(--ac-blue-100);
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 10px;

      &__badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 999px;
        background: var(--ac-blue-100);
        color: var(--ac-blue-700);
        font-size: 12px;
        font-weight: 700;
      }

      h3 { font-size: 16px; color: var(--ac-navy-900); }
      p { margin: 0; font-size: 13px; color: var(--ac-text-secondary); }
    }

    .quick-links {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .quick-link {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 11px 12px;
      border-radius: var(--ac-radius-sm);
      border: 1px solid var(--ac-border);
      color: var(--ac-navy-900);
      transition: background-color 0.15s ease, border-color 0.15s ease;

      lucide-icon { color: var(--ac-blue-600); flex-shrink: 0; }

      strong { display: block; font-size: 13px; }
      span { font-size: 12px; color: var(--ac-text-muted); }

      &:hover {
        background: var(--ac-blue-50);
        border-color: var(--ac-blue-500);
      }
    }
  `],
})
export class InsuredDashboardComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly claimApi = inject(ClaimApiService);

  readonly loading = signal(true);
  readonly claims = signal<Claim[]>([]);
  readonly vehicleCount = signal(0);

  readonly progressSteps: { key: string; label: string }[] = [
    { key: 'DECLARED', label: 'Déclaré' },
    { key: 'IN_REVIEW', label: 'Instruction' },
    { key: 'EXPERT', label: 'Expertise' },
    { key: 'REPAIR', label: 'Réparation' },
    { key: 'INDEMNIFIED', label: 'Indemnisé' },
  ];

  readonly inProgressCount = computed(
    () =>
      this.claims().filter((c) => !['INDEMNIFIED', 'REJECTED'].includes(c.status)).length
  );

  readonly indemnifiedCount = computed(
    () => this.claims().filter((c) => c.status === 'INDEMNIFIED').length
  );

  ngOnInit(): void {
    this.claimApi.getMyClaims().subscribe({
      next: (data) => {
        this.claims.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });

    this.claimApi.getMyVehicles().subscribe({
      next: (vehicles) => this.vehicleCount.set(vehicles.length),
    });
  }

  getStepIndex(status: ClaimStatus): number {
    switch (status) {
      case 'DECLARED':
        return 0;
      case 'IN_REVIEW':
        return 1;
      case 'EXPERT_ASSIGNED':
      case 'EXPERTISE_COMPLETED':
        return 2;
      case 'REPAIR_IN_PROGRESS':
      case 'APPROVED':
        return 3;
      case 'INDEMNIFIED':
        return 4;
      default:
        return 0;
    }
  }
}
