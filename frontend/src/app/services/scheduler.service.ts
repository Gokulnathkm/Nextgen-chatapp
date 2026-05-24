// scheduler.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SchedulerService {
  private apiUrl = `${environment.apiUrl}/schedule`; // Assuming a dedicated route for scheduling

  constructor(private http: HttpClient) {}

  scheduleMessage(roomId: string, content: string, sendAt: Date): Observable<any> {
    return this.http.post(`${this.apiUrl}/message`, { roomId, content, sendAt });
  }
}