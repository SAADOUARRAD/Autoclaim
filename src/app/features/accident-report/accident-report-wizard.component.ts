import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import QRCode from 'qrcode';
import { AuthService } from '../../core/auth/auth.service';
import {
  ACCIDENT_CIRCUMSTANCES,
  AccidentReport,
  ImpactZone,
} from '../../core/models/accident-report.model';
import { AccidentReportApiService } from '../../core/services/accident-report-api.service';
import { ClaimApiService } from '../../core/services/claim-api.service';
import { NotificationService } from '../../core/services/notification.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { VehicleImpactPickerComponent } from '../../shared/components/vehicle-impact-picker.component';

@Component({
  selector: 'app-accident-report-wizard',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    LucideAngularModule,
    StatusBadgeComponent,
    VehicleImpactPickerComponent,
  ],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Constat amiable numérique</h1>
        <p>Parcours guidé en 9 étapes — Génération QR Code, invitation sécurisée Tiers B et suivi des signatures.</p>
      </div>
      <div class="ac-page-actions">
        <button type="button" class="ac-btn ac-btn--secondary" (click)="resetNewWizard()">
          <lucide-icon name="plus" [size]="16"></lucide-icon>
          Nouveau constat
        </button>
      </div>
    </div>

    <!-- Indicateur visuel avancement & signatures -->
    <div class="ac-card signature-strip">
      <div class="signature-strip__progress">
        <span>Avancement du constat : <strong>Étape {{ currentStep() }} / 9</strong></span>
        <div class="progress-rail">
          <div class="progress-rail__fill" [style.width.%]="(currentStep() / 9) * 100"></div>
        </div>
      </div>

      <div class="signature-strip__parties">
        <div class="sig-pill" [class.is-signed]="partyASigned() || activeReport()?.partyA?.signed">
          <lucide-icon [name]="(partyASigned() || activeReport()?.partyA?.signed) ? 'circle-check' : 'clock'" [size]="15"></lucide-icon>
          Conducteur A : {{ (partyASigned() || activeReport()?.partyA?.signed) ? 'Signé' : 'En cours' }}
        </div>
        <div class="sig-pill" [class.is-signed]="activeReport()?.partyB?.signed">
          <lucide-icon [name]="activeReport()?.partyB?.signed ? 'circle-check' : 'clock'" [size]="15"></lucide-icon>
          Conducteur B : {{ activeReport()?.partyB?.signed ? 'Signé' : 'En attente' }}
        </div>
      </div>
    </div>

    <!-- Navigation des 9 étapes -->
    <div class="stepper-nav" role="tablist">
      @for (step of steps; track step.num) {
        <button
          type="button"
          class="stepper-tab"
          [class.is-active]="currentStep() === step.num"
          [class.is-done]="currentStep() > step.num"
          (click)="goToStep(step.num)"
        >
          <span class="stepper-tab__num">{{ step.num }}</span>
          <span class="stepper-tab__label">{{ step.title }}</span>
        </button>
      }
    </div>

    <div class="ac-card wizard-body">
      <!-- Étape 1 : Informations accident -->
      @if (currentStep() === 1) {
        <h2>1. Informations sur l'accident</h2>
        <form [formGroup]="accidentForm" class="ac-form-grid">
          <div class="ac-field">
            <label for="accidentDate">Date de l'accident *</label>
            <input id="accidentDate" type="date" formControlName="accidentDate" />
          </div>
          <div class="ac-field">
            <label for="accidentTime">Heure *</label>
            <input id="accidentTime" type="time" formControlName="accidentTime" />
          </div>
          <div class="ac-field">
            <label for="location">Lieu / Rue / Carrefour *</label>
            <input id="location" type="text" formControlName="location" placeholder="Ex : Place de l'Étoile" />
            @if (accidentForm.controls.location.touched && accidentForm.controls.location.invalid) {
              <span class="ac-error">Le lieu exact est requis.</span>
            }
          </div>
          <div class="ac-field">
            <label for="city">Ville *</label>
            <input id="city" type="text" formControlName="city" placeholder="Ex : Paris" />
          </div>
          <div class="ac-field ac-field--full">
            <label for="description">Description générale de l'accident *</label>
            <textarea id="description" formControlName="description" placeholder="Décrivez brièvement les circonstances..."></textarea>
          </div>
          <div class="ac-field">
            <label class="checkbox-row">
              <input type="checkbox" formControlName="injuries" />
              <span>Présence de blessés (même légers)</span>
            </label>
          </div>
          <div class="ac-field">
            <label for="witnesses">Témoins éventuels (nom & téléphone)</label>
            <input id="witnesses" type="text" formControlName="witnesses" placeholder="Aucun témoin ou coordonnées" />
          </div>
        </form>
      }

      <!-- Étape 2 : Véhicule Conducteur A -->
      @if (currentStep() === 2) {
        <h2>2. Informations sur le véhicule et le conducteur A</h2>
        <form [formGroup]="partyAForm" class="ac-form-grid">
          <div class="ac-field">
            <label for="driverFullName">Nom complet du conducteur A *</label>
            <input id="driverFullName" type="text" formControlName="driverFullName" />
          </div>
          <div class="ac-field">
            <label for="licenseNumber">N° Permis de conduire *</label>
            <input id="licenseNumber" type="text" formControlName="licenseNumber" />
          </div>
          <div class="ac-field">
            <label for="phone">Téléphone *</label>
            <input id="phone" type="tel" formControlName="phone" />
          </div>
          <div class="ac-field">
            <label for="email">E-mail *</label>
            <input id="email" type="email" formControlName="email" />
          </div>
          <div class="ac-field">
            <label for="vehicleBrandModel">Marque / Modèle *</label>
            <input id="vehicleBrandModel" type="text" formControlName="vehicleBrandModel" />
          </div>
          <div class="ac-field">
            <label for="registrationNumber">Immatriculation *</label>
            <input id="registrationNumber" type="text" formControlName="registrationNumber" />
          </div>
          <div class="ac-field">
            <label for="insuranceCompany">Assureur *</label>
            <input id="insuranceCompany" type="text" formControlName="insuranceCompany" />
          </div>
          <div class="ac-field">
            <label for="policyNumber">N° Police d'assurance *</label>
            <input id="policyNumber" type="text" formControlName="policyNumber" />
          </div>
        </form>
      }

      <!-- Étape 3 : Circonstances -->
      @if (currentStep() === 3) {
        <h2>3. Circonstances de l'accident (Conducteur A)</h2>
        <p class="step-desc">Cochez les cases correspondant à votre situation au moment du choc ({{ selectedCircumstances().length }} cochée(s)).</p>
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
      }

      <!-- Étape 4 : Dégâts & Points d'impact -->
      @if (currentStep() === 4) {
        <h2>4. Dégâts apparents & points d'impact (Véhicule A)</h2>
        <app-vehicle-impact-picker
          [selected]="impactPoints()"
          (selectionChange)="impactPoints.set($event)"
        ></app-vehicle-impact-picker>

        <form [formGroup]="damageForm" class="ac-form-grid damage-fields">
          <div class="ac-field ac-field--full">
            <label for="damageDescription">Description des dégâts apparents *</label>
            <textarea id="damageDescription" formControlName="damageDescription" placeholder="Ex : Aile avant droite froissée, phare rayé..."></textarea>
          </div>
          <div class="ac-field ac-field--full">
            <label for="observations">Mes observations (Conducteur A)</label>
            <textarea id="observations" formControlName="observations" placeholder="Précisions complémentaires..."></textarea>
          </div>
        </form>
      }

      <!-- Étape 5 : Photographies -->
      @if (currentStep() === 5) {
        <h2>5. Ajout de photographies</h2>
        <p class="step-desc">Ajoutez des photos des dommages et de la scène de l'accident pour accélérer l'expertise.</p>

        <div class="upload-actions">
          <label class="ac-btn ac-btn--primary">
            <lucide-icon name="camera" [size]="16"></lucide-icon>
            Importer des photos
            <input type="file" accept="image/*" multiple hidden (change)="onFilesSelected($event)" />
          </label>
          <button type="button" class="ac-btn ac-btn--secondary" (click)="addDemoPhoto()">
            <lucide-icon name="plus" [size]="16"></lucide-icon>
            Ajouter une photo démo
          </button>
        </div>

        <div class="photos-grid">
          @for (p of photos(); track p.id) {
            <div class="photo-tile">
              <img [src]="p.previewUrl" [alt]="p.name" />
              <div class="photo-tile__foot">
                <span>{{ p.name }}</span>
                <button type="button" (click)="removePhoto(p.id)" aria-label="Supprimer">
                  <lucide-icon name="trash-2" [size]="14"></lucide-icon>
                </button>
              </div>
            </div>
          }
        </div>
      }

      <!-- Étape 6 : Génération invitation Conducteur B -->
      @if (currentStep() === 6) {
        <h2>6. Génération de l'invitation sécurisée pour le Conducteur B</h2>
        <p class="step-desc">
          En générant l'invitation, votre partie A est verrouillée et un lien unique protégé par code à 6 chiffres est créé pour le second conducteur.
        </p>

        @if (!activeReport()) {
          <div class="ac-banner ac-banner--info">
            <lucide-icon name="info" [size]="18"></lucide-icon>
            <span>Le Conducteur B n'a besoin d'aucun compte AutoClaim pour compléter sa partie.</span>
          </div>
          <div class="invite-cta">
            <button type="button" class="ac-btn ac-btn--primary" [disabled]="saving()" (click)="generateInvitation()">
              @if (saving()) {
                <span class="ac-spinner"></span>
                Génération en cours...
              } @else {
                <lucide-icon name="qr-code" [size]="16"></lucide-icon>
                Générer l'invitation sécurisée & signer partie A
              }
            </button>
          </div>
        } @else {
          <div class="ac-banner ac-banner--success">
            <lucide-icon name="circle-check" [size]="18"></lucide-icon>
            <span>
              Invitation générée pour le constat <strong>{{ activeReport()!.reference }}</strong>.
              Passez à l'étape 7 pour partager le QR Code.
            </span>
          </div>
        }
      }

      <!-- Étape 7 : QR Code & Lien d'invitation -->
      @if (currentStep() === 7) {
        <h2>7. QR Code et lien d'invitation Conducteur B</h2>
        @if (activeReport(); as rep) {
          <div class="qr-layout">
            <div class="qr-box">
              @if (qrDataUrl()) {
                <img [src]="qrDataUrl()" alt="QR Code d'invitation Conducteur B" class="qr-img" />
              }
              <span class="qr-code-pin">Code de vérification : <strong>{{ rep.partyBVerificationCode }}</strong></span>
            </div>

            <div class="qr-details">
              <p>Partagez ce QR Code ou ce lien sécurisé au Conducteur B sur place ou par SMS :</p>
              <div class="link-copy-row">
                <input type="text" readonly [value]="fullInvitationUrl(rep.partyBInvitationUrl)" />
                <button type="button" class="ac-btn ac-btn--secondary" (click)="copyLink(rep.partyBInvitationUrl)">
                  <lucide-icon name="copy" [size]="15"></lucide-icon>
                  Copier
                </button>
              </div>

              <div class="ac-banner ac-banner--warning">
                <lucide-icon name="lock" [size]="16"></lucide-icon>
                <span>Communiquez le code à 6 chiffres <strong>{{ rep.partyBVerificationCode }}</strong> au Conducteur B pour déverrouiller son accès.</span>
              </div>

              <a [routerLink]="rep.partyBInvitationUrl" class="ac-btn ac-btn--navy">
                <lucide-icon name="eye" [size]="16"></lucide-icon>
                Tester la page publique Conducteur B
              </a>
            </div>
          </div>
        } @else {
          <div class="ac-banner ac-banner--warning">
            <lucide-icon name="triangle-alert" [size]="18"></lucide-icon>
            <span>Veuillez d'abord générer l'invitation à l'étape 6.</span>
          </div>
        }
      }

      <!-- Étape 8 : Suivi de complétion -->
      @if (currentStep() === 8) {
        <div class="step-head-row">
          <h2>8. Suivi de la complétion du constat</h2>
          <button type="button" class="ac-btn ac-btn--secondary ac-btn--sm" (click)="refreshReports()">
            <lucide-icon name="refresh-cw" [size]="14"></lucide-icon>
            Actualiser
          </button>
        </div>

        @if (activeReport(); as rep) {
          <div class="completion-cards">
            <div class="completion-card">
              <strong>Conducteur A ({{ rep.partyA.driverFullName }})</strong>
              <app-status-badge [status]="rep.partyA.signed ? 'VALIDATED' : 'PENDING'" [customLabel]="rep.partyA.signed ? 'Signé' : 'En attente'"></app-status-badge>
              <p>Circonstances : {{ rep.partyA.circumstances.length }} • Impacts : {{ rep.partyA.impactPoints.length }}</p>
            </div>
            <div class="completion-card">
              <strong>Conducteur B ({{ rep.partyB.driverFullName || 'Tiers invité' }})</strong>
              <app-status-badge [status]="rep.partyB.signed ? 'VALIDATED' : 'WAITING_PARTY_B'"></app-status-badge>
              <p>
                {{ rep.partyB.signed ? 'Complété et signé le ' + (rep.partyB.signedAt | date: 'dd/MM/yyyy HH:mm') : 'En attente de complétion via le lien sécurisé' }}
              </p>
            </div>
          </div>
        }

        <h3>Mes constats amiables enregistrés</h3>
        <div class="ac-table-wrapper">
          <table class="ac-table">
            <thead>
              <tr>
                <th>Référence</th>
                <th>Date</th>
                <th>Lieu</th>
                <th>Statut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (item of existingReports(); track item.id) {
                <tr>
                  <td><strong>{{ item.reference }}</strong></td>
                  <td>{{ item.accidentDate | date: 'dd/MM/yyyy' }}</td>
                  <td>{{ item.location }}, {{ item.city }}</td>
                  <td><app-status-badge [status]="item.status"></app-status-badge></td>
                  <td>
                    <button type="button" class="ac-btn ac-btn--secondary ac-btn--sm" (click)="loadReport(item)">
                      Charger
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- Étape 9 : Confirmation & Signature simulée -->
      @if (currentStep() === 9) {
        <h2>9. Confirmation et signature électronique simulée</h2>
        @if (activeReport(); as rep) {
          <div class="recap-box">
            <p><strong>Référence constat :</strong> {{ rep.reference }}</p>
            <p><strong>Date & Lieu :</strong> {{ rep.accidentDate | date: 'dd/MM/yyyy' }} à {{ rep.accidentTime }} — {{ rep.location }}, {{ rep.city }}</p>
            <p><strong>Conducteur A :</strong> {{ rep.partyA.driverFullName }} ({{ rep.partyA.registrationNumber }}) — Empreinte : <code>{{ rep.partyA.signatureHash }}</code></p>
            <p>
              <strong>Conducteur B :</strong>
              @if (rep.partyB.signed) {
                {{ rep.partyB.driverFullName }} ({{ rep.partyB.registrationNumber }}) — Empreinte : <code>{{ rep.partyB.signatureHash }}</code>
              } @else {
                En attente de signature du tiers via l'invitation {{ rep.partyBInvitationToken }}
              }
            </p>
          </div>

          <div class="final-actions">
            <button type="button" class="ac-btn ac-btn--success" (click)="openClaimFromReport(rep)">
              <lucide-icon name="file-check" [size]="16"></lucide-icon>
              Créer / Ouvrir la déclaration de sinistre
            </button>
          </div>
        } @else {
          <label class="checkbox-row">
            <input type="checkbox" [checked]="attestationChecked()" (change)="attestationChecked.set($any($event.target).checked)" />
            <span>Je certifie sur l'honneur l'exactitude des informations saisies pour le Conducteur A.</span>
          </label>
          <button
            type="button"
            class="ac-btn ac-btn--primary"
            [disabled]="!attestationChecked() || saving()"
            (click)="generateInvitation()"
          >
            <lucide-icon name="pen-tool" [size]="16"></lucide-icon>
            Signer le constat (Conducteur A) et générer l'invitation B
          </button>
        }
      }

      <div class="wizard-footer">
        <button
          type="button"
          class="ac-btn ac-btn--secondary"
          [disabled]="currentStep() === 1"
          (click)="prevStep()"
        >
          <lucide-icon name="arrow-left" [size]="15"></lucide-icon>
          Étape précédente
        </button>

        @if (currentStep() < 9) {
          <button type="button" class="ac-btn ac-btn--primary" (click)="nextStep()">
            Étape suivante
            <lucide-icon name="arrow-right" [size]="15"></lucide-icon>
          </button>
        }
      </div>
    </div>
  `,
  styles: [`
    .signature-strip {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 16px;
      padding: 16px 20px;

      &__progress {
        flex: 1;
        min-width: 240px;
        span { display: block; font-size: 13px; margin-bottom: 6px; color: var(--ac-navy-900); }
      }

      &__parties {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }
    }

    .progress-rail {
      height: 7px;
      border-radius: 99px;
      background: var(--ac-border);
      overflow: hidden;

      &__fill {
        height: 100%;
        background: var(--ac-blue-600);
        transition: width 0.25s ease;
      }
    }

    .sig-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 600;
      background: var(--ac-warning-bg);
      color: #b45309;

      &.is-signed {
        background: var(--ac-success-bg);
        color: #15803d;
      }
    }

    .stepper-nav {
      display: grid;
      grid-template-columns: repeat(9, minmax(92px, 1fr));
      gap: 6px;
      overflow-x: auto;
      margin-bottom: 16px;
      padding-bottom: 4px;
    }

    .stepper-tab {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid var(--ac-border);
      background: var(--ac-surface);
      cursor: pointer;
      text-align: left;
      font-size: 12px;
      color: var(--ac-text-secondary);

      &__num {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: var(--ac-surface-muted);
        color: var(--ac-navy-900);
        font-weight: 700;
        display: grid;
        place-items: center;
        flex-shrink: 0;
      }

      &__label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      &.is-active {
        border-color: var(--ac-blue-600);
        background: var(--ac-blue-50);
        color: var(--ac-navy-900);
        font-weight: 600;
        .stepper-tab__num { background: var(--ac-blue-600); color: #fff; }
      }

      &.is-done .stepper-tab__num {
        background: var(--ac-success);
        color: #fff;
      }
    }

    .wizard-body {
      display: flex;
      flex-direction: column;
      gap: 18px;

      h2 { font-size: 18px; color: var(--ac-navy-900); }
      h3 { font-size: 15px; color: var(--ac-navy-900); margin-top: 8px; }
    }

    .step-desc { margin: -8px 0 0; font-size: 13.5px; color: var(--ac-text-secondary); }

    .checkbox-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 500;
      cursor: pointer;
    }

    .circumstances-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;

      @media (max-width: 820px) { grid-template-columns: 1fr; }
    }

    .circumstance-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 10px 12px;
      border: 1px solid var(--ac-border);
      border-radius: 8px;
      font-size: 13px;
      cursor: pointer;

      &.is-checked {
        background: var(--ac-blue-50);
        border-color: var(--ac-blue-500);
        font-weight: 600;
      }
    }

    .damage-fields { margin-top: 8px; }

    .upload-actions { display: flex; gap: 10px; flex-wrap: wrap; }

    .photos-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: 12px;
    }

    .photo-tile {
      border: 1px solid var(--ac-border);
      border-radius: 10px;
      overflow: hidden;
      background: var(--ac-bg);

      img { width: 100%; height: 130px; object-fit: cover; display: block; }

      &__foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 10px;
        font-size: 12px;

        button {
          background: none;
          border: none;
          color: var(--ac-danger);
          cursor: pointer;
        }
      }
    }

    .invite-cta { display: flex; justify-content: flex-start; }

    .qr-layout {
      display: grid;
      grid-template-columns: 240px 1fr;
      gap: 24px;
      align-items: start;

      @media (max-width: 760px) { grid-template-columns: 1fr; }
    }

    .qr-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      padding: 16px;
      border: 1px solid var(--ac-border);
      border-radius: var(--ac-radius-md);
      background: #fff;
    }

    .qr-img { width: 190px; height: 190px; }
    .qr-code-pin { font-size: 13px; color: var(--ac-navy-900); }

    .qr-details {
      display: flex;
      flex-direction: column;
      gap: 14px;
      align-items: flex-start;
      p { margin: 0; font-size: 13.5px; }
    }

    .link-copy-row {
      display: flex;
      gap: 8px;
      width: 100%;

      input {
        flex: 1;
        padding: 9px 12px;
        border: 1px solid var(--ac-border-strong);
        border-radius: var(--ac-radius-sm);
        background: var(--ac-bg);
        font-size: 13px;
      }
    }

    .step-head-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .completion-cards {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;

      @media (max-width: 720px) { grid-template-columns: 1fr; }
    }

    .completion-card {
      border: 1px solid var(--ac-border);
      border-radius: var(--ac-radius-md);
      padding: 14px;
      background: var(--ac-bg);
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      p { margin: 0; font-size: 12.5px; color: var(--ac-text-secondary); }
    }

    .recap-box {
      padding: 16px;
      border: 1px solid var(--ac-border);
      border-radius: var(--ac-radius-md);
      background: var(--ac-bg);
      display: flex;
      flex-direction: column;
      gap: 8px;
      p { margin: 0; font-size: 13.5px; }
    }

    .wizard-footer {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding-top: 16px;
      border-top: 1px solid var(--ac-border);
    }
  `],
})
export class AccidentReportWizardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly claimApi = inject(ClaimApiService);
  private readonly reportApi = inject(AccidentReportApiService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  readonly steps = [
    { num: 1, title: 'Accident' },
    { num: 2, title: 'Véhicule A' },
    { num: 3, title: 'Circonstances' },
    { num: 4, title: 'Impacts' },
    { num: 5, title: 'Photos' },
    { num: 6, title: 'Invitation B' },
    { num: 7, title: 'QR Code' },
    { num: 8, title: 'Suivi' },
    { num: 9, title: 'Signature' },
  ];

  readonly allCircumstances = ACCIDENT_CIRCUMSTANCES;
  readonly currentStep = signal(1);
  readonly saving = signal(false);
  readonly partyASigned = signal(false);
  readonly attestationChecked = signal(false);

  readonly selectedCircumstances = signal<string[]>([
    'Roulait sur une place à sens giratoire',
  ]);
  readonly impactPoints = signal<ImpactZone[]>(['FRONT_RIGHT']);
  readonly photos = signal<{ id: string; name: string; previewUrl: string }[]>([
    { id: 'demo-ph-1', name: 'photo-degats-avant.svg', previewUrl: 'assets/mock-damage-front.svg' },
  ]);

  readonly existingReports = signal<AccidentReport[]>([]);
  readonly activeReport = signal<AccidentReport | null>(null);
  readonly qrDataUrl = signal<string | null>(null);

  readonly accidentForm = this.fb.nonNullable.group({
    accidentDate: [new Date().toISOString().slice(0, 10), Validators.required],
    accidentTime: ['14:30', Validators.required],
    location: ['Avenue de la Grande-Armée', [Validators.required, Validators.minLength(3)]],
    city: ['Paris 16e', Validators.required],
    description: ['Accrochage latéral lors d\'un changement de file.', [Validators.required, Validators.minLength(10)]],
    injuries: [false],
    witnesses: [''],
  });

  readonly partyAForm = this.fb.nonNullable.group({
    driverFullName: ['Camille Laurent', Validators.required],
    licenseNumber: ['190475104829', Validators.required],
    phone: ['06 14 28 39 50', Validators.required],
    email: ['camille.laurent@autoclaim.fr', [Validators.required, Validators.email]],
    vehicleBrandModel: ['Peugeot 3008 Hybrid 225', Validators.required],
    registrationNumber: ['GK-482-TX', Validators.required],
    insuranceCompany: ['AutoClaim Assurances', Validators.required],
    policyNumber: ['POL-2026-884120', Validators.required],
  });

  readonly damageForm = this.fb.nonNullable.group({
    damageDescription: ['Aile avant droite froissée et pare-chocs rayé.', Validators.required],
    observations: ['Le conducteur tiers changeait de file sans signalisation.'],
  });

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (user) {
      this.partyAForm.patchValue({
        driverFullName: `${user.firstName} ${user.lastName}`,
        phone: user.phone,
        email: user.email,
      });
    }

    this.claimApi.getMyVehicles().subscribe({
      next: (vehicles) => {
        if (vehicles.length > 0) {
          this.partyAForm.patchValue({
            vehicleBrandModel: `${vehicles[0].brand} ${vehicles[0].model}`,
            registrationNumber: vehicles[0].registrationNumber,
          });
        }
      },
    });

    this.refreshReports();
  }

  refreshReports(): void {
    this.reportApi.getReports().subscribe({
      next: (list) => {
        this.existingReports.set(list);
        const current = this.activeReport();
        if (current) {
          const fresh = list.find((r) => r.id === current.id);
          if (fresh) {
            this.activeReport.set(fresh);
            void this.buildQr(fresh.partyBInvitationUrl);
          }
        }
      },
    });
  }

  goToStep(step: number): void {
    this.currentStep.set(step);
  }

  nextStep(): void {
    if (this.currentStep() === 1 && this.accidentForm.invalid) {
      this.accidentForm.markAllAsTouched();
      return;
    }
    if (this.currentStep() === 2 && this.partyAForm.invalid) {
      this.partyAForm.markAllAsTouched();
      return;
    }
    if (this.currentStep() < 9) {
      this.currentStep.update((s) => s + 1);
    }
  }

  prevStep(): void {
    if (this.currentStep() > 1) {
      this.currentStep.update((s) => s - 1);
    }
  }

  toggleCircumstance(item: string): void {
    this.selectedCircumstances.update((list) =>
      list.includes(item) ? list.filter((c) => c !== item) : [...list, item]
    );
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        this.photos.update((list) => [
          ...list,
          {
            id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            previewUrl: String(reader.result),
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
    input.value = '';
  }

  addDemoPhoto(): void {
    this.photos.update((list) => [
      ...list,
      {
        id: `demo-${Date.now()}`,
        name: `preuve-laterale-${list.length + 1}.svg`,
        previewUrl: 'assets/mock-damage-side.svg',
      },
    ]);
  }

  removePhoto(id: string): void {
    this.photos.update((list) => list.filter((p) => p.id !== id));
  }

  generateInvitation(): void {
    if (this.accidentForm.invalid || this.partyAForm.invalid || this.damageForm.invalid) {
      this.notifications.warning('Formulaire incomplet', 'Vérifiez les étapes 1, 2 et 4.');
      return;
    }

    this.saving.set(true);
    const acc = this.accidentForm.getRawValue();
    const pa = this.partyAForm.getRawValue();
    const dmg = this.damageForm.getRawValue();

    this.reportApi
      .createAndSignPartyA({
        accidentDate: acc.accidentDate,
        accidentTime: acc.accidentTime,
        location: acc.location,
        city: acc.city,
        description: acc.description,
        injuries: acc.injuries,
        materialDamageOtherVehicles: false,
        witnesses: acc.witnesses || 'Aucun témoin',
        partyA: {
          ...pa,
          circumstances: this.selectedCircumstances(),
          impactPoints: this.impactPoints(),
          damageDescription: dmg.damageDescription,
          observations: dmg.observations,
          photos: this.photos(),
          signed: true,
          signedAt: new Date().toISOString(),
          signatureHash: `SIG-A-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        },
      })
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.partyASigned.set(true);
          this.activeReport.set(created);
          this.refreshReports();
          void this.buildQr(created.partyBInvitationUrl);
          this.notifications.success(
            'Invitation Conducteur B créée',
            `Code de vérification : ${created.partyBVerificationCode}`
          );
          this.currentStep.set(7);
        },
        error: () => {
          this.saving.set(false);
          this.notifications.error('Erreur', 'Impossible de générer l\'invitation.');
        },
      });
  }

  loadReport(report: AccidentReport): void {
    this.activeReport.set(report);
    this.partyASigned.set(report.partyA.signed);
    void this.buildQr(report.partyBInvitationUrl);
    this.currentStep.set(7);
  }

  resetNewWizard(): void {
    this.activeReport.set(null);
    this.partyASigned.set(false);
    this.qrDataUrl.set(null);
    this.currentStep.set(1);
  }

  fullInvitationUrl(path: string): string {
    return `${window.location.origin}${path}`;
  }

  copyLink(path: string): void {
    const url = this.fullInvitationUrl(path);
    void navigator.clipboard?.writeText(url);
    this.notifications.success('Lien copié', 'Le lien sécurisé est prêt à être envoyé au Conducteur B.');
  }

  openClaimFromReport(_report: AccidentReport): void {
    void this.router.navigate(['/assure/declarer']);
  }

  private async buildQr(relativePath: string): Promise<void> {
    try {
      const dataUrl = await QRCode.toDataURL(this.fullInvitationUrl(relativePath), {
        width: 200,
        margin: 1,
        color: { dark: '#0b1f3a', light: '#ffffff' },
      });
      this.qrDataUrl.set(dataUrl);
    } catch {
      this.qrDataUrl.set(null);
    }
  }
}
