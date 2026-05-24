// modal.component.ts
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common'; // Import CommonModule

@Component({
  selector: 'app-modal',
  standalone: true, // <-- ADD THIS
    imports: [
        CommonModule// For *ngIf, *ngFor, ngClass
    ], // <-- ADD THIS
  templateUrl: './modal.component.html',
})
export class ModalComponent {
  @Input() title = 'Modal Title';
  @Input() isOpen = false;
  @Output() closed = new EventEmitter<void>();

  closeModal(): void {
    this.isOpen = false;
    this.closed.emit();
  }
}