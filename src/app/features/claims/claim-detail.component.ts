import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/auth/auth.service';
import { AccidentReport } from '../../core/models/accident-report.model';
import { Claim, InsuranceContract } from '../../core/models/claim.model';
import { ExpertiseReport } from '../../core/models/expertise.model';
import { FraudAlert } from '../../core/models/fraud.model';
import { AccidentReportApiService } from '../../core/services/accident-report-api.service';
import { ClaimApiService } from '../../core/services/claim-api.service';
import { ExpertiseApiService } from '../../core/services/expertise-api.service';
import { FraudApiService } from '../../core/services/fraud-api.service';
import { MockDatabaseService } from '../../core/services/mock-database.service';
import { NotificationService } from '../../core/services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { TimelineComponent } from '../../shared/components/timeline.component';

@Component({
  selector: 'app-claim-detail',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    CurrencyPipe,
    LucideAngularModule,
    StatusBadgeComponent,
    TimelineComponent,
  ],
  template: `
    @if (loading()) {
      <div class="ac-card"><span class="ac-spinner"></span> Chargement complet du sinistre...</div>
    } @else if (!claim()) {
      <div class="ac-card">Dossier sinistre introuvable.</div>
    } @else {
      @let c = claim()!;
      <div class="ac-page-header">
        <div>
          <div class="ref-row">
            <h1>{{ c.reference }}</h1>
            <app-status-badge [status]="c.status"></app-status-badge>
            <app-status-badge [status]="c.riskLevel" [customLabel]="'Risque ' + c.riskScore + '/100'"></app-status-badge>
          </div>
          <p>{{ c.accidentType }} • Déclaré le {{ c.createdAt | date: 'dd/MM/yyyy' }} • {{ c.vehicleLabel }} ({{ c.registrationNumber }})</p>
        </div>
        <div class="ac-page-actions">
          <a [routerLink]="isManager() ? '/gestionnaire/sinistres' : '/assure/sinistres'" class="ac-btn ac-btn--secondary">
            <lucide-icon name="arrow-left" [size]="15"></lucide-icon>
            Retour à la liste
          </a>
        </div>
      </div>

      <div class="detail-sections">
        <!-- 1. Informations générales -->
        <section class="ac-card">
          <h2 class="section-title">1. Informations générales</h2>
          <div class="info-grid">
            <div><span>Référence</span><strong>{{ c.reference }}</strong></div>
            <div><span>Date de l'accident</span><strong>{{ c.accidentDate | date: 'dd/MM/yyyy' }}</strong></div>
            <div><span>Lieu</span><strong>{{ c.accidentLocation }}</strong></div>
            <div><span>Gestionnaire assigné</span><strong>{{ c.assignedManagerName || 'Sophie Martin' }}</strong></div>
            <div class="info-grid__full"><span>Circonstances déclarées</span><p>{{ c.description }}</p></div>
          </div>
        </section>

        <!-- 2. Assuré et véhicule -->
        <section class="ac-card">
          <h2 class="section-title">2. Assuré et véhicule</h2>
          <div class="info-grid">
            <div><span>Assuré</span><strong>{{ c.insuredName }}</strong></div>
            <div><span>Téléphone / E-mail</span><strong>{{ c.insuredPhone }} • {{ c.insuredEmail }}</strong></div>
            <div><span>Véhicule</span><strong>{{ c.vehicleLabel }}</strong></div>
            <div><span>Immatriculation</span><strong>{{ c.registrationNumber }}</strong></div>
          </div>
        </section>

        <!-- 3. Constat amiable -->
        <section class="ac-card">
          <h2 class="section-title">3. Constat amiable</h2>
          @if (accidentReport(); as rep) {
            <div class="info-grid">
              <div><span>Référence constat</span><strong>{{ rep.reference }}</strong></div>
              <div><span>Statut signatures</span><app-status-badge [status]="rep.status"></app-status-badge></div>
              <div><span>Conducteur A</span><strong>{{ rep.partyA.driverFullName }} ({{ rep.partyA.signed ? 'Signé' : 'Non signé' }})</strong></div>
              <div><span>Conducteur B</span><strong>{{ rep.partyB.driverFullName || 'En attente' }} ({{ rep.partyB.signed ? 'Signé' : 'En attente' }})</strong></div>
            </div>
          } @else {
            <p class="muted">Aucun constat amiable numérique rattaché à ce dossier.</p>
          }
        </section>

        <!-- 4. Documents et photographies -->
        <section class="ac-card">
          <h2 class="section-title">4. Documents et photographies ({{ c.documents.length }})</h2>
          @if (c.documents.length === 0) {
            <p class="muted">Aucune pièce jointe transmise pour ce sinistre.</p>
          } @else {
            <div class="docs-grid">
              @for (doc of c.documents; track doc.id) {
                <div class="doc-item">
                  <lucide-icon [name]="doc.category === 'PHOTO' ? 'camera' : 'file-text'" [size]="18"></lucide-icon>
                  <div>
                    <strong>{{ doc.name }}</strong>
                    <span>{{ doc.category }} • {{ doc.sizeLabel }} • {{ doc.uploadedAt | date: 'dd/MM/yyyy' }}</span>
                  </div>
                </div>
              }
            </div>
          }
        </section>

        <!-- 5. Contrat et garanties -->
        <section class="ac-card">
          <h2 class="section-title">5. Contrat et garanties ({{ c.policyNumber }})</h2>
          @if (contract(); as ctr) {
            <p class="contract-line">
              Formule <strong>{{ ctr.formula }}</strong> • Franchise dommages : <strong>{{ ctr.deductibleAmount }} €</strong> • Plafond : <strong>{{ ctr.maxCoverageAmount | currency: 'EUR' : 'symbol' : '1.0-0' }}</strong>
            </p>
            <div class="ac-table-wrapper">
              <table class="ac-table">
                <thead>
                  <tr><th>Garantie</th><th>Statut</th><th>Plafond</th><th>Franchise</th></tr>
                </thead>
                <tbody>
                  @for (g of ctr.guarantees; track g.code) {
                    <tr>
                      <td>{{ g.label }}</td>
                      <td>
                        <app-status-badge
                          [status]="g.covered ? 'ACTIVE' : 'EXPIRED'"
                          [customLabel]="g.covered ? 'Couvert' : 'Exclu'"
                          [customTone]="g.covered ? 'success' : 'neutral'"
                        ></app-status-badge>
                      </td>
                      <td>{{ g.ceilingLabel }}</td>
                      <td>{{ g.deductibleLabel }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <p class="muted">Police n° {{ c.policyNumber }} active et vérifiée.</p>
          }
        </section>

        <!-- 6. Expertise et estimation -->
        <section class="ac-card">
          <div class="section-head-row">
            <h2 class="section-title">6. Expertise et estimation</h2>
            @if (isManager() && !c.assignedExpertId) {
              <button type="button" class="ac-btn ac-btn--primary ac-btn--sm" (click)="assignDefaultExpert()">
                <lucide-icon name="scale" [size]="14"></lucide-icon>
                Affecter Marc Lefèvre (Expert)
              </button>
            }
          </div>

          <div class="info-grid">
            <div><span>Expert affecté</span><strong>{{ c.assignedExpertName || 'Non encore affecté' }}</strong></div>
            <div><span>Montant estimé</span><strong>{{ c.estimatedAmount | currency: 'EUR' : 'symbol' : '1.0-0' }}</strong></div>
          </div>

          @if (expertise(); as exp) {
            <div class="expertise-summary">
              <p><strong>Conclusion technique :</strong> {{ exp.technicalConclusion || 'En cours de rédaction' }}</p>
              <p><strong>Pièces :</strong> {{ exp.totalParts | currency: 'EUR' : 'symbol' : '1.0-0' }} • <strong>Main-d'œuvre & peinture :</strong> {{ exp.totalLabor | currency: 'EUR' : 'symbol' : '1.0-0' }}</p>
            </div>
          }
        </section>

        <!-- 7. Responsabilité et indemnisation -->
        <section class="ac-card">
          <h2 class="section-title">7. Responsabilité et indemnisation</h2>
          <div class="info-grid">
            <div><span>Part assuré</span><strong>{{ c.proposedLiabilityInsured }} %</strong></div>
            <div><span>Part tiers</span><strong>{{ c.proposedLiabilityThirdParty }} %</strong></div>
            <div><span>Indemnité versée</span><strong>{{ (c.approvedIndemnityAmount ?? 0) | currency: 'EUR' : 'symbol' : '1.0-0' }}</strong></div>
            <div class="info-grid__full"><span>Motivation actuelle</span><p>{{ c.liabilityJustification }}</p></div>
          </div>

          @if (isManager()) {
            <div class="manager-controls">
              <form [formGroup]="liabilityForm" (ngSubmit)="saveLiability()" class="sub-box">
                <h3>Modifier la responsabilité (justification obligatoire)</h3>
                <div class="ac-form-grid">
                  <div class="ac-field">
                    <label for="liabInsured">Part assuré (%)</label>
                    <input id="liabInsured" type="number" min="0" max="100" formControlName="insuredShare" />
                  </div>
                  <div class="ac-field">
                    <label for="liabNote">Motif de modification *</label>
                    <input id="liabNote" type="text" formControlName="justification" placeholder="Ex : Témoignage confirmant priorité..." />
                  </div>
                </div>
                <button type="submit" class="ac-btn ac-btn--secondary ac-btn--sm" [disabled]="actionLoading()">
                  Enregistrer la responsabilité
                </button>
              </form>

              <div class="sub-box">
                <h3>Décision & Indemnisation</h3>
                <div class="ac-field">
                  <label for="decisionNote">Observation / Motif de décision *</label>
                  <input id="decisionNote" type="text" [formControlName]="'note'" [formControl]="decisionControl" placeholder="Motif obligatoire avant validation ou rejet..." />
                </div>
                <div class="decision-buttons">
                  <button type="button" class="ac-btn ac-btn--success ac-btn--sm" (click)="decide('APPROVE')" [disabled]="actionLoading()">
                    <lucide-icon name="circle-check" [size]="15"></lucide-icon>
                    Valider le dossier
                  </button>
                  <button type="button" class="ac-btn ac-btn--danger ac-btn--sm" (click)="decide('REJECT')" [disabled]="actionLoading()">
                    <lucide-icon name="circle-x" [size]="15"></lucide-icon>
                    Rejeter le dossier
                  </button>
                  <button
                    type="button"
                    class="ac-btn ac-btn--primary ac-btn--sm"
                    [disabled]="actionLoading() || !canIndemnify()"
                    (click)="triggerIndemnity()"
                  >
                    <lucide-icon name="banknote" [size]="15"></lucide-icon>
                    Déclencher l'indemnisation
                  </button>
                </div>
              </div>
            </div>
          }
        </section>

        <!-- 8. Historique du dossier (Timeline) -->
        <section class="ac-card">
          <h2 class="section-title">8. Historique et timeline du dossier</h2>
          <app-timeline [events]="c.timeline"></app-timeline>
        </section>

        <!-- 9. Alertes de fraude -->
        <section class="ac-card">
          <div class="section-head-row">
            <h2 class="section-title">9. Alertes de fraude</h2>
            @if (isManager() && fraudAlerts().length > 0) {
              <a routerLink="/fraude" class="ac-btn ac-btn--secondary ac-btn--sm">Examiner dans le module Fraude</a>
            }
          </div>

          @if (fraudAlerts().length === 0) {
            <div class="ac-banner ac-banner--success">
              <lucide-icon name="shield-check" [size]="18"></lucide-icon>
              <span>Aucune alerte de fraude détectée. Score de risque faible ({{ c.riskScore }}/100).</span>
            </div>
          } @else {
            @for (alert of fraudAlerts(); track alert.id) {
              <div class="fraud-mini">
                <div class="fraud-mini__head">
                  <strong>Score de risque : {{ alert.score }}/100</strong>
                  <app-status-badge [status]="alert.status"></app-status-badge>
                </div>
                <ul>
                  @for (rule of alert.triggeredRules; track rule.code) {
                    <li><strong>{{ rule.label }} (+{{ rule.weight }} pts)</strong> — {{ rule.description }}</li>
                  }
                </ul>
              </div>
            }
          }
        </section>
      </div>
    }
  `,
  styles: [`
    .ref-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .detail-sections {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .section-title {
      font-size: 16px;
      color: var(--ac-navy-900);
      margin-bottom: 14px;
    }

    .section-head-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
      .section-title { margin-bottom: 0; }
    }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 14px;

      @media (max-width: 900px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      @media (max-width: 540px) { grid-template-columns: 1fr; }

      span { display: block; font-size: 12px; color: var(--ac-text-muted); margin-bottom: 2px; }
      strong { font-size: 13.5px; color: var(--ac-navy-900); }
      p { margin: 2px 0 0; font-size: 13.5px; color: var(--ac-text-primary); }

      &__full { grid-column: 1 / -1; }
    }

    .docs-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 10px;
    }

    .doc-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border: 1px solid var(--ac-border);
      border-radius: 8px;
      background: var(--ac-bg);

      lucide-icon { color: var(--ac-blue-600); flex-shrink: 0; }
      strong { display: block; font-size: 13px; color: var(--ac-navy-900); }
      span { font-size: 11.5px; color: var(--ac-text-muted); }
    }

    .contract-line { margin: 0 0 12px; font-size: 13.5px; }

    .expertise-summary {
      margin-top: 12px;
      padding: 12px 14px;
      background: var(--ac-bg);
      border-radius: 8px;
      border: 1px solid var(--ac-border);
      p { margin: 4px 0; font-size: 13px; }
    }

    .manager-controls {
      margin-top: 18px;
      padding-top: 18px;
      border-top: 1px solid var(--ac-border);
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;

      @media (max-width: 900px) { grid-template-columns: 1fr; }
    }

    .sub-box {
      padding: 14px;
      border: 1px solid var(--ac-border);
      border-radius: 10px;
      background: var(--ac-bg);
      display: flex;
      flex-direction: column;
      gap: 12px;

      h3 { font-size: 14px; color: var(--ac-navy-900); }
    }

    .decision-buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .fraud-mini {
      padding: 12px 14px;
      border: 1px solid var(--ac-danger-border);
      background: var(--ac-danger-bg);
      border-radius: 8px;

      &__head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
      }

      ul {
        margin: 0;
        padding-left: 18px;
        font-size: 13px;
      }
    }

    .muted { color: var(--ac-text-muted); font-size: 13px; margin: 0; }
  `],
})
export class ClaimDetailComponent implements OnInit {
  private readonly claimApi = inject(ClaimApiService);
  private readonly reportApi = inject(AccidentReportApiService);
  private readonly expertiseApi = inject(ExpertiseApiService);
  private readonly fraudApi = inject(FraudApiService);
  private readonly mockDb = inject(MockDatabaseService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);
  private readonly fb = inject(FormBuilder);

