import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TaskService } from '../../services/task.service';

@Component({
  selector: 'app-add-task',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="add-task">
      <h3>Add New Task</h3>
      <input [(ngModel)]="newTaskTitle" placeholder="Task Title" />
      <select [(ngModel)]="newTaskPriority">
        <option value="Low">Low</option>
        <option value="Medium">Medium</option>
        <option value="High">High</option>
      </select>
      <button (click)="addTask()">Add Task</button>
      <p [style.color]="message().includes('added!') ? 'green' : 'red'">{{ message() }}</p>
    </div>
  `,
  styles: [`
    .add-task { margin-top: 30px; padding: 20px; border-top: 2px solid #eee; }
    .add-task input, .add-task select { margin-right: 10px; padding: 5px; }
    .add-task button { padding: 5px 15px; cursor: pointer; }
  `]
})
export class AddTask {
  private taskService = inject(TaskService);
  newTaskTitle = signal('');
  newTaskPriority = signal<'Low' | 'Medium' | 'High'>('Medium');
  message = signal('');

  addTask(): void {
    if (!this.newTaskTitle().trim()) {
      this.message.set('Title is required!');
      return;
    }
    this.taskService.addTask({
      title: this.newTaskTitle(),
      status: 'Pending',
      priority: this.newTaskPriority()
    });
    this.message.set(`Task "${this.newTaskTitle()}" added!`);
    this.newTaskTitle.set('');
    this.newTaskPriority.set('Medium');
  }
}
