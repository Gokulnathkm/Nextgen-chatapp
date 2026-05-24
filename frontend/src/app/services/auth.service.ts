import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { tap, catchError, switchMap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { User } from '../models/user.model';
import { jwtDecode } from 'jwt-decode';  // Add jwt-decode to decode JWT tokens

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/auth`;
  private tokenKey = 'authToken';
  private userKey = 'currentUser';

  private authState = new BehaviorSubject<boolean>(this.isLoggedIn());
  private currentUserSubject = new BehaviorSubject<User | null>(this.getCurrentUser());

  constructor(private http: HttpClient) {}

  register(username: string, email: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, { username, email, password })
      .pipe(catchError((err) => {
        console.error('Registration error:', err);
        throw err;
      }));
  }

  login(email: string, password: string): Observable<{ token: string, user: User }> {
    return this.http.post<{ token: string, user: User }>(`${this.apiUrl}/login`, { email, password })
      .pipe(
        tap(({ token, user }) => this.setSession(token, user)),
        catchError(err => {
          console.error('Login failed:', err);
          throw err;
        })
      );
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    this.authState.next(false);
    this.currentUserSubject.next(null);
  }

  private setSession(token: string, user: User): void {
    localStorage.setItem(this.tokenKey, token);
    localStorage.setItem(this.userKey, JSON.stringify(user));
    this.authState.next(true);
    this.currentUserSubject.next(user);
  }

  isLoggedIn(): boolean {
    const token = localStorage.getItem(this.tokenKey);
    return !!token && !this.isTokenExpired(token);
  }

  getAuthToken(): string | null {
    const token = localStorage.getItem(this.tokenKey);
    if (token && this.isTokenExpired(token)) {
      this.logout(); // If the token is expired, log out
      return null;
    }
    return token;
  }

  private isTokenExpired(token: string): boolean {
    try {
      const decoded: any = jwtDecode(token); // Decode JWT token
      const expirationDate = decoded.exp * 1000; // Convert from seconds to milliseconds
      return expirationDate < Date.now(); // Check if the token has expired
    } catch (e) {
      console.error('Token decoding failed:', e);
      return true; // If decoding fails, assume the token is expired
    }
  }

  getCurrentUser(): User | null {
    const userJson = localStorage.getItem(this.userKey);
    return userJson ? JSON.parse(userJson) : null;
  }

  getCurrentUserObs(): Observable<User | null> {
    return this.currentUserSubject.asObservable();
  }

  getAuthState(): Observable<boolean> {
    return this.authState.asObservable();
  }

  // Fetch current user from API if not in localStorage
  fetchCurrentUser(): Observable<User | null> {
    const token = this.getAuthToken();
    if (!token) {
      return of(null);  // Return observable of null if no token
    }

    return this.http.get<User>(`${this.apiUrl}/me`).pipe(
      tap(user => {
        if (user) {
          this.setSession(token, user);
        }
      }),
      catchError(() => {
        this.logout();  // Logout if fetching user fails
        return of(null); // Return observable of null on error
      })
    );
  }
}
