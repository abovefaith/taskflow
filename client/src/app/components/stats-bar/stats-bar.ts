import { Component, input } from '@angular/core';
import { TaskStats } from '../../core/models';

@Component({
  selector: 'app-stats-bar',
  template: `
    <section class="stats" aria-label="Task summary">
      <div class="stat">
        <span class="stat__value" data-testid="stat-total">{{ stats()?.total ?? 0 }}</span>
        <span class="stat__label">Total</span>
      </div>
      <div class="stat">
        <span class="stat__value">{{ stats()?.inProgress ?? 0 }}</span>
        <span class="stat__label">In progress</span>
      </div>
      <div class="stat" [class.stat--alert]="(stats()?.overdue ?? 0) > 0">
        <span class="stat__value" data-testid="stat-overdue">{{ stats()?.overdue ?? 0 }}</span>
        <span class="stat__label">Overdue</span>
      </div>
      <div class="stat stat--wide">
        <div class="stat__row">
          <span class="stat__value" data-testid="stat-completion"
            >{{ stats()?.completionRate ?? 0 }}%</span
          >
          <span class="stat__label">{{ stats()?.done ?? 0 }} completed</span>
        </div>
        <div
          class="progress"
          role="progressbar"
          aria-label="Completion"
          [attr.aria-valuenow]="stats()?.completionRate ?? 0"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div class="progress__bar" [style.width.%]="stats()?.completionRate ?? 0"></div>
        </div>
      </div>
    </section>
  `,
})
export class StatsBar {
  readonly stats = input<TaskStats | null>(null);
}
