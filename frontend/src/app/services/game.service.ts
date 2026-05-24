import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment'; // Ensure this path is correct

interface Player {
  _id: string;
  username: string;
}

interface WinnerRef { _id: string; username?: string }

interface GameState {
  _id: string;
  room: string;
  gameType: string;
  players: Player[];
  currentState: {
    board: string[][];
    currentPlayer: string;
    playerX: string;
    playerO: string;
    winner?: string | WinnerRef;
    isDraw?: boolean;
  };
  status: string;
  winner?: string | WinnerRef;
}

@Injectable({
  providedIn: 'root'
})
export class GameService {
  private socket!: Socket; // Use non-null assertion, initialized in connect
  private lastJoinedGameId?: string;
  private invitationSubject = new Subject<{ from: string, gameType: string, invitationId: string, roomId: string } | null>();
  private gameStartedSubject = new Subject<string | null>();
  private gameStateSubject = new Subject<GameState | null>();
  private rematchOfferedSubject = new Subject<{ from: string, gameId: string }>();
  private rematchDeclinedSubject = new Subject<{ by: string, gameId: string }>();
  private rematchAcceptedSubject = new Subject<{ gameId: string }>();

  constructor(private authService: AuthService) {
    this.connect();
  }

  // Establish WebSocket connection
  connect(): void {
    const token = this.authService.getAuthToken();
    if (token && (!this.socket || !this.socket.connected)) {
      this.socket = io(environment.socketUrl, {
        auth: { token },
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
      });
      this.setupSocketListeners();
    }
  }

