import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { EventService } from '../../services/event.service';
import { AuthService } from '../../services/auth.service'; // Import AuthService
import { Event } from '../../models/event.model';

@Component({
  selector: 'app-event-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './event-list.component.html',
})
export class EventListComponent implements OnInit {
  events$: Observable<Event[]>;
  isLoading$: Observable<boolean>;

  constructor(
    private eventService: EventService,
    public authService: AuthService
  ) {
    this.events$ = this.eventService.events$;
    this.isLoading$ = this.eventService.isLoading$;
  }

  ngOnInit(): void {
    // Load events on initialization
    this.loadEvents();
    // Subscribe to realtime creations/updates
    this.eventServiceSocketSubscribe();
  }

  // Method to load events
  loadEvents(): void {
    this.eventService.getEvents().subscribe({
      next: (events) => {
        console.log('Events loaded successfully:', events);
      },
      error: (err) => {
        console.error('Failed to load events:', err);
      }
    });
  }

  private eventServiceSocketSubscribe(): void {
    // Hook into websocket 'event:new' if the NotificationService or a dedicated socket is present later
    // For now, rely on EventService to push updates if it listens to sockets.
  }

  // Method to handle user response to an event
  respondToEvent(eventId: string, status: 'going' | 'not_going' | 'maybe'): void {
    this.eventService.respondToEvent(eventId, status).subscribe({
      next: () => {
        console.log('Response to event successful');
      },
      error: (err) => {
        console.error('Failed to respond to event:', err);
      }
    });
  }

  // Method to handle event deletion with better error handling
  deleteEvent(eventId: string): void {
    // Confirm deletion with the user
    if (confirm('Are you sure you want to delete this event? This cannot be undone.')) {
      this.eventService.deleteEvent(eventId).subscribe({
        next: () => {
          console.log('Event deletion successful');
          // Reload events after successful deletion
          this.loadEvents();
        },
        error: (err) => {
          // Better error handling
          if (err.status === 500) {
            console.error('Internal Server Error: Failed to delete event. Please try again later.');
          } else {
            console.error(`Error ${err.status}: Failed to delete event.`, err.message);
          }
        }
      });
    }
  }
}
