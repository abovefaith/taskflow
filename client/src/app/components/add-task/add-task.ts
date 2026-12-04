import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { apiErrorMessage } from '../../core/api-error';
import { PRIORITY_OPTIONS, TaskPriority } from '../../core/models';
import { TaskStore } from '../../core/task-store';

@Component({
  selector: 'app-add-task',
  imports: [ReactiveFormsModule],
  template: `
    <form class="card add-task" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="add-task__row">
        <input
          class="input add-task__title"
          formControlName="title"
          placeholder="What needs to be done?"
          aria-label="Task title"
          maxlength="200"
          [attr.aria-invalid]="showTitleError()"
        />
        <select class="input" formControlName="priority" aria-label="Priority">
          @for (o of priorities; track o.value) {
            <option [value]="o.value">{{ o.label }} priority</option>
          }
        </select>
        <input class="input" type="date" formControlName="dueDate" aria-label="Due date" />
        <button class="btn btn--primary" type="submit" [disabled]="saving()">
          {{ saving() ? 'Adding…' : 'Add task' }}
        </button>
      </div>
      <textarea
        class="input add-task__desc"
        formControlName="description"
        rows="2"
        placeholder="Notes (optional)"
        aria-label="Description"
      ></textarea>
      @if (showTitleError()) {
        <p class="form-error" role="alert">Give your task a title.</p>
      }
      @if (error()) {
        <p class="form-error" role="alert">{{ error() }}</p>
      }
    </form>
  `,
})
export class AddTask {
  private readonly store = inject(TaskStore);
  protected readonly priorities = PRIORITY_OPTIONS;
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly submitted = signal(false);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200), Validators.pattern(/\S/)]],
    description: ['', Validators.maxLength(5000)],
    priority: ['medium' as TaskPriority],
    dueDate: [''],
  });

  protected showTitleError(): boolean {
    return this.submitted() && this.form.controls.title.invalid;
  }

  async submit(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);
    if (this.form.invalid) return;

    const { title, description, priority, dueDate } = this.form.getRawValue();
    this.saving.set(true);
    try {
      await this.store.create({
        title: title.trim(),
        description,
        priority,
        dueDate: dueDate || null,
      });
      this.form.reset();
      this.submitted.set(false);
    } catch (err) {
      this.error.set(apiErrorMessage(err, 'Could not add the task.'));
    } finally {
      this.saving.set(false);
    }
  }
}
