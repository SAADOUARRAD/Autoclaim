import { Component, computed, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-pagination-bar',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="pagination-bar">
      <span class="pagination-bar__info">
        Affichage de {{ startItem() }}–{{ endItem() }} sur {{ totalItems() }} résultat(s)
      </span>
      <div class="pagination-bar__controls">
        <button
          type="button"
          class="ac-btn ac-btn--secondary ac-btn--sm"
          [disabled]="currentPage() <= 1"
          (click)="pageChange.emit(currentPage() - 1)"
        >
          <lucide-icon name="chevron-left" [size]="15"></lucide-icon>
          Précédent
        </button>
        <span class="pagination-bar__page">Page {{ currentPage() }} / {{ totalPages() }}</span>
        <button
          type="button"
          class="ac-btn ac-btn--secondary ac-btn--sm"
          [disabled]="currentPage() >= totalPages()"
          (click)="pageChange.emit(currentPage() + 1)"
        >
          Suivant
          <lucide-icon name="chevron-right" [size]="15"></lucide-icon>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .pagination-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding-top: 14px;
      font-size: 13px;
      color: var(--ac-text-secondary);

      &__controls {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      &__page {
        font-weight: 600;
        color: var(--ac-navy-900);
      }
    }
  `],
})
export class PaginationBarComponent {
  readonly totalItems = input.required<number>();
  readonly pageSize = input<number>(8);
  readonly currentPage = input.required<number>();
  readonly pageChange = output<number>();

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalItems() / this.pageSize())));
  readonly startItem = computed(() =>
    this.totalItems() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1
  );
  readonly endItem = computed(() =>
    Math.min(this.totalItems(), this.currentPage() * this.pageSize())
  );
}