  // Disconnect WebSocket
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
    }
  }

  // Set up socket event listeners
  private setupSocketListeners(): void {
    this.socket.on('connect', () => {
      console.log('✅ Connected to game server');
      // Rejoin game room after reconnect if needed
      if (this.lastJoinedGameId) {
        this.socket.emit('game:join', this.lastJoinedGameId);
      }
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Disconnected from game server');
    });

    this.socket.on('game:invitation', (data: { from: string, gameType: string, invitationId: string, roomId: string }) => {
      console.log('Received invitation update:', data);
      this.invitationSubject.next(data);
    });

    this.socket.on('game:started', (game: any) => {
      console.log('Game started with ID:', game._id);
      this.gameStartedSubject.next(game._id);
    });

    this.socket.on('game:state', (state: GameState) => {
      console.log('Game state updated:', state);
      this.gameStateSubject.next(state);
    });

    this.socket.on('game:error', (error: { message: string }) => {
      console.error('Game error:', error.message);
    });

    this.socket.on('game:rematchOffered', (payload: { from: string, gameId: string }) => {
      this.rematchOfferedSubject.next(payload);
    });
    this.socket.on('game:rematchDeclined', (payload: { by: string, gameId: string }) => {
      this.rematchDeclinedSubject.next(payload);
    });
    this.socket.on('game:rematchAccepted', (payload: { gameId: string }) => {
      this.rematchAcceptedSubject.next(payload);
    });
  }

  // Observable for invitation updates
  getInvitationUpdates(): Observable<{ from: string, gameType: string, invitationId: string, roomId: string } | null> {
    return this.invitationSubject.asObservable();
  }

  // Observable for game started updates
  getGameStartedUpdates(): Observable<string | null> {
    return this.gameStartedSubject.asObservable();
  }

  // Observable for game state updates
  getGameStateUpdates(): Observable<GameState | null> {
    return this.gameStateSubject.asObservable();
  }

  // Rematch streams
  onRematchOffered(): Observable<{ from: string, gameId: string }> { return this.rematchOfferedSubject.asObservable(); }
  onRematchDeclined(): Observable<{ by: string, gameId: string }> { return this.rematchDeclinedSubject.asObservable(); }
  onRematchAccepted(): Observable<{ gameId: string }> { return this.rematchAcceptedSubject.asObservable(); }

  // Send a game invitation
  sendGameInvitation(targetUserId: string, gameType: string, roomId: string, invitationId: string): void {
    if (this.socket && this.authService.getCurrentUser()?._id) {
      const invitationData = {
        targetUserId,
        gameType,
        invitationId,
        from: this.authService.getCurrentUser()?._id,
        roomId
      };
      this.socket.emit('game:invitation', invitationData, (response: any) => {
        if (response && response.error) {
          console.error('Invitation error:', response.error);
        } else {
          console.log(`Invitation sent with ID: ${invitationId}`);
        }
      });
    } else {
      console.error('Socket not connected or no current user');
    }
  }

  // Accept a game invitation
  acceptInvitation(invitationId: string, roomId: string): void {
    if (this.socket && this.socket.connected) {
  console.log('Emitting game:accept...');
  this.socket.emit('game:accept', { invitationId, roomId }, (response: any) => {
    console.log('Callback triggered.');
    if (response && response.error) {
      console.error('Accept invitation error:', response.error);
    } else {
      console.log(`Accepted invitation with ID: ${invitationId}`);
    }
  });
} else {
  console.warn('Socket not connected or undefined.');
  }
  }

  // Join a chat room (to receive game events)
  joinRoom(roomId: string): void {
    if (this.socket) {
      this.socket.emit('chat:joinRoom', roomId, (response: any) => {
        if (response && response.error) {
          console.error('Join room error:', response.error);
        } else {
          console.log(`Joined room: ${roomId}`);
        }
      });
    }
  }

  // Leave a chat room
  leaveRoom(roomId: string): void {
    if (this.socket) {
      this.socket.emit('chat:leaveRoom', roomId, (response: any) => {
        if (response && response.error) {
          console.error('Leave room error:', response.error);
        } else {
          console.log(`Left room: ${roomId}`);
        }
      });
    }
  }

  // Join a game room (e.g., for real-time updates)
  joinGame(gameId: string): void {
    if (this.socket) {
      this.lastJoinedGameId = gameId;
      this.socket.emit('game:join', gameId, (response: any) => {
        if (response && response.error) {
          console.error('Join game error:', response.error);
        } else {
          console.log(`Joined game room: game-${gameId}`);
        }
      });
    }
  }

  // Make a move in a game
  makeMove(gameId: string, moveData: any): void {
    if (this.socket) {
      this.socket.emit('game:makeMove', { gameId, moveData }, (response: any) => {
        if (response && response.error) {
          console.error('Move error:', response.error);
        }
      });
    }
  }

  // Rematch actions
  requestRematch(gameId: string): void {
    if (this.socket) {
      this.socket.emit('game:rematchRequest', { gameId });
    }
  }

  respondRematch(gameId: string, accept: boolean): void {
    if (this.socket) {
      this.socket.emit('game:rematchRespond', { gameId, accept });
    }
  }

  // Leave a game room
  leaveGame(gameId: string): void {
    if (this.socket) {
      this.socket.emit('game:leave', gameId, () => {
        console.log(`Left game room: game-${gameId}`);
      });
    }
  }

  // Get current game state via HTTP request
  getGameState(gameId: string): Observable<any> {
    return new Observable(observer => {
      // Make HTTP request to get game state
      fetch(`${environment.apiUrl}/games/${gameId}`, {
        headers: {
          'Authorization': `Bearer ${this.authService.getAuthToken()}`,
          'Content-Type': 'application/json'
        }
      })
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then(data => {
        observer.next(data);
        observer.complete();
      })
      .catch(error => {
        observer.error(error);
      });
    });
  }

  // Get game history via HTTP request
  getGameHistory(page: number = 1, limit: number = 20): Observable<any> {
    return new Observable(observer => {
      fetch(`${environment.apiUrl}/games?page=${page}&limit=${limit}`, {
        headers: {
          'Authorization': `Bearer ${this.authService.getAuthToken()}`,
          'Content-Type': 'application/json'
        }
      })
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then(data => {
        observer.next(data);
        observer.complete();
      })
      .catch(error => {
        observer.error(error);
      });
    });
  }

  // End a game (e.g., by creator)
  endGame(gameId: string): void {
    if (this.socket) {
      this.socket.emit('game:end', gameId, (response: any) => {
        if (response && response.error) {
          console.error('End game error:', response.error);
        } else {
          console.log(`Ended game: ${gameId}`);
        }
      });
    }
  }
}
