import { Directive, ElementRef, Input, OnChanges, inject } from '@angular/core';

@Directive({
  selector: '[appHighlightComplete]',
  standalone: true
})
export class HighlightCompleteDirective implements OnChanges {
  @Input() appHighlightComplete = '';
  private el = inject(ElementRef);

  ngOnChanges(): void {
    if (this.appHighlightComplete === 'Complete') {
      this.el.nativeElement.style.backgroundColor = '#d4edda';
      this.el.nativeElement.style.borderLeft = '4px solid #28a745';
      this.el.nativeElement.style.paddingLeft = '8px';
    } else {
      this.el.nativeElement.style.backgroundColor = 'transparent';
      this.el.nativeElement.style.borderLeft = 'none';
      this.el.nativeElement.style.paddingLeft = '0';
    }
  }
}
