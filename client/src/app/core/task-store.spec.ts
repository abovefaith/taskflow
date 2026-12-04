import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TaskStore } from './task-store';
import { EMPTY_STATS, makeTask } from './testing';

describe('TaskStore', () => {
  let store: TaskStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(TaskStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** Answers the list + stats requests that load() fires. */
  async function flushLoad(tasks = [makeTask()], stats = { ...EMPTY_STATS, total: tasks.length }) {
    http
      .expectOne((r) => r.url === '/api/tasks')
      .flush({ data: tasks, page: 1, pageSize: 10, total: tasks.length, totalPages: 1 });
    http.expectOne('/api/tasks/stats').flush(stats);
    await new Promise((r) => setTimeout(r));
  }

  it('loads tasks and stats, sending only non-empty query params', async () => {
    const loading = store.setQuery({ q: 'docs', status: 'done' });
    const req = http.expectOne((r) => r.url === '/api/tasks');
    expect(req.request.params.get('q')).toBe('docs');
    expect(req.request.params.get('status')).toBe('done');
    expect(req.request.params.has('priority')).toBe(false);
    expect(req.request.params.get('page')).toBe('1');
    req.flush({
      data: [makeTask({ title: 'Docs' })],
      page: 1,
      pageSize: 10,
      total: 1,
      totalPages: 1,
    });
    http.expectOne('/api/tasks/stats').flush({ ...EMPTY_STATS, total: 1 });
    await loading;

    expect(store.tasks().map((t) => t.title)).toEqual(['Docs']);
    expect(store.stats()?.total).toBe(1);
    expect(store.hasFilters()).toBe(true);
    expect(store.loading()).toBe(false);
  });

  it('ignores responses from superseded requests', async () => {
    void store.setQuery({ q: 'a' });
    const first = http.expectOne((r) => r.params.get('q') === 'a');
    const firstStats = http.expectOne('/api/tasks/stats');

    const second = store.setQuery({ q: 'ab' });
    http
      .expectOne((r) => r.params.get('q') === 'ab')
      .flush({
        data: [makeTask({ title: 'new' })],
        page: 1,
        pageSize: 10,
        total: 1,
        totalPages: 1,
      });
    http.expectOne('/api/tasks/stats').flush(EMPTY_STATS);
    await second;

    first.flush({
      data: [makeTask({ title: 'stale' })],
      page: 1,
      pageSize: 10,
      total: 1,
      totalPages: 1,
    });
    firstStats.flush(EMPTY_STATS);
    await new Promise((r) => setTimeout(r));

    expect(store.tasks().map((t) => t.title)).toEqual(['new']);
  });

  it('toggles optimistically and keeps the server result', async () => {
    const task = makeTask();
    const loading = store.load();
    await flushLoad([task]);
    await loading;

    const toggling = store.toggleDone(task);
    expect(store.tasks()[0]!.status).toBe('done'); // instant feedback

    const req = http.expectOne(`/api/tasks/${task.id}`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: 'done' });
    req.flush({ ...task, status: 'done', completedAt: '2026-02-02T00:00:00.000Z' });
    await toggling;
    http.expectOne('/api/tasks/stats').flush(EMPTY_STATS);

    expect(store.tasks()[0]!.completedAt).toBe('2026-02-02T00:00:00.000Z');
  });

  it('rolls back and reports an error when an update fails', async () => {
    const task = makeTask();
    const loading = store.load();
    await flushLoad([task]);
    await loading;

    const toggling = store.toggleDone(task);
    http
      .expectOne(`/api/tasks/${task.id}`)
      .flush({ error: { message: 'Task not found' } }, { status: 404, statusText: 'Not Found' });
    await toggling;

    expect(store.tasks()[0]!.status).toBe('todo');
    expect(store.error()).toBe('Task not found');
  });

  it('removes optimistically and restores on failure', async () => {
    const task = makeTask();
    const loading = store.load();
    await flushLoad([task]);
    await loading;

    const removing = store.remove(task.id);
    expect(store.tasks()).toHaveLength(0);
    http.expectOne(`/api/tasks/${task.id}`).flush(null, { status: 0, statusText: 'Unknown Error' });
    await removing;

    expect(store.tasks()).toHaveLength(1);
    expect(store.error()).toMatch(/Cannot reach the server/);
  });
});
