import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AddTask } from './add-task';
import { TaskService } from '../../services/task.service';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';

describe('AddTask', () => {
  let component: AddTask;
  let fixture: ComponentFixture<AddTask>;
  let service: TaskService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddTask, FormsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(AddTask);
    component = fixture.componentInstance;
    service = TestBed.inject(TaskService);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should add a task when title is provided', () => {
    const initialTotal = service.totalTasks();

    const input = fixture.debugElement.query(By.css('input')).nativeElement;
    input.value = 'Integration Test Task';
    input.dispatchEvent(new Event('input'));

    const select = fixture.debugElement.query(By.css('select')).nativeElement;
    select.value = 'Medium';
    select.dispatchEvent(new Event('change'));

    const button = fixture.debugElement.query(By.css('button')).nativeElement;
    button.click();

    fixture.detectChanges();

    expect(service.totalTasks()).toBe(initialTotal + 1);
    const message = fixture.debugElement.query(By.css('p')).nativeElement.textContent;
    expect(message).toContain('added!');
  });

  it('should show validation error for empty title', () => {
    const initialTotal = service.totalTasks();

    const button = fixture.debugElement.query(By.css('button')).nativeElement;
    button.click();

    fixture.detectChanges();

    expect(service.totalTasks()).toBe(initialTotal);
    const message = fixture.debugElement.query(By.css('p')).nativeElement.textContent;
    expect(message).toBe('Title is required!');
  });
});
