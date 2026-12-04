import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { PRIORITY_OPTIONS, STATUS_OPTIONS, TaskQuery } from '../../core/models';
import { TaskStore } from '../../core/task-store';

type SortOption = `${TaskQuery['sort']}:${TaskQuery['order']}`;

@Component({
  selector: 'app-task-filters',
  imports: [ReactiveFormsModule],
  template: `
    <div class="toolbar" role="search">
      <input
        class="input toolbar__search"
        type="search"
        placeholder="Search tasks…"
        aria-label="Search tasks"
        [formControl]="search"
      />
      <select
        class="input"
        aria-label="Filter by status"
        [value]="store.query().status"
        (change)="onStatus($event)"
      >
        <option value="">All statuses</option>
        @for (o of statuses; track o.value) {
          <option [value]="o.value">{{ o.label }}</option>
        }
      </select>
      <select
        class="input"
        aria-label="Filter by priority"
        [value]="store.query().priority"
        (change)="onPriority($event)"
      >
        <option value="">All priorities</option>
        @for (o of priorities; track o.value) {
          <option [value]="o.value">{{ o.label }}</option>
        }
      </select>
      <select class="input" aria-label="Sort tasks" [value]="sortValue()" (change)="onSort($event)">
        <option value="createdAt:desc">Newest first</option>
        <option value="createdAt:asc">Oldest first</option>
        <option value="dueDate:asc">Due date</option>
        <option value="priority:desc">Priority</option>
        <option value="title:asc">Title A–Z</option>
      </select>
      @if (store.hasFilters()) {
        <button type="button" class="btn btn--ghost" (click)="clear()">Clear</button>
      }
    </div>
  `,
})
export class TaskFilters implements OnInit {
  protected readonly store = inject(TaskStore);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly statuses = STATUS_OPTIONS;
  protected readonly priorities = PRIORITY_OPTIONS;
  protected readonly search = new FormControl(this.store.query().q ?? '', { nonNullable: true });

  ngOnInit(): void {
    // Wait for a pause in typing before hitting the API.
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((q) => void this.store.setQuery({ q: q.trim() }));
  }

  protected sortValue(): SortOption {
    const { sort, order } = this.store.query();
    return `${sort}:${order}`;
  }

  protected onStatus(e: Event) {
    void this.store.setQuery({
      status: (e.target as HTMLSelectElement).value as TaskQuery['status'],
    });
  }

  protected onPriority(e: Event) {
    void this.store.setQuery({
      priority: (e.target as HTMLSelectElement).value as TaskQuery['priority'],
    });
  }

  protected onSort(e: Event) {
    const [sort, order] = (e.target as HTMLSelectElement).value.split(':') as [
      TaskQuery['sort'],
      TaskQuery['order'],
    ];
    void this.store.setQuery({ sort, order });
  }

  protected clear() {
    this.search.setValue('', { emitEvent: false });
    void this.store.resetFilters();
  }
}
