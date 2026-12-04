import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from './api-error';
import { NewTask, Task, TaskPatch, TaskQuery, TaskStats } from './models';
import { TaskApi } from './task-api';

const DEFAULT_QUERY: TaskQuery = {
  status: '',
  priority: '',
  q: '',
  sort: 'createdAt',
  order: 'desc',
  page: 1,
  pageSize: 10,
};

/**
 * Signal-based state for the task board.
 * - Server is the source of truth; filtering/sorting/pagination happen in SQL.
 * - Edits are optimistic and roll back if the request fails.
 * - Out-of-order responses are discarded so fast typing in search never shows stale results.
 */
@Injectable({ providedIn: 'root' })
export class TaskStore {
  private readonly api = inject(TaskApi);
  private latestRequest = 0;

  private readonly state = signal({
    tasks: [] as Task[],
    total: 0,
    totalPages: 1,
    stats: null as TaskStats | null,
    loading: false,
    error: null as string | null,
  });

  readonly query = signal<TaskQuery>({ ...DEFAULT_QUERY });
  readonly tasks = computed(() => this.state().tasks);
  readonly total = computed(() => this.state().total);
  readonly totalPages = computed(() => this.state().totalPages);
  readonly stats = computed(() => this.state().stats);
  readonly loading = computed(() => this.state().loading);
  readonly error = computed(() => this.state().error);
  readonly hasFilters = computed(() => {
    const q = this.query();
    return !!(q.status || q.priority || q.q);
  });

  async load(): Promise<void> {
    const requestId = ++this.latestRequest;
    this.patchState({ loading: true, error: null });
    try {
      const [page, stats] = await Promise.all([
        firstValueFrom(this.api.list(this.query())),
        firstValueFrom(this.api.stats()),
      ]);
      if (requestId !== this.latestRequest) return; // a newer request superseded this one
      // Deleting the last item on the last page: step back a page.
      if (page.data.length === 0 && page.page > 1) {
        this.query.update((q) => ({ ...q, page: page.totalPages }));
        return this.load();
      }
      this.patchState({
        tasks: page.data,
        total: page.total,
        totalPages: page.totalPages,
        stats,
        loading: false,
      });
    } catch (err) {
      if (requestId !== this.latestRequest) return;
      this.patchState({ loading: false, error: apiErrorMessage(err, 'Could not load tasks.') });
    }
  }

  /** Changing any filter resets to page 1. */
  setQuery(patch: Partial<Omit<TaskQuery, 'page'>>): Promise<void> {
    this.query.update((q) => ({ ...q, ...patch, page: 1 }));
    return this.load();
  }

  setPage(page: number): Promise<void> {
    this.query.update((q) => ({ ...q, page }));
    return this.load();
  }

  resetFilters(): Promise<void> {
    this.query.set({ ...DEFAULT_QUERY });
    return this.load();
  }

  /** Throws so the form can show the error next to the inputs. */
  async create(task: NewTask): Promise<Task> {
    const created = await firstValueFrom(this.api.create(task));
    await this.load();
    return created;
  }

  async update(id: string, patch: TaskPatch): Promise<void> {
    const before = this.tasks();
    this.patchState({
      tasks: before.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      error: null,
    });
    try {
      const saved = await firstValueFrom(this.api.update(id, patch));
      this.patchState({ tasks: this.tasks().map((t) => (t.id === id ? saved : t)) });
      void this.refreshStats();
    } catch (err) {
      this.patchState({
        tasks: before,
        error: apiErrorMessage(err, 'Could not save your change.'),
      });
    }
  }

  toggleDone(task: Task): Promise<void> {
    return this.update(task.id, { status: task.status === 'done' ? 'todo' : 'done' });
  }

  async remove(id: string): Promise<void> {
    const before = this.tasks();
    this.patchState({ tasks: before.filter((t) => t.id !== id), error: null });
    try {
      await firstValueFrom(this.api.remove(id));
      await this.load();
    } catch (err) {
      this.patchState({ tasks: before, error: apiErrorMessage(err, 'Could not delete the task.') });
    }
  }

  dismissError(): void {
    this.patchState({ error: null });
  }

  private async refreshStats(): Promise<void> {
    try {
      const stats = await firstValueFrom(this.api.stats());
      this.patchState({ stats });
    } catch {
      /* stats are non-critical; the list is already correct */
    }
  }

  private patchState(patch: Partial<ReturnType<typeof this.state>>): void {
    this.state.update((s) => ({ ...s, ...patch }));
  }
}
