import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import {
  ACCIDENT_CIRCUMSTANCES,
  AccidentReport,
  ImpactZone,
} from '../../core/models/accident-report.model';
import { AccidentReportApiService } from '../../core/services/accident-report-api.service';
import { NotificationService } from '../../core/services/notification.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { VehicleImpactPickerComponent } from '../../shared/components/vehicle-impact-picker.component';

@Component({
  selector: 'app-third-party-report',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    LucideAngularModule,
    StatusBadgeComponent,
    VehicleImpactPickerComponent,
  ],
  template: `
    <div class="public-report">
      <div class="ac-card public-banner">
        <div>
          <span class="public-banner__tag">Accès public sécurisé • Sans création de compte</span>
          <h1>Constat amiable — Espace Conducteur B</h1>
          <p>Complétez uniquement votre partie, ajoutez vos observations/photographies et signez électroniquement.</p>
        </div>
        @if (report(); as rep) {
          <div class="sig-indicators">
            <div class="sig-badge is-ok">
              <lucide-icon name="circle-check" [size]="15"></lucide-icon>
              Conducteur A : Signé
            </div>
            <div class="sig-badge" [class.is-ok]="rep.partyB.signed">
              <lucide-icon [name]="rep.partyB.signed ? 'circle-check' : 'clock'" [size]="15"></lucide-icon>
              Conducteur B : {{ rep.partyB.signed ? 'Signé' : 'À compléter' }}
            </div>
          </div>
        }
      </div>

      @if (!report()) {
        <div class="ac-card verify-card">
          <h2>Vérification d'identité requise</h2>
          <p>
            Saisissez le code de vérification à 6 chiffres communiqué par le Conducteur A pour
            déverrouiller le dossier <code>{{ token() }}</code>.
          </p>

          <div class="ac-banner ac-banner--info">
            <lucide-icon name="info" [size]="18"></lucide-icon>
            <span>
              Code de test pour le constat démo <code>INV-MAILLOT-2026</code> : <strong>482910</strong>
            </span>
          </div>

          @if (verifyError()) {
            <div class="ac-banner ac-banner--danger">
              <lucide-icon name="triangle-alert" [size]="18"></lucide-icon>
              <span>{{ verifyError() }}</span>
            </div>
          }

          <form [formGroup]="verifyForm" (ngSubmit)="verifyCode()" class="verify-form">
            <div class="ac-field">
              <label for="code">Code de vérification à 6 chiffres *</label>
              <input id="code" type="text" formControlName="code" maxlength="6" placeholder="Ex : 482910" />
            </div>
            <button type="submit" class="ac-btn ac-btn--primary" [disabled]="loading()">
              @if (loading()) {
                <span class="ac-spinner"></span>
                Vérification...
              } @else {
                <lucide-icon name="lock" [size]="16"></lucide-icon>
                Accéder au constat
              }
            </button>
          </form>
        </div>
      } @else {
        @let rep = report()!;
        <div class="ac-card party-a-readonly">
          <div class="ac-card-header">
            <div>
              <h2 class="ac-card-title">Rappel de l'accident & Conducteur A (lecture seule)</h2>
              <p class="ac-card-subtitle">{{ rep.reference }} • {{ rep.accidentDate | date: 'dd/MM/yyyy' }} à {{ rep.accidentTime }}</p>
            </div>
            <app-status-badge [status]="rep.status"></app-status-badge>
          </div>
          <div class="readonly-grid">
            <div><span>Lieu</span><strong>{{ rep.location }}, {{ rep.city }}</strong></div>
            <div><span>Conducteur A</span><strong>{{ rep.partyA.driverFullName }}</strong></div>
            <div><span>Véhicule A</span><strong>{{ rep.partyA.vehicleBrandModel }} ({{ rep.partyA.registrationNumber }})</strong></div>
            <div><span>Assureur A</span><strong>{{ rep.partyA.insuranceCompany }}</strong></div>
          </div>
        </div>

        @if (rep.partyB.signed) {
          <div class="ac-card signed-done">
            <div class="ac-banner ac-banner--success">
              <lucide-icon name="circle-check" [size]="20"></lucide-icon>
              <div>
                <strong>Votre partie B est confirmée et signée !</strong>
                <p>Empreinte de signature : <code>{{ rep.partyB.signatureHash }}</code> — Les deux parties ont validé le constat.</p>
              </div>
            </div>
          </div>
        } @else {
          <form [formGroup]="partyBForm" (ngSubmit)="submitPartyB()" class="ac-card party-b-form">
            <h2>Votre déclaration — Conducteur B</h2>

            <div class="ac-form-grid">
              <div class="ac-field">
                <label for="bName">Nom et prénom *</label>
                <input id="bName" type="text" formControlName="driverFullName" />
              </div>
              <div class="ac-field">
                <label for="bLicense">N° Permis de conduire *</label>
                <input id="bLicense" type="text" formControlName="licenseNumber" />
              </div>
              <div class="ac-field">
                <label for="bPhone">Téléphone *</label>
                <input id="bPhone" type="tel" formControlName="phone" />
              </div>
              <div class="ac-field">
                <label for="bEmail">E-mail *</label>
                <input id="bEmail" type="email" formControlName="email" />
              </div>
              <div class="ac-field">
                <label for="bVehicle">Véhicule (Marque / Modèle) *</label>
                <input id="bVehicle" type="text" formControlName="vehicleBrandModel" />
              </div>
              <div class="ac-field">
                <label for="bReg">Immatriculation *</label>
                <input id="bReg" type="text" formControlName="registrationNumber" />
              </div>
              <div class="ac-field">
                <label for="bInsurer">Compagnie d'assurance *</label>
                <input id="bInsurer" type="text" formControlName="insuranceCompany" />
              </div>
              <div class="ac-field">
                <label for="bPolicy">N° Police d'assurance *</label>
                <input id="bPolicy" type="text" formControlName="policyNumber" />
              </div>
            </div>

            <div>
              <h3>Circonstances (Conducteur B)</h3>
              <div class="circumstances-grid">
                @for (item of allCircumstances; track item) {
                  <label class="circumstance-item" [class.is-checked]="selectedCircumstances().includes(item)">
                    <input
                      type="checkbox"
                      [checked]="selectedCircumstances().includes(item)"
                      (change)="toggleCircumstance(item)"
                    />
                    <span>{{ item }}</span>
                  </label>
                }
              </div>
            </div>

            <div>
              <h3>Points d'impact sur votre véhicule</h3>
              <app-vehicle-impact-picker
                [selected]="impactPoints()"
                (selectionChange)="impactPoints.set($event)"
              ></app-vehicle-impact-picker>
            </div>

            <div class="ac-form-grid">
              <div class="ac-field ac-field--full">
                <label for="bDamage">Dégâts constatés sur votre véhicule *</label>
                <textarea id="bDamage" formControlName="damageDescription"></textarea>
              </div>
              <div class="ac-field ac-field--full">
                <label for="bObs">Vos observations</label>
                <textarea id="bObs" formControlName="observations"></textarea>
              </div>
            </div>

            <div>
              <h3>Photographies Conducteur B</h3>
              <label class="ac-btn ac-btn--secondary">
                <lucide-icon name="camera" [size]="16"></lucide-icon>
                Ajouter une photographie
                <input type="file" accept="image/*" multiple hidden (change)="onFilesSelected($event)" />
              </label>
              @if (photos().length > 0) {
                <div class="photos-mini">
                  @for (p of photos(); track p.id) {
                    <img [src]="p.previewUrl" [alt]="p.name" />
                  }
                </div>
              }
            </div>

            <label class="confirm-check">
              <input type="checkbox" formControlName="acceptSignature" />
              <span>Je confirme l'exactitude des informations de la partie B et je signe ce constat.</span>
            </label>

            <button type="submit" class="ac-btn ac-btn--success" [disabled]="submitting()">
              @if (submitting()) {
                <span class="ac-spinner"></span>
                Signature en cours...
              } @else {
                <lucide-icon name="pen-tool" [size]="16"></lucide-icon>
                Confirmer et signer la partie B
              }
            </button>
          </form>
        }
      }
    </div>
  `,
  styles: [`
    .public-report {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .public-banner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
      background: linear-gradient(135deg, var(--ac-navy-900), var(--ac-navy-800));
      color: #fff;

      &__tag {
        display: inline-block;
        padding: 3px 10px;
        border-radius: 999px;
        background: rgba(59, 130, 246, 0.25);
        color: #93c5fd;
        font-size: 11.5px;
        font-weight: 700;
        margin-bottom: 8px;
      }

      h1 { color: #fff; font-size: 22px; }
      p { margin: 4px 0 0; color: #cbd5e1; font-size: 13.5px; }
    }

    .sig-indicators { display: flex; gap: 8px; flex-wrap: wrap; }

    .sig-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      background: rgba(217, 119, 6, 0.25);
      color: #fde68a;
      font-size: 12.5px;
      font-weight: 600;

      &.is-ok { background: rgba(22, 163, 74, 0.25); color: #bbf7d0; }
    }

    .verify-card {
      max-width: 540px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
      h2 { font-size: 18px; }
      p { margin: 0; color: var(--ac-text-secondary); }
    }

    .verify-form {
      display: flex;
      gap: 12px;
      align-items: flex-end;
      flex-wrap: wrap;
      .ac-field { flex: 1; min-width: 200px; }
    }

    .readonly-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;

      @media (max-width: 760px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      span { display: block; font-size: 11.5px; color: var(--ac-text-muted); }
      strong { font-size: 13.5px; color: var(--ac-navy-900); }
    }

    .party-b-form {
      display: flex;
      flex-direction: column;
      gap: 20px;

      h2 { font-size: 18px; }
      h3 { font-size: 15px; margin-bottom: 10px; color: var(--ac-navy-900); }
    }

    .circumstances-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;

      @media (max-width: 760px) { grid-template-columns: 1fr; }
    }

    .circumstance-item {
      display: flex;
      gap: 8px;
      padding: 9px 11px;
      border: 1px solid var(--ac-border);
      border-radius: 8px;
      font-size: 13px;
      cursor: pointer;

      &.is-checked { background: var(--ac-blue-50); border-color: var(--ac-blue-500); font-weight: 600; }
    }

    .photos-mini {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 12px;

      img { width: 120px; height: 84px; object-fit: cover; border-radius: 8px; border: 1px solid var(--ac-border); }
    }

    .confirm-check {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
    }

    .signed-done p { margin: 4px 0 0; }
  `],
})
export class ThirdPartyReportComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly reportApi = inject(AccidentReportApiService);
  private readonly notifications = inject(NotificationService);

  readonly token = input<string>('INV-MAILLOT-2026');
  readonly allCircumstances = ACCIDENT_CIRCUMSTANCES;

  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly verifyError = signal<string | null>(null);
  readonly report = signal<AccidentReport | null>(null);

  readonly selectedCircumstances = signal<string[]>([]);
  readonly impactPoints = signal<ImpactZone[]>([]);
  readonly photos = signal<{ id: string; name: string; previewUrl: string }[]>([]);

  readonly verifyForm = this.fb.nonNullable.group({
    code: ['482910', [Validators.required, Validators.minLength(4)]],
  });

  readonly partyBForm = this.fb.nonNullable.group({
    driverFullName: ['Lucas Moreau', Validators.required],
    licenseNumber: ['180975201944', Validators.required],
    phone: ['06 72 19 44 82', Validators.required],
    email: ['lucas.moreau@email.fr', [Validators.required, Validators.email]],
    vehicleBrandModel: ['Volkswagen Golf 8', Validators.required],
    registrationNumber: ['ES-310-VR', Validators.required],
    insuranceCompany: ['AXA France', Validators.required],
    policyNumber: ['AXA-2026-441209', Validators.required],
    damageDescription: ['Pare-chocs avant gauche éraflé.', Validators.required],
    observations: [''],
    acceptSignature: [false, Validators.requiredTrue],
  });

  ngOnInit(): void {
    if (this.token() === 'INV-MAILLOT-2026') {
      this.verifyForm.controls.code.setValue('482910');
    } else {
      this.verifyForm.controls.code.setValue('');
    }
  }

  verifyCode(): void {
    if (this.verifyForm.invalid) return;
    this.loading.set(true);
    this.verifyError.set(null);

    this.reportApi.getPublicReportByToken(this.token(), this.verifyForm.controls.code.value).subscribe({
      next: (rep) => {
        this.loading.set(false);
        this.report.set(rep);
        if (rep.partyB.driverFullName) {
          this.partyBForm.patchValue({
            driverFullName: rep.partyB.driverFullName,
            vehicleBrandModel: rep.partyB.vehicleBrandModel ?? '',
            registrationNumber: rep.partyB.registrationNumber ?? '',
          });
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.verifyError.set(err?.error?.message || 'Code de vérification invalide.');
      },
    });
  }

  toggleCircumstance(item: string): void {
    this.selectedCircumstances.update((list) =>
      list.includes(item) ? list.filter((c) => c !== item) : [...list, item]
    );
  }

  onFilesSelected(event: Event): void {
    const files = (event.target as HTMLInputElement).files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        this.photos.update((list) => [
          ...list,
          { id: `ph-b-${Date.now()}`, name: file.name, previewUrl: String(reader.result) },
        ]);
      };
      reader.readAsDataURL(file);
    });
  }

  submitPartyB(): void {
    if (this.partyBForm.invalid) {
      this.partyBForm.markAllAsTouched();
      this.notifications.warning('Champs requis', 'Complétez les champs obligatoires et cochez la confirmation.');
      return;
    }

    this.submitting.set(true);
    const val = this.partyBForm.getRawValue();

    this.reportApi
      .submitPartyBSigned(this.token(), {
        driverFullName: val.driverFullName,
        licenseNumber: val.licenseNumber,
        phone: val.phone,
        email: val.email,
        vehicleBrandModel: val.vehicleBrandModel,
        registrationNumber: val.registrationNumber,
        insuranceCompany: val.insuranceCompany,
        policyNumber: val.policyNumber,
        circumstances: this.selectedCircumstances(),
        impactPoints: this.impactPoints(),
        damageDescription: val.damageDescription,
        observations: val.observations,
        photos: this.photos(),
      })
      .subscribe({
        next: (updated) => {
          this.submitting.set(false);
          this.report.set(updated);
          this.notifications.success('Constat signé', 'Votre partie B a été enregistrée avec succès.');
        },
        error: () => {
          this.submitting.set(false);
          this.notifications.error('Erreur', 'Impossible de valider votre signature.');
        },
      });
  }
}
