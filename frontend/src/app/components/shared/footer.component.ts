// footer.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common'; // Import CommonModule

@Component({
  selector: 'app-footer',
  standalone: true, // <-- ADD THIS
    imports: [
        CommonModule // For *ngIf, *ngFor, ngClass
    ], // <-- ADD THIS
  templateUrl: './footer.component.html',
})
export class FooterComponent {
  currentYear = new Date().getFullYear();
}