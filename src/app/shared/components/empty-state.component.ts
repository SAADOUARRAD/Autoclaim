import { Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="empty-state">
      <div class="empty-state__icon">
        <lucide-icon [name]="icon()" [size]="28"></lucide-icon>
      </div>
      <h3>{{ title() }}</h3>
      <p>{{ description() }}</p>
      @if (actionLabel()) {
        <button type="button" class="ac-btn ac-btn--primary" (click)="actionClick.emit()">
          {{ actionLabel() }}
        </button>
      }
    </div>
  `,
  styles: [`
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 40px 24px;
      border: 1px dashed var(--ac-border-strong);
      border-radius: var(--ac-radius-lg);
      background: var(--ac-surface);

      &__icon {
        width: 56px;
        height: 56px;
        border-radius: 14px;
        background: var(--ac-blue-50);
        color: var(--ac-blue-600);
        display: grid;
        place-items: center;
        margin-bottom: 14px;
      }

      h3 {
        font-size: 16px;
        font-weight: 700;
        margin-bottom: 6px;
      }

      p {
        margin: 0 0 18px;
        max-width: 420px;
        font-size: 13.5px;
        color: var(--ac-text-secondary);
      }
    }
  `],
})
export class EmptyStateComponent {
  readonly icon = input<string>('file-text');
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly actionLabel = input<string>();
  readonly actionClick = output<void>();
}