  readonly id = input.required<string>();
  readonly loading = signal(true);
  readonly actionLoading = signal(false);

  readonly claim = signal<Claim | null>(null);
  readonly accidentReport = signal<AccidentReport | null>(null);
  readonly expertise = signal<ExpertiseReport | null>(null);
  readonly fraudAlerts = signal<FraudAlert[]>([]);
  readonly contract = signal<InsuranceContract | null>(null);

  readonly isManager = computed(() => this.auth.currentRole() === 'MANAGER');
  readonly canIndemnify = computed(() => {
    const c = this.claim();
    return Boolean(c && (c.status === 'APPROVED' || c.status === 'EXPERTISE_COMPLETED') && c.estimatedAmount > 0);
  });

  readonly liabilityForm = this.fb.nonNullable.group({
    insuredShare: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
    justification: ['', [Validators.required, Validators.minLength(5)]],
  });

  readonly decisionControl = this.fb.nonNullable.control('', [Validators.required, Validators.minLength(5)]);

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    const claimId = this.id();
    this.claimApi.getClaimById(claimId).subscribe({
      next: (c) => {
        this.claim.set(c);
        this.loading.set(false);
        this.liabilityForm.patchValue({
          insuredShare: c.proposedLiabilityInsured,
          justification: c.liabilityJustification,
        });

        const ctr = this.mockDb.contracts().find((item) => item.id === c.contractId) ?? null;
        this.contract.set(ctr);

        if (c.accidentReportId) {
          this.reportApi.getReportById(c.accidentReportId).subscribe({
            next: (r) => this.accidentReport.set(r),
            error: () => void 0,
          });
        }
        this.expertiseApi.getExpertiseByClaimId(c.id).subscribe({
          next: (e) => this.expertise.set(e),
        });
        this.fraudApi.getAlertsByClaimId(c.id).subscribe({
          next: (a) => this.fraudAlerts.set(a),
        });
      },
      error: () => this.loading.set(false),
    });
  }

  assignDefaultExpert(): void {
    const c = this.claim();
    if (!c) return;
    this.dialog
      .open(ConfirmDialogComponent, {
        data: {
          title: 'Affecter un expert automobile',
          message: `Confirmez-vous l'affectation de Marc Lefèvre (Cabinet BCA) au sinistre ${c.reference} ?`,
          confirmLabel: 'Affecter l\'expert',
          tone: 'primary',
        },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.actionLoading.set(true);
        this.claimApi.assignExpert(c.id, 'usr-expert-1', 'Marc Lefèvre').subscribe({
          next: (updated) => {
            this.claim.set(updated);
            this.actionLoading.set(false);
            this.notifications.success('Expert affecté', 'Marc Lefèvre a été mandaté.');
          },
        });
      });
  }

  saveLiability(): void {
    const c = this.claim();
    if (!c || this.liabilityForm.invalid) {
      this.liabilityForm.markAllAsTouched();
      this.notifications.warning('Motif requis', 'Saisissez un pourcentage valide et une justification.');
      return;
    }

    const { insuredShare, justification } = this.liabilityForm.getRawValue();
    this.actionLoading.set(true);
    this.claimApi.updateLiability(c.id, insuredShare, 100 - insuredShare, justification).subscribe({
      next: (updated) => {
        this.claim.set(updated);
        this.actionLoading.set(false);
        this.notifications.success('Responsabilité mise à jour');
      },
    });
  }

  decide(decision: 'APPROVE' | 'REJECT'): void {
    const c = this.claim();
    if (!c) return;
    if (this.decisionControl.invalid) {
      this.decisionControl.markAsTouched();
      this.notifications.warning('Motif obligatoire', 'Veuillez saisir une observation pour motiver la décision.');
      return;
    }

    const isReject = decision === 'REJECT';
    this.dialog
      .open(ConfirmDialogComponent, {
        data: {
          title: isReject ? 'Rejeter le dossier sinistre' : 'Valider le dossier sinistre',
          message: isReject
            ? `Confirmez-vous le rejet motivé du dossier ${c.reference} ?`
            : `Confirmez-vous la validation du dossier ${c.reference} ?`,
          confirmLabel: isReject ? 'Confirmer le rejet' : 'Confirmer la validation',
          tone: isReject ? 'danger' : 'success',
        },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.actionLoading.set(true);
        this.claimApi.decideClaim(c.id, decision, this.decisionControl.value).subscribe({
          next: (updated) => {
            this.claim.set(updated);
            this.actionLoading.set(false);
            this.notifications.success(
              isReject ? 'Dossier rejeté' : 'Dossier validé',
              'La timeline du dossier a été mise à jour.'
            );
          },
        });
      });
  }

  triggerIndemnity(): void {
    const c = this.claim();
    if (!c) return;
    const netAmount = Math.max(0, c.estimatedAmount - (this.contract()?.deductibleAmount ?? 0));

    this.dialog
      .open(ConfirmDialogComponent, {
        data: {
          title: 'Déclencher l\'indemnisation',
          message: `Confirmez-vous le versement de ${netAmount.toLocaleString('fr-FR')} € pour le sinistre ${c.reference} ?`,
          confirmLabel: 'Émettre le règlement',
          tone: 'success',
        },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.actionLoading.set(true);
        this.claimApi.triggerIndemnification(c.id, netAmount).subscribe({
          next: (updated) => {
            this.claim.set(updated);
            this.actionLoading.set(false);
            this.notifications.success('Indemnisation déclenchée', `Règlement de ${netAmount} € enregistré.`);
          },
        });
      });
  }
}
