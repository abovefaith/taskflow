import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'taskStatus',
  standalone: true
})
export class TaskStatusPipe implements PipeTransform {
  transform(value: string): string {
    const emojis: Record<string, string> = {
      'Pending': '⏳',
      'In Progress': '🔄',
      'Complete': '✅'
    };
    return `${emojis[value] || ''} ${value}`;
  }
}
