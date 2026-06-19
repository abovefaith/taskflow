import { TestBed } from '@angular/core/testing';
import { TaskService } from './task.service';

describe('TaskService', () => {
  let service: TaskService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TaskService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should have initial tasks', () => {
    expect(service.totalTasks()).toBe(3);
    expect(service.completionPercentage()).toBe(33);
  });

  it('should add a task', () => {
    service.addTask({ title: 'New Task', status: 'Pending', priority: 'Low' });
    expect(service.totalTasks()).toBe(4);
    const newTask = service.tasksList().find(t => t.title === 'New Task');
    expect(newTask).toBeDefined();
    expect(newTask?.id).toBe(4);
  });

  it('should toggle task status', () => {
    const taskId = 1;
    const initialStatus = service.tasksList().find(t => t.id === taskId)?.status;
    service.toggleTaskStatus(taskId);
    const newStatus = service.tasksList().find(t => t.id === taskId)?.status;
    expect(newStatus).toBe(initialStatus === 'Complete' ? 'Pending' : 'Complete');
  });

  it('should filter tasks', () => {
    const pendingTasks = service.filterTasks('Pending', undefined);
    expect(pendingTasks.length).toBe(1);
    expect(pendingTasks[0].title).toBe('Build a Demo Project');

    const highPriorityTasks = service.filterTasks(undefined, 'High');
    expect(highPriorityTasks.length).toBe(1);
    expect(highPriorityTasks[0].title).toBe('Learn Angular Testing');
  });
});
