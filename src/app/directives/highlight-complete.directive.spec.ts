import { HighlightCompleteDirective } from './highlight-complete.directive';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

@Component({
  template: `<div [appHighlightComplete]="status">Test</div>`
})
class TestComponent {
  status = 'Pending';
}

describe('HighlightCompleteDirective', () => {
  let fixture: ComponentFixture<TestComponent>;
  let component: TestComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HighlightCompleteDirective, TestComponent]
    });

    fixture = TestBed.createComponent(TestComponent);
    component = fixture.componentInstance;
  });

  it('should apply green background when status is Complete', () => {
    component.status = 'Complete';
    fixture.detectChanges();
    const div = fixture.debugElement.query(By.css('div')).nativeElement;
    expect(div.style.backgroundColor).toBe('#d4edda');
    expect(div.style.borderLeft).toBe('4px solid #28a745');
  });

  it('should not apply green background when status is not Complete', () => {
    component.status = 'Pending';
    fixture.detectChanges();
    const div = fixture.debugElement.query(By.css('div')).nativeElement;
    expect(div.style.backgroundColor).toBe('transparent');
    expect(div.style.borderLeft).toBe('none');
  });
});
