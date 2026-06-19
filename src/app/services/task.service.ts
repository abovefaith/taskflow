import { Injectable, signal, computed } from '@angular/core';
import { Task } from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private tasks = signal<Task[]>([
    { id: 1, title: 'Learn Angular Testing', status: 'In Progress', priority: 'High' },
    { id: 2, title: 'Build a Demo Project', status: 'Pending', priority: 'Medium' },
    { id: 3, title: 'Write Documentation', status: 'Complete', priority: 'Low' },
  ]);

  readonly tasksList = this.tasks.asReadonly();

  readonly totalTasks = computed(() => this.tasks().length);
  readonly completedTasks = computed(() => this.tasks().filter(t => t.status === 'Complete').length);
  readonly completionPercentage = computed(() => {
    const total = this.totalTasks();
    return total === 0 ? 0 : Math.round((this.completedTasks() / total) * 100);
  });

  addTask(task: Omit<Task, 'id'>): void {
    const newId = this.tasks().length > 0 ? Math.max(...this.tasks().map(t => t.id)) + 1 : 1;
    this.tasks.update(current => [...current, { ...task, id: newId }]);
  }

  toggleTaskStatus(id: number): void {
    this.tasks.update(current =>
      current.map(task =>
        task.id === id
          ? { ...task, status: task.status === 'Complete' ? 'Pending' : 'Complete' }
          : task
      )
    );
  }

  filterTasks(status?: string, priority?: string): Task[] {
    return this.tasks().filter(task => {
      let match = true;
      if (status) match = match && task.status === status;
      if (priority) match = match && task.priority === priority;
      return match;
    });
  }
}
