import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';  // Import AuthService
import { User } from '../models/user.model';
import { catchError, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient, private authService: AuthService) {}

  // Method to get the list of all users
  getUsers(): Observable<User[]> {
    const token = this.authService.getAuthToken();  // Get the token from AuthService
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`  // Add the token in the Authorization header
    });

    return this.http.get<{ data: User[] }>(this.apiUrl, { headers }).pipe(
      map(response => response.data),  // Map to get the users array from the 'data' field
      catchError((error) => {
        console.error('Error fetching users:', error);
        return throwError(() => new Error('Failed to load users'));
      })
    );
  }

  getUserProfile(userId: string): Observable<User> {
    const headers = this.authHeaders();
    return this.http.get<{ success: boolean; data: User }>(`${this.apiUrl}/${userId}`, { headers })
      .pipe(map(r => r.data));
  }

  updateUserProfile(userId: string, updates: Partial<User>): Observable<User> {
    const headers = this.authHeaders();
    return this.http.put<{ success: boolean; data: User }>(`${this.apiUrl}/${userId}`, updates, { headers })
      .pipe(map(r => r.data));
  }

  updateUserAvatar(userId: string, avatar: File): Observable<{ avatarUrl: string }> {
    const formData = new FormData();
    formData.append('avatar', avatar);
    const headers = this.authHeaders();
    return this.http.patch<{ avatarUrl: string }>(`${this.apiUrl}/${userId}/avatar`, formData, { headers });
  }

  private authHeaders(): HttpHeaders {
    const token = this.authService.getAuthToken();
    return new HttpHeaders({ 'Authorization': `Bearer ${token ?? ''}` });
  }
}
