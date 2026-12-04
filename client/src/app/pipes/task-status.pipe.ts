import { Pipe, PipeTransform } from '@angular/core';
import { STATUS_OPTIONS, TaskStatus } from '../core/models';

/** 'in_progress' -> 'In progress'. Unknown values pass through unchanged. */
@Pipe({ name: 'taskStatus' })
export class TaskStatusPipe implements PipeTransform {
  transform(value: TaskStatus | string): string {
    return STATUS_OPTIONS.find((o) => o.value === value)?.label ?? value;
  }
}
