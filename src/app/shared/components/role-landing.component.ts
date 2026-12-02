import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ROLE_LABELS } from '../../core/models/auth.model';
import { StatCardComponent } from './stat-card.component';

@Component({
  selector: 'app-role-landing',
  standalone: true,
  imports: [StatCardComponent],
  template: `
    <div class="ac-page-header">
      <div>
        <h1>{{ title }}</h1>
        <p>Espace {{ roleLabel }} — Module en cours d'intégration (Phase 2 validée).</p>
      </div>
    </div>

    <div class="ac-grid ac-grid--3">
      <app-stat-card label="Profil connecté" [value]="roleLabel" icon="shield-check" tone="navy"></app-stat-card>
      <app-stat-card label="Session JWT" value="Active" icon="lock" tone="success"></app-stat-card>
      <app-stat-card label="Mode API" value="Mock prêt" icon="activity" tone="blue"></app-stat-card>
    </div>
  `,
})
export class RoleLandingComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);

  readonly title = (this.route.snapshot.data?.['breadcrumb'] as string) || 'Tableau de bord';
  readonly roleLabel = this.auth.currentRole()
    ? ROLE_LABELS[this.auth.currentRole()!]
    : 'Utilisateur';
}
