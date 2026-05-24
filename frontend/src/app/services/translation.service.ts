// translation.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TranslationService {
  private apiUrl = `${environment.apiUrl}/translate`; // Assuming a dedicated route for this

  constructor(private http: HttpClient) {}

  translateText(text: string, targetLanguage: string): Observable<{ translatedText: string }> {
    return this.http.post<{ translatedText: string }>(this.apiUrl, { text, targetLanguage });
  }
}