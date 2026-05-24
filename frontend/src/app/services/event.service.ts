// event.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap, finalize } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Event } from '../models/event.model';
import { NotificationService } from './notification.service';
import { io, Socket } from 'socket.io-client';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class EventService {
  private apiUrl = `${environment.apiUrl}/events`;
  private socket!: Socket;

  private eventsSubject = new BehaviorSubject<Event[]>([]);
  public events$ = this.eventsSubject.asObservable();

  private isLoadingSubject = new BehaviorSubject<boolean>(false);
  public isLoading$ = this.isLoadingSubject.asObservable();

  constructor(private http: HttpClient, private notificationService: NotificationService, private authService: AuthService) {
    this.connectSocket();
  }

  getEvents(): Observable<Event[]> {
    this.isLoadingSubject.next(true);
    return this.http.get<Event[]>(this.apiUrl).pipe(
      tap(events => this.eventsSubject.next(events)),
      finalize(() => this.isLoadingSubject.next(false))
    );
  }

  createEvent(eventData: Partial<Event>): Observable<Event> {
    return this.http.post<Event>(this.apiUrl, eventData).pipe(
      tap(newEvent => {
        const current = this.eventsSubject.getValue();
        // Avoid duplicates; ensure newest at top
        const updated = [newEvent, ...current.filter(e => e._id !== newEvent._id)];
        this.eventsSubject.next(updated);
      })
    );
  }

  respondToEvent(eventId: string, status: string): Observable<Event> {
      return this.http.post<Event>(`${this.apiUrl}/${eventId}/respond`, { status }).pipe(
          tap(updatedEvent => this.updateLocalEvent(updatedEvent))
      );
  }

  deleteEvent(eventId: string): Observable<any> {
      return this.http.delete(`${this.apiUrl}/${eventId}`).pipe(
          tap(() => {
              const filteredEvents = this.eventsSubject.getValue().filter(e => e._id !== eventId);
              this.eventsSubject.next(filteredEvents);
              this.notificationService.showSuccess('Event deleted.');
          })
      );
  }

  private updateLocalEvent(updatedEvent: Event): void {
      const events = this.eventsSubject.getValue();
      const index = events.findIndex(e => e._id === updatedEvent._id);
      if (index !== -1) {
          events[index] = updatedEvent;
          this.eventsSubject.next([...events]);
      }
  }

  private connectSocket(): void {
    const token = this.authService.getAuthToken();
    if (token && (!this.socket || !this.socket.connected)) {
      this.socket = io(environment.socketUrl, { auth: { token }, transports: ['websocket'] });
      this.socket.on('event:new', (evt: Event) => {
        const current = this.eventsSubject.getValue();
        const updated = [evt, ...current.filter(e => e._id !== evt._id)];
        this.eventsSubject.next(updated);
      });
      this.socket.on('event:updated', (evt: Event) => {
        const events = this.eventsSubject.getValue();
        const idx = events.findIndex(e => e._id === evt._id);
        if (idx > -1) { events[idx] = evt; this.eventsSubject.next([...events]); }
      });
      this.socket.on('event:deleted', (eventId: string) => {
        const filtered = this.eventsSubject.getValue().filter(e => e._id !== eventId);
        this.eventsSubject.next(filtered);
      });
      this.socket.on('event:participantUpdate', (evt: Event) => {
        const events = this.eventsSubject.getValue();
        const idx = events.findIndex(e => e._id === evt._id);
        if (idx > -1) { events[idx] = evt; this.eventsSubject.next([...events]); }
      });
    }
  }
}
