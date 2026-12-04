import { Directive, input } from '@angular/core';
import { TaskStatus } from '../core/models';

/** Marks an element as completed/overdue via CSS classes, keeping styling in the stylesheet. */
@Directive({
  selector: '[appHighlightComplete]',
  host: {
    '[class.is-done]': 'appHighlightComplete() === "done"',
    '[class.is-overdue]': 'isOverdue()',
  },
})
export class HighlightCompleteDirective {
  readonly appHighlightComplete = input.required<TaskStatus>();
  /** ISO date (YYYY-MM-DD). */
  readonly dueDate = input<string | null>(null);

  protected isOverdue(): boolean {
    const due = this.dueDate();
    return this.appHighlightComplete() !== 'done' && !!due && due < todayIso();
  }
}

/** Today's date in the user's local timezone as YYYY-MM-DD. */
export function todayIso(now = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}
