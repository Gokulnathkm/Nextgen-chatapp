// bot.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class BotService {
  private apiUrl = `${environment.apiUrl}/bots`;

  constructor(private http: HttpClient) {}

  sendCommand(roomId: string, command: string, args: string[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/command`, { roomId, command, args });
  }

  getAvailableBots(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }
}