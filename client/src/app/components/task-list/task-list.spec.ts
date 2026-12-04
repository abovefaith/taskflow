import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Task, TaskQuery } from '../../core/models';
import { TaskStore } from '../../core/task-store';
import { makeTask } from '../../core/testing';
import { TaskList } from './task-list';

describe('TaskList', () => {
  function setup(tasks: Task[], opts: { totalPages?: number; hasFilters?: boolean } = {}) {
    const fake = {
      tasks: signal(tasks),
      loading: signal(false),
      totalPages: signal(opts.totalPages ?? 1),
      hasFilters: computed(() => opts.hasFilters ?? false),
      query: signal<TaskQuery>({ sort: 'createdAt', order: 'desc', page: 1, pageSize: 10 }),
      toggleDone: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      setPage: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [TaskList],
      providers: [{ provide: TaskStore, useValue: fake }],
    });
    const fixture = TestBed.createComponent(TaskList);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement, fake };
  }

  it('renders each task with its priority and due date', () => {
    const { el } = setup([
      makeTask({ title: 'Ship v1', priority: 'high', dueDate: '2026-03-14' }),
      makeTask({ title: 'Relax' }),
    ]);
    const items = el.querySelectorAll('.task');
    expect(items).toHaveLength(2);
    expect(items[0]!.textContent).toContain('Ship v1');
    expect(items[0]!.querySelector('.badge--high')).not.toBeNull();
    expect(items[0]!.textContent).toContain('Due Mar 14, 2026');
  });

  it('marks done and overdue tasks', () => {
    const { el } = setup([
      makeTask({ status: 'done' }),
      makeTask({ status: 'todo', dueDate: '2001-01-01' }),
    ]);
    const [done, overdue] = Array.from(el.querySelectorAll('.task'));
    expect(done!.classList).toContain('is-done');
    expect(overdue!.classList).toContain('is-overdue');
  });

  it('toggles a task via its checkbox', () => {
    const task = makeTask();
    const { el, fake } = setup([task]);
    el.querySelector<HTMLInputElement>('.task__check')!.dispatchEvent(new Event('change'));
    expect(fake.toggleDone).toHaveBeenCalledWith(task);
  });

  it('changes status from the dropdown', () => {
    const task = makeTask();
    const { el, fake } = setup([task]);
    const select = el.querySelector<HTMLSelectElement>('.task select')!;
    select.value = 'in_progress';
    select.dispatchEvent(new Event('change'));
    expect(fake.update).toHaveBeenCalledWith(task.id, { status: 'in_progress' });
  });

  it('asks for confirmation before deleting', () => {
    const task = makeTask({ title: 'Old' });
    const { el, fixture, fake } = setup([task]);

    el.querySelector<HTMLButtonElement>('[aria-label="Delete Old"]')!.click();
    fixture.detectChanges();
    expect(fake.remove).not.toHaveBeenCalled();

    el.querySelector<HTMLButtonElement>('.btn--danger')!.click();
    expect(fake.remove).toHaveBeenCalledWith(task.id);
  });

  it('shows an onboarding empty state, or a filter hint when filters are active', () => {
    expect(setup([]).el.textContent).toContain('Nothing here yet');
    TestBed.resetTestingModule();
    expect(setup([], { hasFilters: true }).el.textContent).toContain('No tasks match your filters');
  });

  it('paginates when there is more than one page', () => {
    const { el, fake } = setup([makeTask()], { totalPages: 3 });
    expect(el.querySelector('.pager')?.textContent).toContain('Page 1 of 3');
    Array.from(el.querySelectorAll<HTMLButtonElement>('.pager button'))
      .find((b) => b.textContent?.includes('Next'))!
      .click();
    expect(fake.setPage).toHaveBeenCalledWith(2);
  });
});
