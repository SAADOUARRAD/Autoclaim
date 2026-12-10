import { Component, input, output } from '@angular/core';
import { IMPACT_ZONE_LABELS, ImpactZone } from '../../core/models/accident-report.model';

@Component({
  selector: 'app-vehicle-impact-picker',
  standalone: true,
  template: `
    <div class="impact-picker">
      <svg viewBox="0 0 260 400" class="impact-svg" role="img" aria-label="Schéma interactif des zones d'impact">
        <!-- Carrosserie centrale -->
        <rect x="65" y="48" width="130" height="304" rx="34" fill="#f1f5f9" stroke="#0b1f3a" stroke-width="2.5" />
        <!-- Zones cliquables -->
        @for (zone of zones; track zone.id) {
          <g
            class="zone-group"
            [class.is-selected]="selected().includes(zone.id)"
            [class.is-readonly]="readonly()"
            (click)="toggleZone(zone.id)"
          >
            <rect
              [attr.x]="zone.x"
              [attr.y]="zone.y"
              [attr.width]="zone.w"
              [attr.height]="zone.h"
              rx="8"
            />
            <title>{{ labels[zone.id] }}</title>
          </g>
        }
        <text x="130" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">AVANT</text>
        <text x="130" y="384" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">ARRIÈRE</text>
      </svg>

      <div class="impact-tags">
        <p class="impact-tags__title">Zones sélectionnées ({{ selected().length }}) :</p>
        @if (selected().length === 0) {
          <span class="impact-tags__empty">Cliquez sur le schéma pour indiquer les points d'impact.</span>
        } @else {
          <div class="impact-tags__list">
            @for (z of selected(); track z) {
              <span class="impact-chip">
                {{ labels[z] }}
                @if (!readonly()) {
                  <button type="button" (click)="toggleZone(z)" aria-label="Retirer">×</button>
                }
              </span>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .impact-picker {
      display: flex;
      gap: 24px;
      align-items: flex-start;
      flex-wrap: wrap;
    }

    .impact-svg {
      width: 210px;
      height: auto;
      flex-shrink: 0;
      user-select: none;
    }

    .zone-group rect {
      fill: rgba(37, 99, 235, 0.12);
      stroke: #3b82f6;
      stroke-width: 1.5;
      cursor: pointer;
      transition: fill 0.15s ease, stroke 0.15s ease;
    }

    .zone-group:not(.is-readonly):hover rect {
      fill: rgba(37, 99, 235, 0.3);
    }

    .zone-group.is-selected rect {
      fill: rgba(220, 38, 38, 0.45);
      stroke: #dc2626;
      stroke-width: 2;
    }

    .zone-group.is-readonly rect {
      cursor: default;
    }

    .impact-tags {
      flex: 1;
      min-width: 200px;

      &__title {
        margin: 0 0 8px;
        font-size: 13px;
        font-weight: 700;
        color: var(--ac-navy-900);
      }

      &__empty {
        font-size: 13px;
        color: var(--ac-text-muted);
      }

      &__list {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
    }

    .impact-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 999px;
      background: var(--ac-danger-bg);
      color: #b91c1c;
      font-size: 12px;
      font-weight: 600;

      button {
        border: none;
        background: none;
        color: inherit;
        font-weight: 700;
        cursor: pointer;
        padding: 0 2px;
      }
    }
  `],
})
export class VehicleImpactPickerComponent {
  readonly selected = input<ImpactZone[]>([]);
  readonly readonly = input<boolean>(false);
  readonly selectionChange = output<ImpactZone[]>();

  readonly labels = IMPACT_ZONE_LABELS;

  readonly zones: { id: ImpactZone; x: number; y: number; w: number; h: number }[] = [
    { id: 'FRONT_LEFT', x: 52, y: 46, w: 46, h: 48 },
    { id: 'FRONT', x: 102, y: 42, w: 56, h: 46 },
    { id: 'FRONT_RIGHT', x: 162, y: 46, w: 46, h: 48 },
    { id: 'WINDSHIELD', x: 82, y: 100, w: 96, h: 46 },
    { id: 'LEFT', x: 46, y: 112, w: 32, h: 168 },
    { id: 'ROOF', x: 84, y: 154, w: 92, h: 100 },
    { id: 'RIGHT', x: 182, y: 112, w: 32, h: 168 },
    { id: 'REAR_LEFT', x: 52, y: 304, w: 46, h: 48 },
    { id: 'REAR', x: 102, y: 310, w: 56, h: 46 },
    { id: 'REAR_RIGHT', x: 162, y: 304, w: 46, h: 48 },
  ];

  toggleZone(zone: ImpactZone): void {
    if (this.readonly()) return;
    const current = this.selected();
    const next = current.includes(zone)
      ? current.filter((z) => z !== zone)
      : [...current, zone];
    this.selectionChange.emit(next);
  }
}
