import { TestBed } from '@angular/core/testing';
import { Task } from '../../core/models';
import { TaskStore } from '../../core/task-store';
import { makeTask } from '../../core/testing';
import { AddTask } from './add-task';

describe('AddTask', () => {
  function setup(createImpl: () => Promise<Task> = async () => makeTask()) {
    const create = vi.fn(createImpl);
    TestBed.configureTestingModule({
      imports: [AddTask],
      providers: [{ provide: TaskStore, useValue: { create } }],
    });
    const fixture = TestBed.createComponent(AddTask);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const type = (selector: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input'));
    };
    const submit = async () => {
      el.querySelector('form')!.dispatchEvent(new Event('submit'));
      await new Promise((r) => setTimeout(r)); // let the async submit handler settle
      fixture.detectChanges();
    };
    return { create, el, type, submit };
  }

  it('creates a task with trimmed title, priority and due date, then resets', async () => {
    const { create, el, type, submit } = setup();

    type('[aria-label="Task title"]', '  Write README  ');
    type('[aria-label="Priority"]', 'high');
    type('[aria-label="Due date"]', '2026-12-31');
    await submit();

    expect(create).toHaveBeenCalledWith({
      title: 'Write README',
      description: '',
      priority: 'high',
      dueDate: '2026-12-31',
    });
    expect(el.querySelector<HTMLInputElement>('[aria-label="Task title"]')!.value).toBe('');
  });

  it('sends null when no due date is chosen', async () => {
    const { create, type, submit } = setup();
    type('[aria-label="Task title"]', 'No deadline');
    await submit();
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ dueDate: null }));
  });

  it('shows a validation message and does not call the API for a blank title', async () => {
    const { create, el, type, submit } = setup();
    type('[aria-label="Task title"]', '   ');
    await submit();

    expect(create).not.toHaveBeenCalled();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Give your task a title');
  });

  it('shows an error and keeps the input if creation fails', async () => {
    const { el, type, submit } = setup(() => Promise.reject(new Error('network down')));
    type('[aria-label="Task title"]', 'Will fail');
    await submit();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Could not add the task');
    expect(el.querySelector<HTMLInputElement>('[aria-label="Task title"]')!.value).toBe(
      'Will fail',
    );
  });
});
