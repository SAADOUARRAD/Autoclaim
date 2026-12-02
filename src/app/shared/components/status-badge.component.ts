import { Component, computed, input } from '@angular/core';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="ac-badge" [class]="'ac-badge--' + tone()">
      <span class="ac-badge__dot"></span>
      {{ label() }}
    </span>
  `,
  styles: [`
    .ac-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
      border: 1px solid transparent;

      &__dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
      }

      &--success {
        background: var(--ac-success-bg);
        color: #15803d;
        border-color: var(--ac-success-border);
      }

      &--warning {
        background: var(--ac-warning-bg);
        color: #b45309;
        border-color: var(--ac-warning-border);
      }

      &--danger {
        background: var(--ac-danger-bg);
        color: #b91c1c;
        border-color: var(--ac-danger-border);
      }

      &--info {
        background: var(--ac-blue-50);
        color: var(--ac-blue-700);
        border-color: var(--ac-blue-100);
      }

      &--neutral {
        background: var(--ac-surface-muted);
        color: var(--ac-text-secondary);
        border-color: var(--ac-border);
      }
    }
  `],
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly customLabel = input<string>();
  readonly customTone = input<BadgeTone>();

  private readonly statusMap: Record<string, { label: string; tone: BadgeTone }> = {
    // Sinistres
    DECLARED: { label: 'Déclaré', tone: 'info' },
    IN_REVIEW: { label: 'En instruction', tone: 'warning' },
    EXPERT_ASSIGNED: { label: 'Expertise assignée', tone: 'info' },
    EXPERTISE_COMPLETED: { label: 'Expertise validée', tone: 'info' },
    REPAIR_IN_PROGRESS: { label: 'Réparation en cours', tone: 'warning' },
    APPROVED: { label: 'Validé', tone: 'success' },
    INDEMNIFIED: { label: 'Indemnisé', tone: 'success' },
    REJECTED: { label: 'Rejeté', tone: 'danger' },

    // Risque / Fraude
    LOW: { label: 'Risque faible', tone: 'success' },
    MEDIUM: { label: 'Risque moyen', tone: 'warning' },
    HIGH: { label: 'Risque élevé', tone: 'danger' },
    PENDING: { label: 'En attente', tone: 'warning' },
    CLEARED: { label: 'Risque écarté', tone: 'success' },
    CONFIRMED_SUSPICION: { label: 'Suspicion confirmée', tone: 'danger' },
    ESCALATED: { label: 'Enquête approfondie', tone: 'danger' },

    // Constats
    DRAFT: { label: 'Brouillon', tone: 'neutral' },
    WAITING_PARTY_B: { label: 'Attente conducteur B', tone: 'warning' },
    PARTY_B_COMPLETED: { label: 'Complété par B', tone: 'info' },
    SIGNED_BOTH: { label: 'Signé A & B', tone: 'success' },

    // Expertise / Garage
    ASSIGNED: { label: 'Affecté', tone: 'info' },
    VALIDATED: { label: 'Validé', tone: 'success' },
    PARTS_ORDERED: { label: 'Pièces commandées', tone: 'info' },
    IN_PROGRESS: { label: 'En cours', tone: 'warning' },
    COMPLETED: { label: 'Terminé', tone: 'success' },

    // Contrats / RAG / Utilisateurs
    ACTIVE: { label: 'Actif', tone: 'success' },
    SUSPENDED: { label: 'Suspendu', tone: 'danger' },
    EXPIRED: { label: 'Expiré', tone: 'neutral' },
    INDEXING: { label: 'Indexation...', tone: 'warning' },
    INDEXED: { label: 'Indexé (RAG prêt)', tone: 'success' },
    FAILED: { label: 'Échec', tone: 'danger' },
  };

  readonly label = computed(() => {
    if (this.customLabel()) return this.customLabel()!;
    return this.statusMap[this.status()]?.label ?? this.status();
  });

  readonly tone = computed<BadgeTone>(() => {
    if (this.customTone()) return this.customTone()!;
    return this.statusMap[this.status()]?.tone ?? 'neutral';
  });
}
