import { Component, inject } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of notifications.toasts(); track toast.id) {
        <div class="toast" [class]="'toast--' + toast.type">
          <div class="toast__icon">
            @switch (toast.type) {
              @case ('success') { <lucide-icon name="circle-check" [size]="18"></lucide-icon> }
              @case ('error') { <lucide-icon name="circle-x" [size]="18"></lucide-icon> }
              @case ('warning') { <lucide-icon name="triangle-alert" [size]="18"></lucide-icon> }
              @default { <lucide-icon name="info" [size]="18"></lucide-icon> }
            }
          </div>
          <div class="toast__body">
            <strong>{{ toast.title }}</strong>
            @if (toast.message) {
              <span>{{ toast.message }}</span>
            }
          </div>
          <button
            type="button"
            class="toast__close"
            (click)="notifications.dismissToast(toast.id)"
            aria-label="Fermer la notification"
          >
            <lucide-icon name="x" [size]="15"></lucide-icon>
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 2000;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: 380px;
      width: calc(100vw - 40px);
    }

    .toast {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 13px 14px;
      background: var(--ac-surface);
      border: 1px solid var(--ac-border);
      border-left-width: 4px;
      border-radius: var(--ac-radius-md);
      box-shadow: var(--ac-shadow-md);
      animation: slideIn 0.2s ease-out;

      &--success { border-left-color: var(--ac-success); .toast__icon { color: var(--ac-success); } }
      &--error { border-left-color: var(--ac-danger); .toast__icon { color: var(--ac-danger); } }
      &--warning { border-left-color: var(--ac-warning); .toast__icon { color: var(--ac-warning); } }
      &--info { border-left-color: var(--ac-blue-600); .toast__icon { color: var(--ac-blue-600); } }

      &__body {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;

        strong { font-size: 13.5px; color: var(--ac-navy-900); }
        span { font-size: 12.5px; color: var(--ac-text-secondary); }
      }

      &__close {
        background: none;
        border: none;
        color: var(--ac-text-muted);
        cursor: pointer;
        padding: 2px;
      }
    }

    @keyframes slideIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `],
})
export class ToastContainerComponent {
  readonly notifications = inject(NotificationService);
}
