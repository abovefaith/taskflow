import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TaskStatus } from '../core/models';
import { HighlightCompleteDirective, todayIso } from './highlight-complete.directive';

@Component({
  imports: [HighlightCompleteDirective],
  template: `<div [appHighlightComplete]="status()" [dueDate]="due()">Test</div>`,
})
class Host {
  status = signal<TaskStatus>('todo');
  due = signal<string | null>(null);
}

describe('HighlightCompleteDirective', () => {
  function setup(status: TaskStatus, due: string | null = null) {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.status.set(status);
    fixture.componentInstance.due.set(due);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('div')!;
  }

  it('adds is-done for completed tasks', () => {
    expect(setup('done').classList).toContain('is-done');
    expect(setup('todo').classList).not.toContain('is-done');
  });

  it('flags open tasks past their due date as overdue', () => {
    expect(setup('todo', '2000-01-01').classList).toContain('is-overdue');
    expect(setup('in_progress', todayIso()).classList).not.toContain('is-overdue');
    expect(setup('done', '2000-01-01').classList).not.toContain('is-overdue');
  });

  it('formats today in local time', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});
