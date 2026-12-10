import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { FraudAlert, FraudDecisionStatus } from '../../core/models/fraud.model';
import { FraudApiService } from '../../core/services/fraud-api.service';
import { NotificationService } from '../../core/services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-fraud-alerts',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    LucideAngularModule,
    StatCardComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Détection des risques de fraude</h1>
        <p>Analysez les signaux faibles et prenez une décision humaine motivée sur chaque alerte.</p>
      </div>
    </div>

    <div class="ac-banner ac-banner--info governance-banner">
      <lucide-icon name="scale" [size]="20"></lucide-icon>
      <span>
        <strong>Principe de gouvernance AutoClaim :</strong> le moteur attribue un score de risque de 0 à 100
        à titre d'aide à la décision, mais <strong>ne rejette jamais automatiquement un dossier pour fraude</strong>.
        La décision finale appartient exclusivement au gestionnaire.
      </span>
    </div>

    <div class="ac-grid ac-grid--4 kpi-row">
      <app-stat-card label="Total alertes" [value]="alerts().length" icon="shield-alert" tone="navy"></app-stat-card>
      <app-stat-card label="À examiner" [value]="pendingCount()" icon="clock" tone="warning"></app-stat-card>
      <app-stat-card label="Risque élevé (>= 70)" [value]="highCount()" icon="triangle-alert" tone="danger"></app-stat-card>
      <app-stat-card label="Risques écartés" [value]="clearedCount()" icon="circle-check" tone="success"></app-stat-card>
    </div>

    <div class="fraud-layout">
      <section class="ac-card">
        <div class="ac-card-header">
          <h2 class="ac-card-title">File des alertes</h2>
          <select [value]="riskFilter()" (change)="riskFilter.set($any($event.target).value)" class="mini-select">
            <option value="ALL">Tous niveaux</option>
            <option value="HIGH">Élevé</option>
            <option value="MEDIUM">Moyen</option>
            <option value="LOW">Faible</option>
          </select>
        </div>

        <div class="alert-list">
          @for (alert of filteredAlerts(); track alert.id) {
            <button
              type="button"
              class="alert-item"
              [class.is-selected]="selectedAlert()?.id === alert.id"
              (click)="selectAlert(alert)"
            >
              <div class="alert-item__top">
                <strong>{{ alert.claimReference }}</strong>
                <span class="score-pill" [class]="'score-pill--' + alert.riskLevel.toLowerCase()">
                  {{ alert.score }}/100
                </span>
              </div>
              <div class="alert-item__sub">{{ alert.insuredName }}</div>
              <div class="alert-item__foot">
                <app-status-badge [status]="alert.status"></app-status-badge>
                <span>{{ alert.createdAt | date: 'dd/MM/yyyy' }}</span>
              </div>
            </button>
          }
        </div>
      </section>

      @if (selectedAlert(); as alert) {
        <section class="ac-card alert-detail">
          <div class="ac-card-header">
            <div>
              <h2 class="ac-card-title">Analyse de l'alerte — {{ alert.claimReference }}</h2>
              <p class="ac-card-subtitle">Assuré : {{ alert.insuredName }} • Détectée le {{ alert.createdAt | date: 'dd/MM/yyyy HH:mm' }}</p>
            </div>
            <a [routerLink]="['/sinistres', alert.claimId]" class="ac-btn ac-btn--secondary ac-btn--sm">
              <lucide-icon name="eye" [size]="14"></lucide-icon>
              Ouvrir le sinistre
            </a>
          </div>

          <!-- Score gauge -->
          <div class="score-box">
            <div class="score-box__head">
              <div>
                <span>Score de risque calculé</span>
                <strong>{{ alert.score }} / 100</strong>
              </div>
              <app-status-badge [status]="alert.riskLevel"></app-status-badge>
            </div>
            <div class="score-bar">
              <div
                class="score-bar__fill"
                [class]="'score-bar__fill--' + alert.riskLevel.toLowerCase()"
                [style.width.%]="alert.score"
              ></div>
            </div>
          </div>

          <!-- Règles déclenchées -->
          <div>
            <h3>Règles ayant déclenché l'alerte</h3>
            <div class="rules-list">
              @for (rule of alert.triggeredRules; track rule.code) {
                <div class="rule-card">
                  <div class="rule-card__head">
                    <strong>{{ rule.label }}</strong>
                    <span class="weight-tag">+{{ rule.weight }} pts</span>
                  </div>
                  <code>{{ rule.code }}</code>
                  <p>{{ rule.description }}</p>
                </div>
              }
            </div>
          </div>

          <!-- Éléments suspects -->
          <div>
            <h3>Éléments suspects relevés dans le dossier</h3>
            <ul class="suspect-list">
              @for (item of alert.suspiciousElements; track item) {
                <li>{{ item }}</li>
              }
            </ul>
          </div>

          <!-- Décision motivée du gestionnaire -->
          <form [formGroup]="decisionForm" class="decision-box">
            <h3>Décision motivée du gestionnaire</h3>
            <div class="ac-field">
              <label for="fraudNote">Justification écrite (obligatoire) *</label>
              <textarea
                id="fraudNote"
                formControlName="note"
                placeholder="Expliquez les vérifications effectuées (pièces, rapport expert, entretien assuré)..."
              ></textarea>
              @if (decisionForm.controls.note.touched && decisionForm.controls.note.invalid) {
                <span class="ac-error">Veuillez saisir un motif détaillé (minimum 10 caractères).</span>
              }
            </div>
            <div class="decision-actions">
              <button
                type="button"
                class="ac-btn ac-btn--success ac-btn--sm"
                [disabled]="saving()"
                (click)="submitDecision('CLEARED')"
              >
                <lucide-icon name="circle-check" [size]="15"></lucide-icon>
                Écarter le risque
              </button>
              <button
                type="button"
                class="ac-btn ac-btn--secondary ac-btn--sm"
                [disabled]="saving()"
                (click)="submitDecision('ESCALATED')"
              >
                Escalader pour enquête
              </button>
              <button
                type="button"
                class="ac-btn ac-btn--danger ac-btn--sm"
                [disabled]="saving()"
                (click)="submitDecision('CONFIRMED_SUSPICION')"
              >
                <lucide-icon name="shield-alert" [size]="15"></lucide-icon>
                Confirmer la suspicion
              </button>
            </div>
          </form>

          <!-- Historique -->
          <div>
            <h3>Historique des actions sur l'alerte</h3>
            <div class="history-list">
              @for (h of alert.history; track h.timestamp + h.action) {
                <div class="history-item">
                  <div>
                    <strong>{{ h.action }}</strong>
                    @if (h.note) { <p>{{ h.note }}</p> }
                  </div>
                  <span>{{ h.actor }} • {{ h.timestamp | date: 'dd/MM/yyyy HH:mm' }}</span>
                </div>
              }
            </div>
          </div>
        </section>
      }
    </div>
  `,
  styles: [`
    .governance-banner { margin-bottom: 18px; }
    .kpi-row { margin-bottom: 20px; }

    .fraud-layout {
      display: grid;
      grid-template-columns: 330px 1fr;
      gap: 20px;
      align-items: start;

      @media (max-width: 1024px) { grid-template-columns: 1fr; }
    }

    .mini-select {
      padding: 5px 10px;
      border-radius: 6px;
      border: 1px solid var(--ac-border-strong);
      font-size: 12.5px;
    }

    .alert-list { display: flex; flex-direction: column; gap: 10px; }

    .alert-item {
      text-align: left;
      padding: 12px 14px;
      border-radius: var(--ac-radius-md);
      border: 1px solid var(--ac-border);
      background: var(--ac-bg);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 6px;

      &__top, &__foot {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }

      &__sub { font-size: 13px; color: var(--ac-text-secondary); }
      &__foot span { font-size: 11.5px; color: var(--ac-text-muted); }

      &.is-selected {
        border-color: var(--ac-blue-600);
        background: var(--ac-blue-50);
      }
    }

    .score-pill {
      padding: 3px 8px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;

      &--low { background: var(--ac-success-bg); color: #15803d; }
      &--medium { background: var(--ac-warning-bg); color: #b45309; }
      &--high { background: var(--ac-danger-bg); color: #b91c1c; }
    }

    .alert-detail {
      display: flex;
      flex-direction: column;
      gap: 20px;

      h3 { font-size: 15px; color: var(--ac-navy-900); margin: 0 0 10px; }
    }

    .score-box {
      padding: 16px;
      border-radius: var(--ac-radius-md);
      border: 1px solid var(--ac-border);
      background: var(--ac-bg);

      &__head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;

        span { display: block; font-size: 12px; color: var(--ac-text-muted); }
        strong { font-size: 24px; color: var(--ac-navy-900); }
      }
    }

    .score-bar {
      height: 10px;
      border-radius: 999px;
      background: var(--ac-border);
      overflow: hidden;

      &__fill {
        height: 100%;
        border-radius: 999px;

        &--low { background: var(--ac-success); }
        &--medium { background: var(--ac-warning); }
        &--high { background: var(--ac-danger); }
      }
    }

    .rules-list { display: flex; flex-direction: column; gap: 10px; }

    .rule-card {
      padding: 12px 14px;
      border: 1px solid var(--ac-border);
      border-radius: 9px;
      background: var(--ac-bg);

      &__head {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      code { font-size: 11.5px; color: var(--ac-text-muted); }
      p { margin: 4px 0 0; font-size: 13px; color: var(--ac-text-secondary); }
    }

    .weight-tag {
      font-size: 12px;
      font-weight: 700;
      color: var(--ac-danger);
    }

    .suspect-list {
      margin: 0;
      padding-left: 18px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 13.5px;
      color: var(--ac-text-primary);
    }

    .decision-box {
      padding: 16px;
      border: 1px solid var(--ac-border-strong);
      border-radius: var(--ac-radius-md);
      background: var(--ac-bg);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .decision-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .history-list { display: flex; flex-direction: column; gap: 8px; }

    .history-item {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 8px;
      border: 1px solid var(--ac-border);
      font-size: 13px;

      p { margin: 2px 0 0; color: var(--ac-text-secondary); }
      span { font-size: 11.5px; color: var(--ac-text-muted); white-space: nowrap; }
    }
  `],
})
export class FraudAlertsComponent implements OnInit {
  private readonly fraudApi = inject(FraudApiService);
  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);

  readonly alerts = signal<FraudAlert[]>([]);
  readonly selectedAlert = signal<FraudAlert | null>(null);
  readonly riskFilter = signal('ALL');
  readonly saving = signal(false);

  readonly decisionForm = this.fb.nonNullable.group({
    note: ['', [Validators.required, Validators.minLength(10)]],
  });

  readonly pendingCount = computed(() => this.alerts().filter((a) => a.status === 'PENDING').length);
  readonly highCount = computed(() => this.alerts().filter((a) => a.riskLevel === 'HIGH').length);
  readonly clearedCount = computed(() => this.alerts().filter((a) => a.status === 'CLEARED').length);

  readonly filteredAlerts = computed(() => {
    const rk = this.riskFilter();
    return rk === 'ALL' ? this.alerts() : this.alerts().filter((a) => a.riskLevel === rk);
  });

  ngOnInit(): void {
    this.fraudApi.getAlerts().subscribe({
      next: (list) => {
        this.alerts.set(list);
        if (list.length > 0) this.selectAlert(list[0]);
      },
    });
  }

  selectAlert(alert: FraudAlert): void {
    this.selectedAlert.set(alert);
    this.decisionForm.patchValue({ note: alert.managerDecisionNote ?? '' });
  }

  submitDecision(status: Exclude<FraudDecisionStatus, 'PENDING'>): void {
    const alert = this.selectedAlert();
    if (!alert) return;

    if (this.decisionForm.invalid) {
      this.decisionForm.markAllAsTouched();
      return;
    }

    const label =
      status === 'CLEARED'
        ? 'Écarter le risque de fraude'
        : status === 'CONFIRMED_SUSPICION'
        ? 'Confirmer la suspicion de fraude'
        : 'Escalader le dossier pour enquête';

    this.dialog
      .open(ConfirmDialogComponent, {
        data: {
          title: label,
          message: `Confirmez-vous cette décision motivée pour l'alerte ${alert.claimReference} ?`,
          confirmLabel: 'Enregistrer la décision',
          tone: status === 'CONFIRMED_SUSPICION' ? 'danger' : status === 'CLEARED' ? 'success' : 'primary',
        },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.saving.set(true);
        this.fraudApi.submitManagerDecision(alert.id, status, this.decisionForm.controls.note.value).subscribe({
          next: (updated) => {
            this.saving.set(false);
            this.alerts.update((list) => list.map((a) => (a.id === updated.id ? updated : a)));
            this.selectedAlert.set(updated);
            this.notifications.success('Décision enregistrée', `Statut mis à jour pour ${updated.claimReference}.`);
          },
          error: () => this.saving.set(false),
        });
      });
  }
}
