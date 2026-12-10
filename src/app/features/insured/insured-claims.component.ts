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
  selector: 'app-insured-claims',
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
        <h1>Mes sinistres déclarés</h1>
        <p>Retrouvez l'historique et l'état d'avancement de chacun de vos dossiers.</p>
      </div>
      <div class="ac-page-actions">
        <a routerLink="/constat-amiable" class="ac-btn ac-btn--secondary">
          <lucide-icon name="file-text" [size]="16"></lucide-icon>
          Constat amiable
        </a>
        <a routerLink="/assure/declarer" class="ac-btn ac-btn--primary">
          <lucide-icon name="plus" [size]="16"></lucide-icon>
          Déclarer un sinistre
        </a>
      </div>
    </div>

    <div class="ac-card">
      <div class="filters-bar">
        <div class="ac-field filters-bar__search">
          <input
            type="search"
            [value]="search()"
            (input)="onSearch($any($event.target).value)"
            placeholder="Rechercher par référence, véhicule ou lieu..."
          />
        </div>
        <div class="ac-field">
          <select [value]="statusFilter()" (change)="onStatusChange($any($event.target).value)">
            <option value="ALL">Tous les statuts</option>
            @for (item of statusOptions; track item.value) {
              <option [value]="item.value">{{ item.label }}</option>
            }
          </select>
        </div>
      </div>

      @if (loading()) {
        <div class="loading-row"><span class="ac-spinner"></span> Chargement de vos dossiers...</div>
      } @else if (filteredClaims().length === 0) {
        <app-empty-state
          icon="file-text"
          title="Aucun sinistre correspondant"
          description="Modifiez vos filtres ou déclarez un nouveau sinistre automobile."
        ></app-empty-state>
      } @else {
        <div class="ac-table-wrapper">
          <table class="ac-table">
            <thead>
              <tr>
                <th>Référence</th>
                <th>Date</th>
                <th>Véhicule</th>
                <th>Type d'incident</th>
                <th>Statut</th>
                <th>Montant estimé</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (claim of pagedClaims(); track claim.id) {
                <tr>
                  <td><strong>{{ claim.reference }}</strong></td>
                  <td>{{ claim.accidentDate | date: 'dd/MM/yyyy' }}</td>
                  <td>
                    <div>{{ claim.vehicleLabel }}</div>
                    <small class="muted">{{ claim.registrationNumber }}</small>
                  </td>
                  <td>{{ claim.accidentType }}</td>
                  <td><app-status-badge [status]="claim.status"></app-status-badge></td>
                  <td>
                    {{ claim.estimatedAmount > 0 ? (claim.estimatedAmount | currency: 'EUR' : 'symbol' : '1.0-0') : 'En attente' }}
                  </td>
                  <td>
                    <a [routerLink]="['/sinistres', claim.id]" class="ac-btn ac-btn--secondary ac-btn--sm">
                      <lucide-icon name="eye" [size]="14"></lucide-icon>
                      Consulter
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
    .filters-bar {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 16px;

      &__search { flex: 1; min-width: 240px; }
    }

    .loading-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 24px;
      color: var(--ac-text-secondary);
    }

    .muted { color: var(--ac-text-muted); font-size: 12px; }
  `],
})
export class InsuredClaimsComponent implements OnInit {
  private readonly claimApi = inject(ClaimApiService);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly claims = signal<Claim[]>([]);
  readonly search = signal('');
  readonly statusFilter = signal<string>('ALL');
  readonly page = signal(1);
  readonly pageSize = 6;

  readonly statusOptions = (Object.keys(CLAIM_STATUS_LABELS) as ClaimStatus[]).map((key) => ({
    value: key,
    label: CLAIM_STATUS_LABELS[key],
  }));

  readonly filteredClaims = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.statusFilter();
    return this.claims().filter((c) => {
      const matchQuery =
        !q ||
        c.reference.toLowerCase().includes(q) ||
        c.vehicleLabel.toLowerCase().includes(q) ||
        c.accidentLocation.toLowerCase().includes(q);
      const matchStatus = st === 'ALL' || c.status === st;
      return matchQuery && matchStatus;
    });
  });

  readonly pagedClaims = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredClaims().slice(start, start + this.pageSize);
  });

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap.get('q');
    if (q) this.search.set(q);

    this.claimApi.getMyClaims().subscribe({
      next: (data) => {
        this.claims.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onSearch(val: string): void {
    this.search.set(val);
    this.page.set(1);
  }

  onStatusChange(val: string): void {
    this.statusFilter.set(val);
    this.page.set(1);
  }
}
