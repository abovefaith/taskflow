import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TaskList } from './task-list';
import { TaskService } from '../../services/task.service';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';

describe('TaskList', () => {
  let component: TaskList;
  let fixture: ComponentFixture<TaskList>;
  let service: TaskService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskList, FormsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskList);
    component = fixture.componentInstance;
    service = TestBed.inject(TaskService);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display all tasks initially', () => {
    const taskItems = fixture.debugElement.queryAll(By.css('.task-item'));
    expect(taskItems.length).toBe(3);
  });

  it('should display task statistics', () => {
    const stats = fixture.debugElement.queryAll(By.css('.stats p'));
    expect(stats[0].nativeElement.textContent).toContain('Total Tasks: 3');
    expect(stats[2].nativeElement.textContent).toContain('Completion: 33%');
  });

  it('should filter tasks by status', () => {
    const select = fixture.debugElement.queryAll(By.css('.filters select'))[0].nativeElement;
    select.value = 'Pending';
    select.dispatchEvent(new Event('change'));

    fixture.detectChanges();

    const taskItems = fixture.debugElement.queryAll(By.css('.task-item'));
    expect(taskItems.length).toBe(1);
    expect(taskItems[0].nativeElement.textContent).toContain('Build a Demo Project');
  });

  it('should toggle task completion when button is clicked', () => {
    const toggleButton = fixture.debugElement.query(By.css('.task-item button')).nativeElement;
    const taskSpan = fixture.debugElement.query(By.css('.task-item span')).nativeElement;

    expect(taskSpan.className).not.toContain('completed');

    toggleButton.click();
    fixture.detectChanges();

    expect(taskSpan.className).toContain('completed');
  });
});
