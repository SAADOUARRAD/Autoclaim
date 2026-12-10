import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { UserProfile } from '../../core/models/auth.model';
import { Claim } from '../../core/models/claim.model';
import { FraudAlert } from '../../core/models/fraud.model';
import { ContractPdfDocument } from '../../core/models/rag.model';
import { AdminApiService } from '../../core/services/admin-api.service';
import { ClaimApiService } from '../../core/services/claim-api.service';
import { FraudApiService } from '../../core/services/fraud-api.service';
import { ChartCardComponent } from '../../shared/components/chart-card.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink, LucideAngularModule, StatCardComponent, ChartCardComponent],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Administration — Statistiques globales</h1>
        <p>Supervision globale de la plateforme AutoClaim, des utilisateurs et du corpus RAG.</p>
      </div>
      <div class="ac-page-actions">
        <a routerLink="/administration/utilisateurs" class="ac-btn ac-btn--secondary">
          <lucide-icon name="users" [size]="16"></lucide-icon>
          Utilisateurs & Rôles
        </a>
        <a routerLink="/administration/documents" class="ac-btn ac-btn--primary">
          <lucide-icon name="upload" [size]="16"></lucide-icon>
          Documents RAG
        </a>
      </div>
    </div>

    <div class="ac-grid ac-grid--4 kpi-row">
      <app-stat-card label="Total sinistres" [value]="claims().length" icon="clipboard-list" tone="navy"></app-stat-card>
      <app-stat-card label="Sinistres déclarés" [value]="declaredCount()" icon="file-text" tone="blue"></app-stat-card>
      <app-stat-card label="Sinistres en cours" [value]="inProgressCount()" icon="clock" tone="warning"></app-stat-card>
      <app-stat-card label="Sinistres indemnisés" [value]="indemnifiedCount()" icon="circle-check" tone="success"></app-stat-card>
    </div>

    <div class="ac-grid ac-grid--4 kpi-row">
      <app-stat-card label="Sinistres rejetés" [value]="rejectedCount()" icon="circle-x" tone="danger"></app-stat-card>
      <app-stat-card label="Alertes de fraude" [value]="alerts().length" icon="shield-alert" tone="danger"></app-stat-card>
      <app-stat-card label="Délai moyen traitement" value="4,8 jours" icon="activity" tone="blue"></app-stat-card>
      <app-stat-card label="Comptes actifs / PDF RAG" [value]="users().length + ' / ' + indexedDocs()" icon="bot" tone="navy"></app-stat-card>
    </div>

    <div class="ac-grid ac-grid--2">
      <app-chart-card
        title="Répartition des sinistres par statut"
        type="doughnut"
        [labels]="['Déclarés', 'En cours', 'Expertise', 'Indemnisés', 'Rejetés']"
        [datasets]="statusDataset()"
      ></app-chart-card>

      <app-chart-card
        title="Évolution mensuelle des déclarations"
        type="line"
        [labels]="['Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov']"
        [datasets]="monthlyDataset()"
      ></app-chart-card>

      <app-chart-card
        title="Alertes de fraude par niveau de risque"
        type="bar"
        [labels]="['Faible', 'Moyen', 'Élevé']"
        [datasets]="fraudDataset()"
      ></app-chart-card>

      <app-chart-card
        title="Volume d'indemnisations versées (€)"
        type="bar"
        [labels]="['Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov']"
        [datasets]="indemnityDataset()"
      ></app-chart-card>
    </div>
  `,
  styles: [`
    .kpi-row { margin-bottom: 20px; }
  `],
})
export class AdminDashboardComponent implements OnInit {
  private readonly claimApi = inject(ClaimApiService);
  private readonly fraudApi = inject(FraudApiService);
  private readonly adminApi = inject(AdminApiService);

  readonly claims = signal<Claim[]>([]);
  readonly alerts = signal<FraudAlert[]>([]);
  readonly users = signal<UserProfile[]>([]);
  readonly docs = signal<ContractPdfDocument[]>([]);

  readonly declaredCount = computed(() => this.claims().filter((c) => c.status === 'DECLARED').length);
  readonly inProgressCount = computed(
    () => this.claims().filter((c) => !['DECLARED', 'INDEMNIFIED', 'REJECTED'].includes(c.status)).length
  );
  readonly indemnifiedCount = computed(() => this.claims().filter((c) => c.status === 'INDEMNIFIED').length);
  readonly rejectedCount = computed(() => this.claims().filter((c) => c.status === 'REJECTED').length);
  readonly indexedDocs = computed(() => this.docs().filter((d) => d.indexingStatus === 'INDEXED').length);

  readonly statusDataset = computed(() => {
    const list = this.claims();
    return [
      {
        label: 'Dossiers',
        data: [
          list.filter((c) => c.status === 'DECLARED').length,
          list.filter((c) => ['IN_REVIEW', 'REPAIR_IN_PROGRESS', 'APPROVED'].includes(c.status)).length,
          list.filter((c) => ['EXPERT_ASSIGNED', 'EXPERTISE_COMPLETED'].includes(c.status)).length,
          list.filter((c) => c.status === 'INDEMNIFIED').length,
          list.filter((c) => c.status === 'REJECTED').length,
        ],
        backgroundColor: ['#3b82f6', '#d97706', '#0b1f3a', '#16a34a', '#dc2626'],
      },
    ];
  });

  readonly monthlyDataset = () => [
    {
      label: 'Déclarations',
      data: [18, 22, 19, 25, 29, 34],
      borderColor: '#2563eb',
      backgroundColor: 'rgba(37, 99, 235, 0.14)',
      fill: true,
      tension: 0.35,
    },
  ];

  readonly fraudDataset = computed(() => [
    {
      label: 'Alertes',
      data: [
        this.claims().filter((c) => c.riskLevel === 'LOW').length,
        this.claims().filter((c) => c.riskLevel === 'MEDIUM').length,
        this.claims().filter((c) => c.riskLevel === 'HIGH').length,
      ],
      backgroundColor: ['#16a34a', '#d97706', '#dc2626'],
      borderRadius: 6,
    },
  ]);

  readonly indemnityDataset = () => [
    {
      label: 'Montants (€)',
      data: [24500, 31200, 28900, 36400, 41800, 38950],
      backgroundColor: '#0b1f3a',
      borderRadius: 6,
    },
  ];

  ngOnInit(): void {
    this.claimApi.getAllClaims().subscribe({ next: (c) => this.claims.set(c) });
    this.fraudApi.getAlerts().subscribe({ next: (a) => this.alerts.set(a) });
    this.adminApi.getUsers().subscribe({ next: (u) => this.users.set(u) });
    this.adminApi.getContractDocuments().subscribe({ next: (d) => this.docs.set(d) });
  }
}
