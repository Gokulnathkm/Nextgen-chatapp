// notification.service.ts
import { Injectable } from '@angular/core';
// Using a library like 'ngx-toastr' is highly recommended for a better UX.
// This is a simplified implementation for demonstration.
// To install: npm install ngx-toastr
// Then import ToastrModule.forRoot() in app.module.ts
import { ToastrService } from 'ngx-toastr';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  constructor(private toastr: ToastrService) {}

  showSuccess(message: string, title: string = 'Success'): void {
    this.toastr.success(message, title);
  }

  showError(message: string, title: string = 'Error'): void {
    this.toastr.error(message, title);
  }

  showInfo(message: string, title: string = 'Info'): void {
    this.toastr.info(message, title);
  }

  showWarning(message: string, title: string = 'Warning'): void {
    this.toastr.warning(message, title);
  }
}