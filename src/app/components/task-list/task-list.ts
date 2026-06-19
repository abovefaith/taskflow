import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService } from '../../services/task.service';
import { FormsModule } from '@angular/forms';
import { AddTask } from '../add-task/add-task';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, FormsModule, AddTask],
  template: `
    <div class="task-dashboard">
      <h2>Task Dashboard</h2>

      <div class="stats">
        <p>Total Tasks: {{ taskService.totalTasks() }}</p>
        <p>Completed: {{ taskService.completedTasks() }}</p>
        <p>Completion: {{ taskService.completionPercentage() }}%</p>
      </div>

      <div class="filters">
        <label>Status:
          <select [(ngModel)]="statusFilter">
            <option value="">All</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Complete">Complete</option>
          </select>
        </label>
        <label>Priority:
          <select [(ngModel)]="priorityFilter">
            <option value="">All</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
        </label>
      </div>

      <div class="task-list">
        @for (task of filteredTasks(); track task.id) {
          <div class="task-item" [attr.data-testid]="'task-item-' + task.id">
            <span [class.completed]="task.status === 'Complete'">
              {{ task.title }} ({{ task.status }}) - Priority: {{ task.priority }}
            </span>
            <button (click)="taskService.toggleTaskStatus(task.id)">
              Toggle Complete
            </button>
          </div>
        } @empty {
          <p>No tasks match the selected filters.</p>
        }
      </div>

      <app-add-task />
    </div>
  `,
  styles: [`
    .task-dashboard { font-family: sans-serif; padding: 20px; }
    .stats { display: flex; gap: 20px; background: #f0f0f0; padding: 10px; border-radius: 8px; margin-bottom: 20px; }
    .filters { display: flex; gap: 20px; margin-bottom: 20px; }
    .task-item { display: flex; justify-content: space-between; align-items: center; padding: 10px; border-bottom: 1px solid #eee; }
    .completed { text-decoration: line-through; color: #888; }
    button { margin-left: 10px; }
  `]
})
export class TaskList {
  taskService = inject(TaskService);
  statusFilter = signal('');
  priorityFilter = signal('');

  filteredTasks = computed(() => {
    return this.taskService.filterTasks(this.statusFilter(), this.priorityFilter());
  });
}
