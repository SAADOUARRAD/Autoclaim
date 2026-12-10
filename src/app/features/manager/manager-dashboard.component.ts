import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { Claim } from '../../core/models/claim.model';
import { FraudAlert } from '../../core/models/fraud.model';
import { ClaimApiService } from '../../core/services/claim-api.service';
import { FraudApiService } from '../../core/services/fraud-api.service';
import { ChartCardComponent } from '../../shared/components/chart-card.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-manager-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    CurrencyPipe,
    LucideAngularModule,
    StatCardComponent,
    StatusBadgeComponent,
    ChartCardComponent,
  ],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Tableau de bord Gestionnaire</h1>
        <p>Pilotage opérationnel des sinistres, arbitrages de responsabilité et surveillance fraude.</p>
      </div>
      <div class="ac-page-actions">
        <a routerLink="/fraude" class="ac-btn ac-btn--secondary">
          <lucide-icon name="shield-alert" [size]="16"></lucide-icon>
          Alertes de fraude ({{ pendingFraudCount() }})
        </a>
        <a routerLink="/gestionnaire/sinistres" class="ac-btn ac-btn--primary">
          <lucide-icon name="file-text" [size]="16"></lucide-icon>
          Tous les dossiers
        </a>
      </div>
    </div>

    <div class="ac-grid ac-grid--4 kpi-grid">
      <app-stat-card label="Total des sinistres" [value]="claims().length" icon="clipboard-list" tone="navy"></app-stat-card>
      <app-stat-card label="Sinistres déclarés" [value]="declaredCount()" icon="file-text" tone="blue"></app-stat-card>
      <app-stat-card label="Dossiers en cours" [value]="inProgressCount()" icon="clock" tone="warning"></app-stat-card>
      <app-stat-card label="Dossiers indemnisés" [value]="indemnifiedCount()" icon="circle-check" tone="success"></app-stat-card>
    </div>

    <div class="ac-grid ac-grid--3 kpi-grid">
      <app-stat-card label="Sinistres rejetés" [value]="rejectedCount()" icon="circle-x" tone="danger"></app-stat-card>
      <app-stat-card label="Alertes de fraude" [value]="alerts().length" icon="shield-alert" tone="danger" [subtitle]="pendingFraudCount() + ' en attente d’examen'"></app-stat-card>
      <app-stat-card label="Délai moyen de traitement" value="4,8 jours" icon="activity" tone="blue" subtitle="-12 % ce mois-ci"></app-stat-card>
    </div>

    <div class="ac-grid ac-grid--2 charts-grid">
      <app-chart-card
        title="Répartition des sinistres par statut"
        subtitle="Portefeuille actif en cours d'instruction"
        type="doughnut"
        [labels]="['Déclarés', 'En instruction / Réparation', 'Expertise', 'Indemnisés', 'Rejetés']"
        [datasets]="statusChartData()"
      ></app-chart-card>

      <app-chart-card
        title="Évolution mensuelle des déclarations"
        subtitle="Volume de nouveaux dossiers sur 6 mois"
        type="line"
        [labels]="['Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov']"
        [datasets]="monthlyTrendData()"
      ></app-chart-card>

      <app-chart-card
        title="Répartition des alertes de fraude"
        subtitle="Distribution par niveau de risque détecté"
        type="bar"
        [labels]="['Faible', 'Moyen', 'Élevé']"
        [datasets]="fraudChartData()"
      ></app-chart-card>

      <app-chart-card
        title="Indemnisations mensuelles versées (€)"
        subtitle="Montants réglés aux assurés et garages"
        type="bar"
        [labels]="['Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov']"
        [datasets]="indemnityChartData()"
      ></app-chart-card>
    </div>

    <section class="ac-card">
      <div class="ac-card-header">
        <div>
          <h2 class="ac-card-title">Dossiers prioritaires à traiter</h2>
          <p class="ac-card-subtitle">Sinistres en attente d'expert, de validation ou présentant un risque élevé</p>
        </div>
        <a routerLink="/gestionnaire/sinistres" class="ac-btn ac-btn--ghost ac-btn--sm">Voir la file complète</a>
      </div>

      <div class="ac-table-wrapper">
        <table class="ac-table">
          <thead>
            <tr>
              <th>Référence</th>
              <th>Assuré</th>
              <th>Date</th>
              <th>Statut</th>
              <th>Risque</th>
              <th>Montant estimé</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (c of priorityClaims(); track c.id) {
              <tr>
                <td><strong>{{ c.reference }}</strong></td>
                <td>{{ c.insuredName }}</td>
                <td>{{ c.accidentDate | date: 'dd/MM/yyyy' }}</td>
                <td><app-status-badge [status]="c.status"></app-status-badge></td>
                <td><app-status-badge [status]="c.riskLevel" [customLabel]="c.riskScore + '/100'"></app-status-badge></td>
                <td>{{ c.estimatedAmount | currency: 'EUR' : 'symbol' : '1.0-0' }}</td>
                <td>
                  <a [routerLink]="['/sinistres', c.id]" class="ac-btn ac-btn--secondary ac-btn--sm">
                    <lucide-icon name="eye" [size]="14"></lucide-icon>
                    Instruire
                  </a>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: [`
    .kpi-grid { margin-bottom: 20px; }
    .charts-grid { margin-bottom: 22px; }
  `],
})
export class ManagerDashboardComponent implements OnInit {
  private readonly claimApi = inject(ClaimApiService);
  private readonly fraudApi = inject(FraudApiService);

