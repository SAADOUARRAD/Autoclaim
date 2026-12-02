import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { LucideAngularModule } from 'lucide-angular';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger' | 'success';
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [MatDialogModule, LucideAngularModule],
  template: `
    <div class="confirm-dialog">
      <div class="confirm-dialog__head">
        <div class="confirm-dialog__badge" [class]="'confirm-dialog__badge--' + (data.tone || 'primary')">
          <lucide-icon [name]="data.tone === 'danger' ? 'triangle-alert' : 'shield-check'" [size]="20"></lucide-icon>
        </div>
        <div>
          <h2>{{ data.title }}</h2>
          <p>{{ data.message }}</p>
        </div>
      </div>

      <div class="confirm-dialog__actions">
        <button type="button" class="ac-btn ac-btn--secondary" (click)="dialogRef.close(false)">
          {{ data.cancelLabel || 'Annuler' }}
        </button>
        <button
          type="button"
          class="ac-btn"
          [class]="data.tone === 'danger' ? 'ac-btn--danger' : data.tone === 'success' ? 'ac-btn--success' : 'ac-btn--primary'"
          (click)="dialogRef.close(true)"
        >
          {{ data.confirmLabel || 'Confirmer' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .confirm-dialog {
      padding: 24px;
      max-width: 460px;

      &__head {
        display: flex;
        align-items: flex-start;
        gap: 14px;
        margin-bottom: 22px;

        h2 {
          font-size: 17px;
          margin-bottom: 6px;
        }
        p {
          margin: 0;
          font-size: 13.5px;
          color: var(--ac-text-secondary);
        }
      }

      &__badge {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        display: grid;
        place-items: center;
        flex-shrink: 0;

        &--primary { background: var(--ac-blue-50); color: var(--ac-blue-600); }
        &--danger { background: var(--ac-danger-bg); color: var(--ac-danger); }
        &--success { background: var(--ac-success-bg); color: var(--ac-success); }
      }

      &__actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
      }
    }
  `],
})
export class ConfirmDialogComponent {
  readonly dialogRef = inject(MatDialogRef<ConfirmDialogComponent>);
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
}
