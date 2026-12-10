import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuditLogEntry } from '../../core/models/rag.model';
import { AdminApiService } from '../../core/services/admin-api.service';
import { PaginationBarComponent } from '../../shared/components/pagination-bar.component';

@Component({
  selector: 'app-admin-audit',
  standalone: true,
  imports: [FormsModule, DatePipe, PaginationBarComponent],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Journal d'audit système</h1>
        <p>Traçabilité complète des actions sensibles, décisions et modifications sur la plateforme.</p>
      </div>
    </div>

    <div class="ac-card">
      <div class="filters-row">
        <div class="ac-field filters-row__search">
          <input
            type="search"
            [ngModel]="search()"
            (ngModelChange)="onSearch($event)"
            placeholder="Filtrer par acteur, référence cible ou action..."
          />
        </div>
        <div class="ac-field">
          <select [ngModel]="roleFilter()" (ngModelChange)="onRoleChange($event)">
            <option value="ALL">Tous les rôles</option>
            <option value="ADMIN">ADMIN</option>
            <option value="MANAGER">MANAGER</option>
            <option value="EXPERT">EXPERT</option>
            <option value="GARAGE">GARAGE</option>
            <option value="INSURED">INSURED</option>
          </select>
        </div>
      </div>

      <div class="ac-table-wrapper">
        <table class="ac-table">
          <thead>
            <tr>
              <th>Horodatage</th>
              <th>Acteur</th>
              <th>Action</th>
              <th>Cible</th>
              <th>Détails</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            @for (entry of pagedLogs(); track entry.id) {
              <tr>
                <td>{{ entry.timestamp | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>
                  <strong>{{ entry.actorName }}</strong>
                  <div class="muted">{{ entry.actorRole }}</div>
                </td>
                <td><code>{{ entry.action }}</code></td>
                <td>
                  <strong>{{ entry.targetRef }}</strong>
                  <div class="muted">{{ entry.targetType }}</div>
                </td>
                <td>{{ entry.details }}</td>
                <td><code>{{ entry.ipAddress }}</code></td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <app-pagination-bar
        [totalItems]="filteredLogs().length"
        [pageSize]="pageSize"
        [currentPage]="page()"
        (pageChange)="page.set($event)"
      ></app-pagination-bar>
    </div>
  `,
  styles: [`
    .filters-row {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 16px;
      &__search { flex: 1; min-width: 240px; }
    }

    .muted { font-size: 11.5px; color: var(--ac-text-muted); }
  `],
})
export class AdminAuditComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);

  readonly logs = signal<AuditLogEntry[]>([]);
  readonly search = signal('');
  readonly roleFilter = signal('ALL');
  readonly page = signal(1);
  readonly pageSize = 8;

  readonly filteredLogs = computed(() => {
    const q = this.search().trim().toLowerCase();
    const rf = this.roleFilter();
    return this.logs().filter((l) => {
      const matchQ =
        !q ||
        l.actorName.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.targetRef.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q);
      const matchR = rf === 'ALL' || l.actorRole === rf;
      return matchQ && matchR;
    });
  });

  readonly pagedLogs = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredLogs().slice(start, start + this.pageSize);
  });

  ngOnInit(): void {
    this.adminApi.getAuditLogs().subscribe({ next: (list) => this.logs.set(list) });
  }

  onSearch(val: string): void {
    this.search.set(val);
    this.page.set(1);
  }

  onRoleChange(val: string): void {
    this.roleFilter.set(val);
    this.page.set(1);
  }
}
