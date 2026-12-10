import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { LucideAngularModule } from 'lucide-angular';
import { ROLE_LABELS, RolePermissionMatrix, UserProfile, UserRole } from '../../core/models/auth.model';
import { AdminApiService } from '../../core/services/admin-api.service';
import { NotificationService } from '../../core/services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, DatePipe, LucideAngularModule, StatusBadgeComponent],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>Utilisateurs, Rôles & Permissions</h1>
        <p>Gérez les comptes de la plateforme et consultez la matrice d'accès par profil.</p>
      </div>
    </div>

    <div class="admin-grid">
      <section class="ac-card">
        <div class="ac-card-header">
          <h2 class="ac-card-title">Créer un utilisateur</h2>
        </div>

        <form [formGroup]="userForm" (ngSubmit)="createUser()" class="ac-form-grid">
          <div class="ac-field">
            <label for="firstName">Prénom *</label>
            <input id="firstName" type="text" formControlName="firstName" />
          </div>
          <div class="ac-field">
            <label for="lastName">Nom *</label>
            <input id="lastName" type="text" formControlName="lastName" />
          </div>
          <div class="ac-field">
            <label for="email">E-mail *</label>
            <input id="email" type="email" formControlName="email" />
          </div>
          <div class="ac-field">
            <label for="phone">Téléphone *</label>
            <input id="phone" type="tel" formControlName="phone" />
          </div>
          <div class="ac-field">
            <label for="role">Rôle *</label>
            <select id="role" formControlName="role">
              @for (r of roleOptions; track r.value) {
                <option [value]="r.value">{{ r.label }}</option>
              }
            </select>
          </div>
          <div class="ac-field">
            <label for="dept">Agence / Structure</label>
            <input id="dept" type="text" formControlName="departmentOrAgency" placeholder="Optionnel" />
          </div>
          <div class="ac-field ac-field--full">
            <button type="submit" class="ac-btn ac-btn--primary" [disabled]="saving()">
              <lucide-icon name="plus" [size]="16"></lucide-icon>
              Ajouter l'utilisateur
            </button>
          </div>
        </form>
      </section>

      <section class="ac-card">
        <div class="ac-card-header">
          <h2 class="ac-card-title">Matrice des rôles et permissions</h2>
        </div>

        <div class="roles-matrix">
          @for (matrix of permissions(); track matrix.role) {
            <div class="role-card">
              <div class="role-card__head">
                <strong>{{ matrix.label }}</strong>
                <code>{{ matrix.role }}</code>
              </div>
              <p>{{ matrix.description }}</p>
              <div class="perm-tags">
                @for (p of matrix.permissions; track p) {
                  <span class="perm-tag">{{ p }}</span>
                }
              </div>
            </div>
          }
        </div>
      </section>
    </div>

    <section class="ac-card users-table-card">
      <div class="ac-card-header">
        <h2 class="ac-card-title">Comptes enregistrés ({{ filteredUsers().length }})</h2>
        <div class="table-filters">
          <input
            type="search"
            class="mini-input"
            [ngModel]="search()"
            (ngModelChange)="search.set($event)"
            placeholder="Rechercher nom ou email..."
          />
          <select class="mini-input" [ngModel]="roleFilter()" (ngModelChange)="roleFilter.set($event)">
            <option value="ALL">Tous les rôles</option>
            @for (r of roleOptions; track r.value) {
              <option [value]="r.value">{{ r.label }}</option>
            }
          </select>
        </div>
      </div>

      <div class="ac-table-wrapper">
        <table class="ac-table">
          <thead>
            <tr>
              <th>Utilisateur</th>
              <th>Rôle</th>
              <th>Agence / Structure</th>
              <th>Création</th>
              <th>Statut</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (u of filteredUsers(); track u.id) {
              <tr>
                <td>
                  <strong>{{ u.firstName }} {{ u.lastName }}</strong>
                  <div class="muted">{{ u.email }} • {{ u.phone }}</div>
                </td>
                <td>{{ roleLabels[u.role] }}</td>
                <td>{{ u.departmentOrAgency || '—' }}</td>
                <td>{{ u.createdAt | date: 'dd/MM/yyyy' }}</td>
                <td>
                  <app-status-badge [status]="u.active ? 'ACTIVE' : 'SUSPENDED'"></app-status-badge>
                </td>
                <td>
                  <button
                    type="button"
                    class="ac-btn ac-btn--secondary ac-btn--sm"
                    (click)="toggleActive(u)"
                  >
                    {{ u.active ? 'Suspendre' : 'Activer' }}
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: [`
    .admin-grid {
      display: grid;
      grid-template-columns: 1fr 1.2fr;
      gap: 20px;
      margin-bottom: 20px;

      @media (max-width: 1024px) { grid-template-columns: 1fr; }
    }

    .roles-matrix {
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-height: 410px;
      overflow-y: auto;
    }

    .role-card {
      padding: 12px 14px;
      border: 1px solid var(--ac-border);
      border-radius: 9px;
      background: var(--ac-bg);

      &__head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        code { font-size: 11px; color: var(--ac-blue-600); }
      }

      p { margin: 4px 0 8px; font-size: 12.5px; color: var(--ac-text-secondary); }
    }

    .perm-tags { display: flex; flex-wrap: wrap; gap: 6px; }

    .perm-tag {
      padding: 2px 8px;
      border-radius: 6px;
      background: var(--ac-surface);
      border: 1px solid var(--ac-border);
      font-size: 11px;
      font-family: monospace;
      color: var(--ac-navy-900);
    }

    .table-filters { display: flex; gap: 10px; flex-wrap: wrap; }

    .mini-input {
      padding: 7px 11px;
      border: 1px solid var(--ac-border-strong);
      border-radius: 7px;
      font-size: 13px;
    }

    .muted { font-size: 12px; color: var(--ac-text-muted); }
  `],
})
export class AdminUsersComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);

  readonly roleLabels = ROLE_LABELS;
  readonly roleOptions = (Object.keys(ROLE_LABELS) as UserRole[]).map((value) => ({
    value,
    label: ROLE_LABELS[value],
  }));

  readonly users = signal<UserProfile[]>([]);
  readonly permissions = signal<RolePermissionMatrix[]>([]);
  readonly search = signal('');
  readonly roleFilter = signal('ALL');
  readonly saving = signal(false);

  readonly userForm = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.required],
    role: ['MANAGER' as UserRole, Validators.required],
    departmentOrAgency: [''],
  });

  readonly filteredUsers = computed(() => {
    const q = this.search().trim().toLowerCase();
    const rf = this.roleFilter();
    return this.users().filter((u) => {
      const matchQ =
        !q ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);
      const matchR = rf === 'ALL' || u.role === rf;
      return matchQ && matchR;
    });
  });

  ngOnInit(): void {
    this.adminApi.getUsers().subscribe({ next: (u) => this.users.set(u) });
    this.adminApi.getRolePermissions().subscribe({ next: (p) => this.permissions.set(p) });
  }

  createUser(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.adminApi.createUser(this.userForm.getRawValue()).subscribe({
      next: (created) => {
        this.saving.set(false);
        this.users.update((list) => [created, ...list]);
        this.userForm.reset({ role: 'MANAGER' });
        this.notifications.success('Utilisateur créé', `${created.firstName} ${created.lastName}`);
      },
      error: () => this.saving.set(false),
    });
  }

  toggleActive(user: UserProfile): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: {
          title: user.active ? 'Suspendre le compte' : 'Réactiver le compte',
          message: `Confirmez-vous cette action pour ${user.firstName} ${user.lastName} (${user.email}) ?`,
          confirmLabel: 'Confirmer',
          tone: user.active ? 'danger' : 'success',
        },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.adminApi.toggleUserActive(user.id).subscribe({
          next: (updated) => {
            this.users.update((list) => list.map((u) => (u.id === updated.id ? updated : u)));
            this.notifications.info('Statut mis à jour', `${updated.email} est désormais ${updated.active ? 'actif' : 'suspendu'}.`);
          },
        });
      });
  }
}
