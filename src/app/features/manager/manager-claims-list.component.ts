import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { CLAIM_STATUS_LABELS, Claim, ClaimStatus } from '../../core/models/claim.model';
import { ClaimApiService } from '../../core/services/claim-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PaginationBarComponent } from '../../shared/components/pagination-bar.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-manager-claims-list',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    CurrencyPipe,
    LucideAngularModule,
    StatusBadgeComponent,
    PaginationBarComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Gestion des dossiers sinistres</h1>
        <p>Recherchez par référence, filtrez par statut, date ou niveau de risque et instruisez les dossiers.</p>
      </div>
    </div>

    <div class="ac-card">
      <div class="filters-grid">
        <div class="ac-field">
          <label for="searchRef">Recherche (référence, assuré, plaque)</label>
          <input
            id="searchRef"
            type="search"
            [value]="search()"
            (input)="updateFilter('search', $any($event.target).value)"
            placeholder="Ex : SIN-2026-0142..."
          />
        </div>

        <div class="ac-field">
          <label for="statusSel">Statut</label>
          <select id="statusSel" [value]="statusFilter()" (change)="updateFilter('status', $any($event.target).value)">
            <option value="ALL">Tous les statuts</option>
            @for (st of statusOptions; track st.value) {
              <option [value]="st.value">{{ st.label }}</option>
            }
          </select>
        </div>

        <div class="ac-field">
          <label for="riskSel">Niveau de risque</label>
          <select id="riskSel" [value]="riskFilter()" (change)="updateFilter('risk', $any($event.target).value)">
            <option value="ALL">Tous les niveaux</option>
            <option value="LOW">Faible</option>
            <option value="MEDIUM">Moyen</option>
            <option value="HIGH">Élevé</option>
          </select>
        </div>

        <div class="ac-field">
          <label for="dateFrom">Date min.</label>
          <input id="dateFrom" type="date" [value]="dateFrom()" (change)="updateFilter('dateFrom', $any($event.target).value)" />
        </div>
      </div>

      @if (loading()) {
        <div class="loading-box"><span class="ac-spinner"></span> Chargement du portefeuille sinistres...</div>
      } @else if (filteredClaims().length === 0) {
        <app-empty-state
          icon="file-text"
          title="Aucun sinistre trouvé"
          description="Aucun dossier ne correspond aux critères sélectionnés."
          actionLabel="Réinitialiser les filtres"
          (actionClick)="resetFilters()"
        ></app-empty-state>
      } @else {
        <div class="ac-table-wrapper">
          <table class="ac-table">
            <thead>
              <tr>
                <th>Référence</th>
                <th>Assuré & Véhicule</th>
                <th>Date</th>
                <th>Statut</th>
                <th>Risque Fraude</th>
                <th>Responsabilité (Assuré/Tiers)</th>
                <th>Estimation</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (claim of pagedClaims(); track claim.id) {
                <tr>
                  <td><strong>{{ claim.reference }}</strong></td>
                  <td>
                    <div>{{ claim.insuredName }}</div>
                    <small class="muted">{{ claim.vehicleLabel }} • {{ claim.registrationNumber }}</small>
                  </td>
                  <td>{{ claim.accidentDate | date: 'dd/MM/yyyy' }}</td>
                  <td><app-status-badge [status]="claim.status"></app-status-badge></td>
                  <td>
                    <app-status-badge
                      [status]="claim.riskLevel"
                      [customLabel]="claim.riskScore + '/100'"
                    ></app-status-badge>
                  </td>
                  <td>{{ claim.proposedLiabilityInsured }}% / {{ claim.proposedLiabilityThirdParty }}%</td>
                  <td>{{ claim.estimatedAmount | currency: 'EUR' : 'symbol' : '1.0-0' }}</td>
                  <td>
                    <a [routerLink]="['/sinistres', claim.id]" class="ac-btn ac-btn--primary ac-btn--sm">
                      <lucide-icon name="eye" [size]="14"></lucide-icon>
                      Ouvrir
                    </a>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <app-pagination-bar
          [totalItems]="filteredClaims().length"
          [pageSize]="pageSize"
          [currentPage]="page()"
          (pageChange)="page.set($event)"
        ></app-pagination-bar>
      }
    </div>
  `,
  styles: [`
    .filters-grid {
      display: grid;
      grid-template-columns: 1.5fr 1fr 1fr 1fr;
      gap: 12px;
      margin-bottom: 18px;

      @media (max-width: 980px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      @media (max-width: 580px) { grid-template-columns: 1fr; }
    }

    .loading-box {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 28px;
      color: var(--ac-text-secondary);
    }

    .muted { color: var(--ac-text-muted); font-size: 12px; }
  `],
})
export class ManagerClaimsListComponent implements OnInit {
  private readonly claimApi = inject(ClaimApiService);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly claims = signal<Claim[]>([]);
  readonly search = signal('');
  readonly statusFilter = signal('ALL');
  readonly riskFilter = signal('ALL');
  readonly dateFrom = signal('');
  readonly page = signal(1);
  readonly pageSize = 5;

  readonly statusOptions = (Object.keys(CLAIM_STATUS_LABELS) as ClaimStatus[]).map((k) => ({
    value: k,
    label: CLAIM_STATUS_LABELS[k],
  }));

  readonly filteredClaims = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.statusFilter();
    const rk = this.riskFilter();
    const df = this.dateFrom();

    return this.claims().filter((c) => {
      const matchQ =
        !q ||
        c.reference.toLowerCase().includes(q) ||
        c.insuredName.toLowerCase().includes(q) ||
        c.registrationNumber.toLowerCase().includes(q);
      const matchSt = st === 'ALL' || c.status === st;
      const matchRk = rk === 'ALL' || c.riskLevel === rk;
      const matchDate = !df || c.accidentDate >= df;
      return matchQ && matchSt && matchRk && matchDate;
    });
  });

  readonly pagedClaims = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredClaims().slice(start, start + this.pageSize);
  });

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap.get('q');
    if (q) this.search.set(q);

    this.claimApi.getAllClaims().subscribe({
      next: (data) => {
        this.claims.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  updateFilter(field: 'search' | 'status' | 'risk' | 'dateFrom', value: string): void {
    if (field === 'search') this.search.set(value);
    if (field === 'status') this.statusFilter.set(value);
    if (field === 'risk') this.riskFilter.set(value);
    if (field === 'dateFrom') this.dateFrom.set(value);
    this.page.set(1);
  }

  resetFilters(): void {
    this.search.set('');
    this.statusFilter.set('ALL');
    this.riskFilter.set('ALL');
    this.dateFrom.set('');
    this.page.set(1);
  }
}
