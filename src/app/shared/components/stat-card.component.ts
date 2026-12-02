import { Component, input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

export type StatTone = 'navy' | 'blue' | 'success' | 'warning' | 'danger';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="stat-card ac-card">
      <div class="stat-card__top">
        <span class="stat-card__label">{{ label() }}</span>
        <div class="stat-card__icon" [class]="'stat-card__icon--' + tone()">
          <lucide-icon [name]="icon()" [size]="18"></lucide-icon>
        </div>
      </div>
      <div class="stat-card__value">{{ value() }}</div>
      @if (subtitle()) {
        <div class="stat-card__sub">{{ subtitle() }}</div>
      }
    </div>
  `,
  styles: [`
    .stat-card {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 18px 20px;

      &__top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      &__label {
        font-size: 13px;
        font-weight: 600;
        color: var(--ac-text-secondary);
      }

      &__icon {
        width: 36px;
        height: 36px;
        border-radius: 9px;
        display: grid;
        place-items: center;

        &--navy { background: #e8edf5; color: var(--ac-navy-900); }
        &--blue { background: var(--ac-blue-50); color: var(--ac-blue-600); }
        &--success { background: var(--ac-success-bg); color: var(--ac-success); }
        &--warning { background: var(--ac-warning-bg); color: var(--ac-warning); }
        &--danger { background: var(--ac-danger-bg); color: var(--ac-danger); }
      }

      &__value {
        font-family: var(--ac-font-display);
        font-size: 26px;
        font-weight: 700;
        color: var(--ac-navy-900);
        line-height: 1.15;
      }

      &__sub {
        font-size: 12px;
        color: var(--ac-text-muted);
      }
    }
  `],
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly icon = input<string>('activity');
  readonly tone = input<StatTone>('blue');
  readonly subtitle = input<string>();
}
