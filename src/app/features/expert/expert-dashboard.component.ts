import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { LucideAngularModule } from 'lucide-angular';
import { Claim } from '../../core/models/claim.model';
import {
  EXPERTISE_LINE_LABELS,
  ExpertiseLineItem,
  ExpertiseLineType,
  ExpertiseReport,
} from '../../core/models/expertise.model';
import { ClaimApiService } from '../../core/services/claim-api.service';
import { ExpertiseApiService } from '../../core/services/expertise-api.service';
import { NotificationService } from '../../core/services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-expert-dashboard',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    DatePipe,
    LucideAngularModule,
    StatCardComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Espace Expert automobile</h1>
        <p>Inspectez les dossiers qui vous sont affectés, consultez les photos et établissez le chiffrage détaillé.</p>
      </div>
    </div>

    <div class="ac-grid ac-grid--4 kpi-row">
      <app-stat-card label="Dossiers affectés" [value]="reports().length" icon="clipboard-list" tone="navy"></app-stat-card>
      <app-stat-card label="À chiffrer" [value]="pendingCount()" icon="clock" tone="warning"></app-stat-card>
      <app-stat-card label="Rapports validés" [value]="validatedCount()" icon="circle-check" tone="success"></app-stat-card>
      <app-stat-card label="Total expertisé" [value]="(totalAmountSum() | currency: 'EUR' : 'symbol' : '1.0-0') || '0 €'" icon="banknote" tone="blue"></app-stat-card>
    </div>

    <div class="expert-layout">
      <section class="ac-card">
        <div class="ac-card-header">
          <h2 class="ac-card-title">Dossiers affectés</h2>
        </div>

        <div class="assigned-list">
          @for (rep of reports(); track rep.id) {
            <button
              type="button"
              class="assigned-item"
              [class.is-selected]="selectedReport()?.id === rep.id"
              (click)="selectReport(rep)"
            >
              <div class="assigned-item__top">
                <strong>{{ rep.claimReference }}</strong>
                <app-status-badge [status]="rep.status"></app-status-badge>
              </div>
              <span>Mise à jour : {{ rep.updatedAt | date: 'dd/MM/yyyy' }}</span>
              <div class="assigned-item__amount">{{ rep.totalAmount | currency: 'EUR' : 'symbol' : '1.0-0' }}</div>
            </button>
          }
        </div>
      </section>

      @if (selectedReport(); as rep) {
        <section class="ac-card expertise-editor">
          <div class="ac-card-header">
            <div>
              <h2 class="ac-card-title">Évaluation & Chiffrage — {{ rep.claimReference }}</h2>
              @if (linkedClaim(); as clm) {
                <p class="ac-card-subtitle">{{ clm.vehicleLabel }} ({{ clm.registrationNumber }}) • Assuré : {{ clm.insuredName }}</p>
              }
            </div>
            <app-status-badge [status]="rep.status"></app-status-badge>
          </div>

          @if (linkedClaim(); as clm) {
            <div class="claim-context">
              <p><strong>Circonstances :</strong> {{ clm.description }}</p>
              <div class="photo-strip">
                <img src="assets/mock-damage-front.svg" alt="Dommages avant" />
                <img src="assets/mock-damage-side.svg" alt="Vue latérale" />
              </div>
            </div>
          }

          <form [formGroup]="expertiseForm" class="expertise-form">
            <div class="ac-form-grid">
              <div class="ac-field ac-field--full">
                <label for="condNote">Observation sur l'état général du véhicule *</label>
                <textarea id="condNote" formControlName="vehicleConditionNote"></textarea>
              </div>
              <div class="ac-field ac-field--full">
                <label for="techConc">Conclusion technique de l'expert *</label>
                <textarea id="techConc" formControlName="technicalConclusion" placeholder="Synthèse des réparations préconisées..."></textarea>
              </div>
            </div>

            <div class="lines-header">
              <h3>Lignes d'expertise (Pièces & Main-d'œuvre)</h3>
              <button type="button" class="ac-btn ac-btn--secondary ac-btn--sm" (click)="addLine()">
                <lucide-icon name="plus" [size]="15"></lucide-icon>
                Ajouter une ligne
              </button>
            </div>

            <div formArrayName="lines" class="lines-list">
              @for (group of lineControls; track $index; let i = $index) {
                <div [formGroupName]="i" class="line-row">
                  <div class="ac-field">
                    <label>Type</label>
                    <select formControlName="type">
                      <option value="PART">Pièce détachée</option>
                      <option value="LABOR">Main-d'œuvre</option>
                      <option value="PAINT">Peinture / Carrosserie</option>
                      <option value="OTHER">Frais annexes</option>
                    </select>
                  </div>
                  <div class="ac-field">
                    <label>Désignation *</label>
                    <input type="text" formControlName="designation" placeholder="Ex : Pare-chocs avant" />
                  </div>
                  <div class="ac-field">
                    <label>Réf. pièce</label>
                    <input type="text" formControlName="partReference" placeholder="Optionnel" />
                  </div>
                  <div class="ac-field">
                    <label>Qté / H</label>
                    <input type="number" min="1" formControlName="quantity" />
                  </div>
                  <div class="ac-field">
                    <label>PU (€)</label>
                    <input type="number" min="0" formControlName="unitPrice" />
                  </div>
                  <div class="line-row__total">
                    <span>Sous-total</span>
                    <strong>{{ computeLineTotal(group) | currency: 'EUR' : 'symbol' : '1.0-0' }}</strong>
                  </div>
                  <button
                    type="button"
                    class="line-row__del"
                    [disabled]="lineControls.length <= 1"
                    (click)="removeLine(i)"
                    aria-label="Supprimer la ligne"
                  >
                    <lucide-icon name="trash-2" [size]="16"></lucide-icon>
                  </button>
                </div>
              }
            </div>

            <div class="totals-bar">
              <div><span>Total Pièces</span><strong>{{ totals().parts | currency: 'EUR' : 'symbol' : '1.2-2' }}</strong></div>
              <div><span>Main-d'œuvre & Peinture</span><strong>{{ totals().labor | currency: 'EUR' : 'symbol' : '1.2-2' }}</strong></div>
              <div class="totals-bar__grand"><span>Montant Total Estimé</span><strong>{{ totals().grand | currency: 'EUR' : 'symbol' : '1.2-2' }}</strong></div>
            </div>

            <div class="editor-actions">
              <button type="button" class="ac-btn ac-btn--secondary" [disabled]="saving()" (click)="saveReport(false)">
                Enregistrer le brouillon
              </button>
              <button type="button" class="ac-btn ac-btn--success" [disabled]="saving()" (click)="saveReport(true)">
                <lucide-icon name="circle-check" [size]="16"></lucide-icon>
                Valider le rapport d'expertise
              </button>
            </div>
          </form>
        </section>
      }
    </div>
  `,
  styles: [`
    .kpi-row { margin-bottom: 20px; }

    .expert-layout {
      display: grid;
      grid-template-columns: 300px 1fr;
      gap: 20px;
      align-items: start;

      @media (max-width: 1024px) { grid-template-columns: 1fr; }
    }

    .assigned-list { display: flex; flex-direction: column; gap: 10px; }

    .assigned-item {
      text-align: left;
      padding: 12px 14px;
      border-radius: var(--ac-radius-md);
      border: 1px solid var(--ac-border);
      background: var(--ac-bg);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 4px;

      &__top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      span { font-size: 12px; color: var(--ac-text-muted); }
      &__amount { font-weight: 700; color: var(--ac-navy-900); font-size: 14px; }

      &.is-selected {
        border-color: var(--ac-blue-600);
        background: var(--ac-blue-50);
      }
    }

    .claim-context {
      padding: 14px;
      border: 1px solid var(--ac-border);
      border-radius: 10px;
      background: var(--ac-bg);
      margin-bottom: 18px;
      p { margin: 0 0 10px; font-size: 13.5px; }
    }

    .photo-strip {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      img { width: 140px; height: 86px; object-fit: cover; border-radius: 8px; border: 1px solid var(--ac-border); }
    }

    .expertise-form { display: flex; flex-direction: column; gap: 16px; }

    .lines-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 6px;
      h3 { font-size: 15px; color: var(--ac-navy-900); }
    }

    .lines-list { display: flex; flex-direction: column; gap: 10px; }

    .line-row {
      display: grid;
      grid-template-columns: 150px 1.6fr 110px 75px 95px 100px 36px;
      gap: 10px;
      align-items: end;
      padding: 12px;
      border: 1px solid var(--ac-border);
      border-radius: 9px;
      background: var(--ac-bg);

      @media (max-width: 1100px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }

      &__total {
        span { display: block; font-size: 11px; color: var(--ac-text-muted); }
        strong { font-size: 14px; color: var(--ac-navy-900); }
      }

      &__del {
        height: 36px;
        border: 1px solid var(--ac-border);
        border-radius: 7px;
        background: #fff;
        color: var(--ac-danger);
        cursor: pointer;

        &:disabled { opacity: 0.4; cursor: not-allowed; }
      }
    }

    .totals-bar {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      padding: 14px 18px;
      border-radius: 10px;
      background: var(--ac-navy-900);
      color: #e2e8f0;

      @media (max-width: 720px) { grid-template-columns: 1fr; }

      span { display: block; font-size: 12px; color: #94a3b8; }
      strong { font-size: 17px; color: #fff; }
      &__grand strong { color: #60a5fa; font-size: 20px; }
    }

    .editor-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      flex-wrap: wrap;
    }
  `],
})
export class ExpertDashboardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly expertiseApi = inject(ExpertiseApiService);
  private readonly claimApi = inject(ClaimApiService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);

  readonly lineLabels = EXPERTISE_LINE_LABELS;
  readonly reports = signal<ExpertiseReport[]>([]);
  readonly claims = signal<Claim[]>([]);
  readonly selectedReport = signal<ExpertiseReport | null>(null);
  readonly saving = signal(false);

  readonly pendingCount = computed(() => this.reports().filter((r) => r.status !== 'VALIDATED').length);
  readonly validatedCount = computed(() => this.reports().filter((r) => r.status === 'VALIDATED').length);
  readonly totalAmountSum = computed(() => this.reports().reduce((s, r) => s + r.totalAmount, 0));

  readonly linkedClaim = computed(() => {
    const rep = this.selectedReport();
    return rep ? this.claims().find((c) => c.id === rep.claimId) ?? null : null;
  });

  readonly expertiseForm = this.fb.nonNullable.group({
    vehicleConditionNote: ['', Validators.required],
    technicalConclusion: [''],
    lines: this.fb.array<FormGroup>([]),
  });

  get lineControls(): FormGroup[] {
    return (this.expertiseForm.controls.lines as FormArray<FormGroup>).controls;
  }

  ngOnInit(): void {
    this.claimApi.getAllClaims().subscribe({ next: (c) => this.claims.set(c) });
    this.expertiseApi.getAssignedExpertises().subscribe({
      next: (list) => {
        this.reports.set(list);
        if (list.length > 0) this.selectReport(list[0]);
      },
    });
  }

  selectReport(rep: ExpertiseReport): void {
    this.selectedReport.set(rep);
    this.expertiseForm.patchValue({
      vehicleConditionNote: rep.vehicleConditionNote,
      technicalConclusion: rep.technicalConclusion,
    });

    const arr = this.expertiseForm.controls.lines as FormArray<FormGroup>;
    arr.clear();
    rep.lines.forEach((line) => arr.push(this.createLineGroup(line)));
    if (rep.lines.length === 0) this.addLine();
  }

  addLine(): void {
    (this.expertiseForm.controls.lines as FormArray<FormGroup>).push(this.createLineGroup());
  }

  removeLine(index: number): void {
    const arr = this.expertiseForm.controls.lines as FormArray<FormGroup>;
    if (arr.length > 1) arr.removeAt(index);
  }

  computeLineTotal(group: FormGroup): number {
    const qty = Number(group.get('quantity')?.value || 0);
    const pu = Number(group.get('unitPrice')?.value || 0);
    return Math.max(0, qty * pu);
  }

  totals(): { parts: number; labor: number; grand: number } {
    let parts = 0;
    let labor = 0;
    for (const grp of this.lineControls) {
      const sub = this.computeLineTotal(grp);
      if (grp.get('type')?.value === 'PART') parts += sub;
      else labor += sub;
    }
    return { parts, labor, grand: parts + labor };
  }

  saveReport(validate: boolean): void {
    const rep = this.selectedReport();
    if (!rep) return;

    if (this.expertiseForm.invalid || (validate && !this.expertiseForm.controls.technicalConclusion.value.trim())) {
      this.expertiseForm.markAllAsTouched();
      this.notifications.warning('Rapport incomplet', 'Renseignez l\'état du véhicule, la conclusion et toutes les lignes.');
      return;
    }

    const execute = () => {
      this.saving.set(true);
      const lines: ExpertiseLineItem[] = this.lineControls.map((grp, idx) => {
        const qty = Number(grp.get('quantity')?.value || 1);
        const unitPrice = Number(grp.get('unitPrice')?.value || 0);
        return {
          id: `line-${Date.now()}-${idx}`,
          type: grp.get('type')?.value as ExpertiseLineType,
          designation: String(grp.get('designation')?.value || ''),
          partReference: String(grp.get('partReference')?.value || '') || undefined,
          quantity: qty,
          unitPrice,
          total: qty * unitPrice,
        };
      });

      this.expertiseApi
        .saveAndValidateExpertise(rep.id, {
          vehicleConditionNote: this.expertiseForm.controls.vehicleConditionNote.value,
          technicalConclusion: this.expertiseForm.controls.technicalConclusion.value,
          lines,
          validate,
        })
        .subscribe({
          next: (updated) => {
            this.saving.set(false);
            this.reports.update((list) => list.map((r) => (r.id === updated.id ? updated : r)));
            this.selectedReport.set(updated);
            this.notifications.success(
              validate ? 'Rapport d\'expertise validé' : 'Brouillon enregistré',
              `Montant total : ${updated.totalAmount.toLocaleString('fr-FR')} €`
            );
          },
          error: () => this.saving.set(false),
        });
    };

    if (validate) {
      this.dialog
        .open(ConfirmDialogComponent, {
          data: {
            title: 'Valider le rapport d\'expertise',
            message: `Confirmez-vous la validation définitive du chiffrage (${this.totals().grand.toLocaleString('fr-FR')} €) pour ${rep.claimReference} ?`,
            confirmLabel: 'Valider le rapport',
            tone: 'success',
          },
        })
        .afterClosed()
        .subscribe((ok) => ok && execute());
    } else {
      execute();
    }
  }

  private createLineGroup(line?: ExpertiseLineItem): FormGroup {
    return this.fb.group({
      type: [line?.type ?? 'PART', Validators.required],
      designation: [line?.designation ?? '', Validators.required],
      partReference: [line?.partReference ?? ''],
      quantity: [line?.quantity ?? 1, [Validators.required, Validators.min(1)]],
      unitPrice: [line?.unitPrice ?? 0, [Validators.required, Validators.min(0)]],
    });
  }
}
