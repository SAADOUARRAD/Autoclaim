import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AccidentReport } from '../../core/models/accident-report.model';
import { InsuranceContract, Vehicle } from '../../core/models/claim.model';
import { AccidentReportApiService } from '../../core/services/accident-report-api.service';
import { ClaimApiService } from '../../core/services/claim-api.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-claim-declare',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Déclarer un nouveau sinistre</h1>
        <p>Complétez les informations de l'incident pour ouvrir immédiatement votre dossier.</p>
      </div>
      <div class="ac-page-actions">
        <a routerLink="/constat-amiable" class="ac-btn ac-btn--secondary">
          <lucide-icon name="qr-code" [size]="16"></lucide-icon>
          Remplir un constat amiable d'abord
        </a>
      </div>
    </div>

    <div class="ac-grid ac-grid--sidebar-layout">
      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="ac-card declare-form">
        <div class="ac-form-grid">
          <div class="ac-field">
            <label for="vehicleId">Véhicule concerné *</label>
            <select id="vehicleId" formControlName="vehicleId" (change)="onVehicleSelect()">
              <option value="">Sélectionner un véhicule</option>
              @for (v of vehicles(); track v.id) {
                <option [value]="v.id">{{ v.brand }} {{ v.model }} ({{ v.registrationNumber }})</option>
              }
            </select>
            @if (form.controls.vehicleId.touched && form.controls.vehicleId.invalid) {
              <span class="ac-error">Veuillez sélectionner le véhicule concerné.</span>
            }
          </div>

          <div class="ac-field">
            <label for="accidentType">Nature du sinistre *</label>
            <select id="accidentType" formControlName="accidentType">
              <option value="Collision avec un tiers">Collision avec un tiers</option>
              <option value="Collision en giratoire">Collision en giratoire</option>
              <option value="Choc en stationnement">Choc en stationnement</option>
              <option value="Bris de glace">Bris de glace</option>
              <option value="Choc contre corps fixe">Choc contre corps fixe</option>
              <option value="Vol ou tentative d'effraction">Vol ou tentative d'effraction</option>
            </select>
          </div>

          <div class="ac-field">
            <label for="accidentDate">Date du sinistre *</label>
            <input
              id="accidentDate"
              type="date"
              formControlName="accidentDate"
              [class.is-invalid]="form.controls.accidentDate.touched && form.controls.accidentDate.invalid"
            />
            @if (form.controls.accidentDate.touched && form.controls.accidentDate.invalid) {
              <span class="ac-error">La date du sinistre est obligatoire.</span>
            }
          </div>

          <div class="ac-field">
            <label for="accidentReportId">Constat amiable associé (optionnel)</label>
            <select id="accidentReportId" formControlName="accidentReportId">
              <option value="">Aucun constat lié pour le moment</option>
              @for (r of reports(); track r.id) {
                <option [value]="r.id">{{ r.reference }} — {{ r.location }}</option>
              }
            </select>
          </div>

          <div class="ac-field ac-field--full">
            <label for="accidentLocation">Lieu exact de l'incident *</label>
            <input
              id="accidentLocation"
              type="text"
              formControlName="accidentLocation"
              placeholder="Ex : Avenue de la Grande-Armée, Paris 16e"
              [class.is-invalid]="form.controls.accidentLocation.touched && form.controls.accidentLocation.invalid"
            />
            @if (form.controls.accidentLocation.touched && form.controls.accidentLocation.invalid) {
              <span class="ac-error">Veuillez indiquer le lieu de l'accident (min. 5 caractères).</span>
            }
          </div>

          <div class="ac-field ac-field--full">
            <label for="description">Description détaillée des circonstances et dégâts *</label>
            <textarea
              id="description"
              formControlName="description"
              placeholder="Décrivez précisément le déroulement des faits et les dommages constatés..."
              [class.is-invalid]="form.controls.description.touched && form.controls.description.invalid"
            ></textarea>
            @if (form.controls.description.touched && form.controls.description.invalid) {
              <span class="ac-error">Merci de saisir au moins 15 caractères pour instruire votre dossier.</span>
            }
          </div>
        </div>

        <div class="declare-form__actions">
          <a routerLink="/assure/tableau-de-bord" class="ac-btn ac-btn--secondary">Annuler</a>
          <button type="submit" class="ac-btn ac-btn--primary" [disabled]="submitting()">
            @if (submitting()) {
              <span class="ac-spinner"></span>
              Enregistrement...
            } @else {
              <lucide-icon name="send" [size]="16"></lucide-icon>
              Soumettre la déclaration
            }
          </button>
        </div>
      </form>

      <aside class="ac-card contract-preview">
        <div class="ac-card-header">
          <h3 class="ac-card-title">Contrat rattaché</h3>
        </div>
        @if (selectedContract(); as ctr) {
          <div class="contract-preview__body">
            <p><strong>Police :</strong> {{ ctr.policyNumber }}</p>
            <p><strong>Formule :</strong> {{ ctr.formula }}</p>
            <p><strong>Franchise dommages :</strong> {{ ctr.deductibleAmount }} €</p>
            <div class="ac-banner ac-banner--info">
              <lucide-icon name="info" [size]="18"></lucide-icon>
              <span>Votre déclaration doit être transmise sous 5 jours ouvrés (2 jours en cas de vol).</span>
            </div>
          </div>
        } @else {
          <p class="muted">Sélectionnez un véhicule pour afficher les garanties applicables.</p>
        }
      </aside>
    </div>
  `,
  styles: [`
    .declare-form {
      display: flex;
      flex-direction: column;
      gap: 20px;

      &__actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        border-top: 1px solid var(--ac-border);
        padding-top: 16px;
      }
    }

    .contract-preview {
      align-self: start;

      &__body {
        display: flex;
        flex-direction: column;
        gap: 10px;
        p { margin: 0; font-size: 13.5px; }
      }
    }

    .muted { color: var(--ac-text-muted); font-size: 13px; }
  `],
})
export class ClaimDeclareComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly claimApi = inject(ClaimApiService);
  private readonly reportApi = inject(AccidentReportApiService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);

  readonly vehicles = signal<Vehicle[]>([]);
  readonly contracts = signal<InsuranceContract[]>([]);
  readonly reports = signal<AccidentReport[]>([]);
  readonly submitting = signal(false);

  readonly form = this.fb.nonNullable.group({
    vehicleId: ['', Validators.required],
    contractId: ['', Validators.required],
    accidentDate: [new Date().toISOString().slice(0, 10), Validators.required],
    accidentLocation: ['', [Validators.required, Validators.minLength(5)]],
    accidentType: ['Collision avec un tiers', Validators.required],
    description: ['', [Validators.required, Validators.minLength(15)]],
    accidentReportId: [''],
  });

  readonly selectedContract = computed(() => {
    const vid = this.form.controls.vehicleId.value;
    return this.contracts().find((c) => c.vehicleId === vid) ?? null;
  });

  ngOnInit(): void {
    this.claimApi.getMyVehicles().subscribe({
      next: (v) => {
        this.vehicles.set(v);
        if (v.length > 0 && !this.form.controls.vehicleId.value) {
          this.form.controls.vehicleId.setValue(v[0].id);
          this.onVehicleSelect();
        }
      },
    });
    this.claimApi.getMyContracts().subscribe({
      next: (c) => {
        this.contracts.set(c);
        this.onVehicleSelect();
      },
    });
    this.reportApi.getReports().subscribe({
      next: (r) => this.reports.set(r),
    });
  }

  onVehicleSelect(): void {
    const vid = this.form.controls.vehicleId.value;
    const ctr = this.contracts().find((c) => c.vehicleId === vid);
    if (ctr) {
      this.form.controls.contractId.setValue(ctr.id);
    }
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const raw = this.form.getRawValue();

    this.claimApi
      .createClaim({
        ...raw,
        accidentReportId: raw.accidentReportId || undefined,
      })
      .subscribe({
        next: (created) => {
          this.submitting.set(false);
          this.notifications.success(
            'Sinistre déclaré avec succès',
            `Référence attribuée : ${created.reference}`
          );
          void this.router.navigate(['/sinistres', created.id]);
        },
        error: () => {
          this.submitting.set(false);
          this.notifications.error('Échec de la déclaration', 'Veuillez réessayer.');
        },
      });
  }
}
