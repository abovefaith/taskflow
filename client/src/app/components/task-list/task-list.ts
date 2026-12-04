import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { HighlightCompleteDirective } from '../../directives/highlight-complete.directive';
import { STATUS_OPTIONS, Task, TaskStatus } from '../../core/models';
import { TaskStore } from '../../core/task-store';
import { TaskStatusPipe } from '../../pipes/task-status.pipe';

@Component({
  selector: 'app-task-list',
  imports: [DatePipe, HighlightCompleteDirective, TaskStatusPipe],
  template: `
    @if (store.loading() && store.tasks().length === 0) {
      <p class="muted center" aria-live="polite">Loading tasks…</p>
    } @else {
      <ul class="task-list" [class.is-busy]="store.loading()" aria-label="Tasks">
        @for (task of store.tasks(); track task.id) {
          <li
            class="task"
            [appHighlightComplete]="task.status"
            [dueDate]="task.dueDate"
            [attr.data-testid]="'task-' + task.id"
          >
            <input
              type="checkbox"
              class="task__check"
              [checked]="task.status === 'done'"
              (change)="store.toggleDone(task)"
              [attr.aria-label]="
                'Mark ' + task.title + (task.status === 'done' ? ' as not done' : ' as done')
              "
            />
            <div class="task__body">
              <span class="task__title">{{ task.title }}</span>
              @if (task.description) {
                <span class="task__desc">{{ task.description }}</span>
              }
              <span class="task__meta">
                <span class="badge badge--{{ task.priority }}">{{ task.priority }}</span>
                @if (task.dueDate) {
                  <span class="task__due">Due {{ task.dueDate | date: 'MMM d, y' }}</span>
                }
              </span>
            </div>
            <select
              class="input input--sm"
              [value]="task.status"
              (change)="changeStatus(task, $event)"
              [attr.aria-label]="'Status of ' + task.title"
            >
              @for (o of statuses; track o.value) {
                <option [value]="o.value">{{ o.value | taskStatus }}</option>
              }
            </select>
            @if (confirmingDelete() === task.id) {
              <span class="task__confirm">
                <button type="button" class="btn btn--danger btn--sm" (click)="remove(task)">
                  Delete
                </button>
                <button
                  type="button"
                  class="btn btn--ghost btn--sm"
                  (click)="confirmingDelete.set(null)"
                >
                  Cancel
                </button>
              </span>
            } @else {
              <button
                type="button"
                class="btn btn--icon"
                (click)="confirmingDelete.set(task.id)"
                [attr.aria-label]="'Delete ' + task.title"
                title="Delete"
              >
                ✕
              </button>
            }
          </li>
        } @empty {
          <li class="empty">
            @if (store.hasFilters()) {
              <p>No tasks match your filters.</p>
            } @else {
              <p><strong>Nothing here yet.</strong></p>
              <p class="muted">Add your first task above to get started.</p>
            }
          </li>
        }
      </ul>

      @if (store.totalPages() > 1) {
        <nav class="pager" aria-label="Pagination">
          <button
            class="btn btn--ghost"
            [disabled]="store.query().page <= 1"
            (click)="store.setPage(store.query().page - 1)"
          >
            ← Previous
          </button>
          <span class="muted">Page {{ store.query().page }} of {{ store.totalPages() }}</span>
          <button
            class="btn btn--ghost"
            [disabled]="store.query().page >= store.totalPages()"
            (click)="store.setPage(store.query().page + 1)"
          >
            Next →
          </button>
        </nav>
      }
    }
  `,
})
export class TaskList {
  protected readonly store = inject(TaskStore);
  protected readonly statuses = STATUS_OPTIONS;
  protected readonly confirmingDelete = signal<string | null>(null);

  protected changeStatus(task: Task, event: Event) {
    void this.store.update(task.id, {
      status: (event.target as HTMLSelectElement).value as TaskStatus,
    });
  }

  protected remove(task: Task) {
    this.confirmingDelete.set(null);
    void this.store.remove(task.id);
  }
}
