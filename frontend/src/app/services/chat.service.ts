import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, Subject } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { Room } from '../models/room.model';
import { Message } from '../models/message.model';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private socket!: Socket;
  private apiUrl = `${environment.apiUrl}/chat`;

  private roomsSubject = new BehaviorSubject<Room[]>([]);
  public rooms$ = this.roomsSubject.asObservable();

  private selectedRoomMessagesSubject = new BehaviorSubject<Message[]>([]);
  public selectedRoomMessages$ = this.selectedRoomMessagesSubject.asObservable();

  private newMessageSubject = new Subject<Message>();
  private typingUsersSubject = new Subject<{ roomId: string, username: string, isTyping: boolean }>();
  private socketReadySubject = new Subject<Socket>();

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  /**
   * Establish a WebSocket connection if not already connected
   */
  connect(): void {
    const token = this.authService.getAuthToken();
    if (token && (!this.socket || !this.socket.connected)) {
      this.socket = io(environment.socketUrl, {
        auth: { token },
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 2000
      });

      this.setupSocketListeners();
    } else {
      console.warn('Token missing or socket already connected.');
    }
  }

  /**
   * Disconnect from the WebSocket server
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      console.log('🔌 Disconnected from chat server');
    }
  }

  /**
   * Set up listeners for socket events
   */
  private setupSocketListeners(): void {
    this.socket.on('connect', () => {
      console.log('✅ Connected to chat server');
      this.socketReadySubject.next(this.socket);
    });

    this.socket.on('connect_error', (err) => {
      console.error('❌ WebSocket error:', err);
    });

    this.socket.on('disconnect', () => {
      console.log('🔌 Disconnected from chat server');
    });

    this.socket.on('chat:message', (message: Message) => {
      this.newMessageSubject.next(message);  // Push the new message to the observable
    });

    this.socket.on('chat:typing', (data: { roomId: string, username: string, isTyping: boolean }) => {
      this.typingUsersSubject.next(data);  // Push typing data to the observable
    });
  }

  // ** HTTP Methods **

  /**
   * Load the list of rooms
   */
  loadRooms(): Observable<Room[]> {
    return this.http.get<Room[]>(`${this.apiUrl}/rooms`, { headers: this.getAuthHeaders() })
      .pipe(
        tap((rooms) => this.roomsSubject.next(rooms)),  // Update the rooms observable with the new data
        catchError((err) => {
          console.error('Failed to load rooms:', err);
          return new Observable<Room[]>();  // Return an empty observable in case of error
        })
      );
  }

  /**
   * Load messages for a selected room
   */
  loadMessagesForRoom(roomId: string): void {
    this.http.get<Message[]>(`${this.apiUrl}/rooms/${roomId}/messages`, { headers: this.getAuthHeaders() })
      .pipe(
        tap(messages => this.selectedRoomMessagesSubject.next(messages)),  // Update selected room messages
        catchError(err => {
          console.error('Failed to load messages:', err);
          return [];
        })
      )
      .subscribe();
  }

  /**
   * Create a new private room for chat
   */
  createPrivateRoom(otherUserId: string): Observable<Room> {
    return this.http.post<Room>(
      `${this.apiUrl}/rooms`,
      { members: [otherUserId], isPrivate: true },
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap((newRoom) => {
        const currentRooms = this.roomsSubject.getValue();
        if (!currentRooms.some(room => room._id === newRoom._id)) {
          this.roomsSubject.next([...currentRooms, newRoom]);
        }
      }),
      catchError((err) => {
        console.error('Failed to create private room:', err);
        throw err;
      })
    );
  }

  // ** WebSocket Methods **

  /**
   * Join a room via WebSocket
   */
  joinRoom(roomId: string): void {
    this.socket?.emit('chat:joinRoom', roomId);
  }

  /**
   * Leave a room via WebSocket
   */
  leaveRoom(roomId: string): void {
    this.socket?.emit('chat:leaveRoom', roomId);
  }

  /**
   * Send a message to a room via WebSocket
   */
  sendMessage(roomId: string, content: string): void {
    this.socket?.emit('chat:sendMessage', {
      roomId,
      content,
      contentType: 'text'
    });
  }

  /**
   * Notify WebSocket server about typing status in a room
   */
  sendTypingStatus(roomId: string, isTyping: boolean): void {
    this.socket?.emit('chat:typing', { roomId, isTyping });
  }

  // ** Observables **

  /**
   * Observable to get new messages from the socket
   */
  getMessages(): Observable<Message> {
    return this.newMessageSubject.asObservable();
  }

  /**
   * Observable to get typing users' status
   */
  getTypingUsers(): Observable<{ roomId: string, username: string, isTyping: boolean }> {
    return this.typingUsersSubject.asObservable();
  }

  /**
   * Helper function to get Authorization headers for API requests
   */
  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getAuthToken();
    return new HttpHeaders({
      Authorization: `Bearer ${token ?? ''}`
    });
  }

  /**
   * Get the socket instance for other services
   */
  getSocket(): Socket {
    return this.socket;
  }

  /**
   * Observable to know when socket is ready
   */
  getSocketReady(): Observable<Socket> {
    return this.socketReadySubject.asObservable();
  }
}
