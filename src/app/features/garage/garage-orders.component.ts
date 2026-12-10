import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { LucideAngularModule } from 'lucide-angular';
import { RepairOrder, RepairOrderStatus } from '../../core/models/expertise.model';
import { NotificationService } from '../../core/services/notification.service';
import { RepairOrderApiService } from '../../core/services/repair-order-api.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-garage-orders',
  standalone: true,
  imports: [
    FormsModule,
    CurrencyPipe,
    DatePipe,
    LucideAngularModule,
    StatCardComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Espace Garagiste — Ordres de réparation</h1>
        <p>Consultez les véhicules affectés, le chiffrage expert et confirmez l'avancement des travaux.</p>
      </div>
    </div>

    <div class="ac-grid ac-grid--4 kpi-row">
      <app-stat-card label="Ordres affectés" [value]="orders().length" icon="wrench" tone="navy"></app-stat-card>
      <app-stat-card label="En attente démarrage" [value]="waitingCount()" icon="clock" tone="blue"></app-stat-card>
      <app-stat-card label="Travaux en cours" [value]="inProgressCount()" icon="activity" tone="warning"></app-stat-card>
      <app-stat-card label="Travaux terminés" [value]="completedCount()" icon="circle-check" tone="success"></app-stat-card>
    </div>

    <div class="ac-card filter-card">
      <div class="filter-bar">
        <div class="ac-field filter-bar__search">
          <input
            type="search"
            [ngModel]="search()"
            (ngModelChange)="search.set($event)"
            placeholder="Rechercher par référence, immatriculation ou client..."
          />
        </div>
        <div class="ac-field">
          <select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)">
            <option value="ALL">Tous les statuts</option>
            <option value="ASSIGNED">Affecté</option>
            <option value="PARTS_ORDERED">Pièces commandées</option>
            <option value="IN_PROGRESS">Travaux en cours</option>
            <option value="COMPLETED">Travaux terminés</option>
          </select>
        </div>
      </div>

      @if (loading()) {
        <div class="loading-row"><span class="ac-spinner"></span> Chargement des ordres de réparation...</div>
      } @else if (filteredOrders().length === 0) {
        <app-empty-state
          icon="wrench"
          title="Aucun ordre de réparation"
          description="Aucun ordre ne correspond à vos critères actuels."
        ></app-empty-state>
      } @else {
        <div class="orders-grid">
          @for (order of filteredOrders(); track order.id) {
            <article class="order-card">
              <div class="order-card__head">
                <div>
                  <span class="order-ref">{{ order.claimReference }}</span>
                  <h3>{{ order.vehicleLabel }}</h3>
                  <span class="order-meta">Immat. : <strong>{{ order.registrationNumber }}</strong> • Client : {{ order.ownerName }}</span>
                </div>
                <app-status-badge [status]="order.status"></app-status-badge>
              </div>

              <div class="order-card__metrics">
                <div>
                  <span>Montant estimé (TTC)</span>
                  <strong>{{ order.estimatedAmount | currency: 'EUR' : 'symbol' : '1.0-0' }}</strong>
                </div>
                <div>
                  <span>Date prévue</span>
                  <strong>{{ order.scheduledDate | date: 'dd/MM/yyyy' }}</strong>
                </div>
                @if (order.startedAt) {
                  <div>
                    <span>Début des travaux</span>
                    <strong>{{ order.startedAt | date: 'dd/MM/yyyy HH:mm' }}</strong>
                  </div>
                }
                @if (order.completedAt) {
                  <div>
                    <span>Fin des travaux</span>
                    <strong>{{ order.completedAt | date: 'dd/MM/yyyy HH:mm' }}</strong>
                  </div>
                }
              </div>

              <div class="order-card__summary">
                <strong>Travaux préconisés (rapport d'expertise) :</strong>
                <p>{{ order.expertiseSummary }}</p>
              </div>

              <div class="ac-field">
                <label [for]="'note-' + order.id">Notes atelier</label>
                <input
                  [id]="'note-' + order.id"
                  type="text"
                  [ngModel]="noteFor(order)"
                  (ngModelChange)="setNoteDraft(order.id, $event)"
                  placeholder="Précisions sur la disponibilité des pièces ou l'avancement..."
                />
              </div>

              <div class="order-card__actions">
                @if (order.status === 'ASSIGNED') {
                  <button
                    type="button"
                    class="ac-btn ac-btn--secondary ac-btn--sm"
                    [disabled]="updatingId() === order.id"
                    (click)="changeStatus(order, 'PARTS_ORDERED')"
                  >
                    Pièces commandées
                  </button>
                }
                @if (order.status === 'ASSIGNED' || order.status === 'PARTS_ORDERED') {
                  <button
                    type="button"
                    class="ac-btn ac-btn--primary ac-btn--sm"
                    [disabled]="updatingId() === order.id"
                    (click)="changeStatus(order, 'IN_PROGRESS')"
                  >
                    <lucide-icon name="wrench" [size]="14"></lucide-icon>
                    Confirmer le début des travaux
                  </button>
                }
                @if (order.status === 'IN_PROGRESS') {
                  <button
                    type="button"
                    class="ac-btn ac-btn--success ac-btn--sm"
                    [disabled]="updatingId() === order.id"
                    (click)="changeStatus(order, 'COMPLETED')"
                  >
                    <lucide-icon name="circle-check" [size]="14"></lucide-icon>
                    Confirmer la fin des travaux
                  </button>
                }
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .kpi-row { margin-bottom: 20px; }

    .filter-bar {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 18px;
      &__search { flex: 1; min-width: 240px; }
    }

    .loading-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 24px;
      color: var(--ac-text-secondary);
    }

    .orders-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;

      @media (max-width: 960px) { grid-template-columns: 1fr; }
    }

    .order-card {
      border: 1px solid var(--ac-border);
      border-radius: var(--ac-radius-md);
      background: var(--ac-bg);
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;

      &__head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;

        h3 { font-size: 17px; color: var(--ac-navy-900); margin: 2px 0; }
      }

      &__metrics {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        padding: 12px;
        background: var(--ac-surface);
        border: 1px solid var(--ac-border);
        border-radius: 8px;

        span { display: block; font-size: 11.5px; color: var(--ac-text-muted); }
        strong { font-size: 14px; color: var(--ac-navy-900); }
      }

      &__summary {
        font-size: 13px;
        p { margin: 4px 0 0; color: var(--ac-text-secondary); }
      }

      &__actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        flex-wrap: wrap;
      }
    }

    .order-ref {
      font-size: 12px;
      font-weight: 700;
      color: var(--ac-blue-600);
    }

    .order-meta { font-size: 12.5px; color: var(--ac-text-secondary); }
  `],
})
export class GarageOrdersComponent implements OnInit {
  private readonly repairApi = inject(RepairOrderApiService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);

  readonly loading = signal(true);
  readonly updatingId = signal<string | null>(null);
  readonly orders = signal<RepairOrder[]>([]);
  readonly search = signal('');
  readonly statusFilter = signal('ALL');
  readonly notesDraft = signal<Record<string, string>>({});

  readonly waitingCount = computed(
    () => this.orders().filter((o) => o.status === 'ASSIGNED' || o.status === 'PARTS_ORDERED').length
  );
  readonly inProgressCount = computed(() => this.orders().filter((o) => o.status === 'IN_PROGRESS').length);
  readonly completedCount = computed(() => this.orders().filter((o) => o.status === 'COMPLETED').length);

  readonly filteredOrders = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.statusFilter();
    return this.orders().filter((o) => {
      const matchQ =
        !q ||
        o.claimReference.toLowerCase().includes(q) ||
        o.registrationNumber.toLowerCase().includes(q) ||
        o.ownerName.toLowerCase().includes(q);
      const matchSt = st === 'ALL' || o.status === st;
      return matchQ && matchSt;
    });
  });

  ngOnInit(): void {
    this.repairApi.getAssignedOrders().subscribe({
      next: (list) => {
        this.orders.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  noteFor(order: RepairOrder): string {
    return this.notesDraft()[order.id] ?? order.garageNotes ?? '';
  }

  setNoteDraft(orderId: string, text: string): void {
    this.notesDraft.update((map) => ({ ...map, [orderId]: text }));
  }

  changeStatus(order: RepairOrder, nextStatus: RepairOrderStatus): void {
    const label =
      nextStatus === 'IN_PROGRESS'
        ? 'Confirmer le début des travaux'
        : nextStatus === 'COMPLETED'
        ? 'Confirmer la fin des travaux'
        : 'Marquer les pièces comme commandées';

    this.dialog
      .open(ConfirmDialogComponent, {
        data: {
          title: label,
          message: `Confirmez-vous la mise à jour du dossier ${order.claimReference} (${order.vehicleLabel}) ?`,
          confirmLabel: 'Confirmer',
          tone: nextStatus === 'COMPLETED' ? 'success' : 'primary',
        },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.updatingId.set(order.id);
        const note = this.notesDraft()[order.id] ?? order.garageNotes;

        this.repairApi.updateOrderStatus(order.id, nextStatus, note).subscribe({
          next: (updated) => {
            this.orders.update((list) => list.map((o) => (o.id === updated.id ? updated : o)));
            this.updatingId.set(null);
            this.notifications.success('Ordre mis à jour', `${order.claimReference} : ${label}`);
          },
          error: () => this.updatingId.set(null),
        });
      });
  }
}
