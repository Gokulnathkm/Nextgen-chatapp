import { Component } from '@angular/core';
// ADD ReactiveFormsModule HERE
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EventService } from '../../services/event.service';
import { NotificationService } from '../../services/notification.service';
import { finalize } from 'rxjs/operators';
import { CommonModule } from '@angular/common'; // Make sure this is imported too

@Component({
  selector: 'app-event-create',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule, // Now this will be recognized
    RouterLink
  ],
  templateUrl: './event-create.component.html'
})
export class EventCreateComponent {
  eventForm: FormGroup;
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private eventService: EventService,
    private router: Router,
    private notificationService: NotificationService
  ) {
    this.eventForm = this.fb.group({
      title: ['', Validators.required],
      description: [''],
      startTime: ['', Validators.required],
      endTime: ['']
    });
  }

  onSubmit(): void {
    if (this.eventForm.invalid) {
      return;
    }

    this.isSubmitting = true;
    this.eventService.createEvent(this.eventForm.value)
      .pipe(finalize(() => this.isSubmitting = false))
      .subscribe({
        next: () => {
          this.notificationService.showSuccess('Event created successfully!');
          this.router.navigate(['/events']);
        },
        error: (err) => {
          this.notificationService.showError('Failed to create event.');
          console.error(err);
        }
      });
  }
}