  readonly claims = signal<Claim[]>([]);
  readonly alerts = signal<FraudAlert[]>([]);

  readonly declaredCount = computed(() => this.claims().filter((c) => c.status === 'DECLARED').length);
  readonly inProgressCount = computed(
    () => this.claims().filter((c) => !['DECLARED', 'INDEMNIFIED', 'REJECTED'].includes(c.status)).length
  );
  readonly indemnifiedCount = computed(() => this.claims().filter((c) => c.status === 'INDEMNIFIED').length);
  readonly rejectedCount = computed(() => this.claims().filter((c) => c.status === 'REJECTED').length);
  readonly pendingFraudCount = computed(() => this.alerts().filter((a) => a.status === 'PENDING').length);

  readonly priorityClaims = computed(() =>
    this.claims().filter((c) => !['INDEMNIFIED', 'REJECTED'].includes(c.status)).slice(0, 5)
  );

  readonly statusChartData = computed(() => {
    const list = this.claims();
    const declared = list.filter((c) => c.status === 'DECLARED').length;
    const active = list.filter((c) => ['IN_REVIEW', 'REPAIR_IN_PROGRESS', 'APPROVED'].includes(c.status)).length;
    const expert = list.filter((c) => ['EXPERT_ASSIGNED', 'EXPERTISE_COMPLETED'].includes(c.status)).length;
    const ind = list.filter((c) => c.status === 'INDEMNIFIED').length;
    const rej = list.filter((c) => c.status === 'REJECTED').length;
    return [
      {
        label: 'Dossiers',
        data: [declared, active, expert, ind, rej],
        backgroundColor: ['#3b82f6', '#d97706', '#0b1f3a', '#16a34a', '#dc2626'],
      },
    ];
  });

  readonly monthlyTrendData = () => [
    {
      label: 'Sinistres déclarés',
      data: [18, 22, 19, 25, 29, 34],
      borderColor: '#2563eb',
      backgroundColor: 'rgba(37, 99, 235, 0.14)',
      tension: 0.35,
      fill: true,
    },
  ];

  readonly fraudChartData = computed(() => {
    const low = this.claims().filter((c) => c.riskLevel === 'LOW').length;
    const med = this.claims().filter((c) => c.riskLevel === 'MEDIUM').length;
    const high = this.claims().filter((c) => c.riskLevel === 'HIGH').length;
    return [
      {
        label: 'Nombre de dossiers',
        data: [low, med, high],
        backgroundColor: ['#16a34a', '#d97706', '#dc2626'],
        borderRadius: 6,
      },
    ];
  });

  readonly indemnityChartData = () => [
    {
      label: 'Indemnisations (€)',
      data: [24500, 31200, 28900, 36400, 41800, 38950],
      backgroundColor: '#0b1f3a',
      borderRadius: 6,
    },
  ];

  ngOnInit(): void {
    this.claimApi.getAllClaims().subscribe({ next: (c) => this.claims.set(c) });
    this.fraudApi.getAlerts().subscribe({ next: (a) => this.alerts.set(a) });
  }
}
