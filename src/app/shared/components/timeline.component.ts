import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { ClaimTimelineEvent } from '../../core/models/claim.model';

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="ac-timeline">
      @for (event of events(); track event.id) {
        <div class="ac-timeline__item">
          <div class="ac-timeline__rail">
            <span class="ac-timeline__dot" [class]="'ac-timeline__dot--' + event.tone"></span>
          </div>
          <div class="ac-timeline__content">
            <div class="ac-timeline__head">
              <strong>{{ event.title }}</strong>
              <span class="ac-timeline__date">{{ event.timestamp | date: 'dd/MM/yyyy HH:mm' }}</span>
            </div>
            <p class="ac-timeline__desc">{{ event.description }}</p>
            <span class="ac-timeline__actor">{{ event.actorName }} • {{ event.actorRole }}</span>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .ac-timeline {
      display: flex;
      flex-direction: column;
      gap: 0;

      &__item {
        display: grid;
        grid-template-columns: 24px 1fr;
        gap: 12px;
        padding-bottom: 18px;
        position: relative;

        &:not(:last-child)::before {
          content: '';
          position: absolute;
          left: 11px;
          top: 20px;
          bottom: 0;
          width: 2px;
          background: var(--ac-border);
        }
      }

      &__rail {
        display: flex;
        justify-content: center;
        padding-top: 4px;
      }

      &__dot {
        width: 12px;
        height: 12px;
        border-radius: 50%;
        border: 2px solid #fff;
        box-shadow: 0 0 0 2px var(--ac-border);
        z-index: 1;

        &--info { background: var(--ac-blue-600); box-shadow: 0 0 0 2px var(--ac-blue-100); }
        &--success { background: var(--ac-success); box-shadow: 0 0 0 2px var(--ac-success-bg); }
        &--warning { background: var(--ac-warning); box-shadow: 0 0 0 2px var(--ac-warning-bg); }
        &--danger { background: var(--ac-danger); box-shadow: 0 0 0 2px var(--ac-danger-bg); }
      }

      &__head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;

        strong {
          font-size: 13.5px;
          color: var(--ac-navy-900);
        }
      }

      &__date {
        font-size: 12px;
        color: var(--ac-text-muted);
      }

      &__desc {
        margin: 4px 0;
        font-size: 13px;
        color: var(--ac-text-secondary);
      }

      &__actor {
        font-size: 11.5px;
        font-weight: 600;
        color: var(--ac-text-muted);
      }
    }
  `],
})
export class TimelineComponent {
  readonly events = input.required<ClaimTimelineEvent[]>();
}
