import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { InsuranceContract, Vehicle } from '../../core/models/claim.model';
import { ClaimApiService } from '../../core/services/claim-api.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-insured-vehicles',
  standalone: true,
  imports: [RouterLink, DatePipe, CurrencyPipe, LucideAngularModule, StatusBadgeComponent],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Mes véhicules & contrats d'assurance</h1>
        <p>Consultez vos garanties actives, plafonds d'indemnisation et franchises applicables.</p>
      </div>
      <div class="ac-page-actions">
        <a routerLink="/assistant-rag" class="ac-btn ac-btn--secondary">
          <lucide-icon name="bot" [size]="16"></lucide-icon>
          Poser une question sur mes garanties
        </a>
        <a routerLink="/assure/declarer" class="ac-btn ac-btn--primary">
          <lucide-icon name="plus" [size]="16"></lucide-icon>
          Déclarer un sinistre
        </a>
      </div>
    </div>

    @if (loading()) {
      <div class="ac-card"><span class="ac-spinner"></span> Chargement de vos contrats...</div>
    } @else {
      <div class="vehicles-list">
        @for (vehicle of vehicles(); track vehicle.id) {
          @let contract = contractFor(vehicle.id);
          <section class="ac-card vehicle-card">
            <div class="vehicle-card__head">
              <div class="vehicle-card__title">
                <div class="vehicle-card__icon">
                  <lucide-icon name="car" [size]="22"></lucide-icon>
                </div>
                <div>
                  <h2>{{ vehicle.brand }} {{ vehicle.model }} ({{ vehicle.year }})</h2>
                  <p>
                    Immatriculation : <strong>{{ vehicle.registrationNumber }}</strong> •
                    VIN : <code>{{ vehicle.vin }}</code> • {{ vehicle.fuelType }} ({{ vehicle.color }})
                  </p>
                </div>
              </div>
              @if (contract) {
                <div class="vehicle-card__contract-pill">
                  <app-status-badge [status]="contract.status"></app-status-badge>
                  <strong>{{ contract.formula }}</strong>
                </div>
              }
            </div>

            @if (contract) {
              <div class="contract-summary">
                <div>
                  <span>Numéro de police</span>
                  <strong>{{ contract.policyNumber }}</strong>
                </div>
                <div>
                  <span>Période de validité</span>
                  <strong>{{ contract.startDate | date: 'dd/MM/yyyy' }} — {{ contract.endDate | date: 'dd/MM/yyyy' }}</strong>
                </div>
                <div>
                  <span>Franchise dommages</span>
                  <strong>{{ contract.deductibleAmount | currency: 'EUR' : 'symbol' : '1.0-0' }}</strong>
                </div>
                <div>
                  <span>Cotisation annuelle</span>
                  <strong>{{ contract.annualPremium | currency: 'EUR' : 'symbol' : '1.0-0' }} / an</strong>
                </div>
              </div>

              <div class="ac-table-wrapper">
                <table class="ac-table">
                  <thead>
                    <tr>
                      <th>Garantie</th>
                      <th>Couverture</th>
                      <th>Plafond</th>
                      <th>Franchise</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (g of contract.guarantees; track g.code) {
                      <tr>
                        <td><strong>{{ g.label }}</strong></td>
                        <td>
                          <app-status-badge
                            [status]="g.covered ? 'ACTIVE' : 'EXPIRED'"
                            [customLabel]="g.covered ? 'Incluse' : 'Non incluse'"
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
            }
          </section>
        }
      </div>
    }
  `,
  styles: [`
    .vehicles-list {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .vehicle-card {
      display: flex;
      flex-direction: column;
      gap: 18px;

      &__head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
        flex-wrap: wrap;
      }

      &__title {
        display: flex;
        align-items: center;
        gap: 14px;

        h2 { font-size: 18px; color: var(--ac-navy-900); }
        p { margin: 4px 0 0; font-size: 13px; color: var(--ac-text-secondary); }
      }

      &__icon {
        width: 48px;
        height: 48px;
        border-radius: 12px;
        background: var(--ac-blue-50);
        color: var(--ac-blue-600);
        display: grid;
        place-items: center;
        flex-shrink: 0;
      }

      &__contract-pill {
        display: flex;
        align-items: center;
        gap: 10px;
        strong { color: var(--ac-navy-900); font-size: 14px; }
      }
    }

    .contract-summary {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      padding: 14px 16px;
      background: var(--ac-bg);
      border: 1px solid var(--ac-border);
      border-radius: var(--ac-radius-md);

      @media (max-width: 900px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      span { display: block; font-size: 11.5px; color: var(--ac-text-muted); margin-bottom: 2px; }
      strong { font-size: 13.5px; color: var(--ac-navy-900); }
    }
  `],
})
export class InsuredVehiclesComponent implements OnInit {
  private readonly claimApi = inject(ClaimApiService);

  readonly loading = signal(true);
  readonly vehicles = signal<Vehicle[]>([]);
  readonly contracts = signal<InsuranceContract[]>([]);

  ngOnInit(): void {
    this.claimApi.getMyVehicles().subscribe({
      next: (v) => this.vehicles.set(v),
    });
    this.claimApi.getMyContracts().subscribe({
      next: (c) => {
        this.contracts.set(c);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  contractFor(vehicleId: string): InsuranceContract | undefined {
    return this.contracts().find((c) => c.vehicleId === vehicleId);
  }
}
