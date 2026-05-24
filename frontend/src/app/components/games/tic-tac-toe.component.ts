import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../../services/game.service';
import { AuthService } from '../../services/auth.service';
import { Subscription } from 'rxjs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

interface Player {
  _id: string;
  username: string;
}

type WinnerRef = string | { _id: string; username?: string };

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
    winner?: WinnerRef;
    isDraw?: boolean;
  };
  status: string;
  winner?: WinnerRef;
}

@Component({
  selector: 'app-tic-tac-toe',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './tic-tac-toe.component.html',
})
export class TicTacToeComponent implements OnInit, OnDestroy {
  gameState: GameState | null = null;
  currentUserId: string | undefined;
  private gameSubscription: Subscription;
  private routeSubscription?: Subscription;
  private rematchSubs: Subscription[] = [];
  isLoading: boolean = true;
  isWaiting: boolean = false;
  rematchOfferReceived: boolean = false;
  rematchPending: boolean = false;
  winningCells: number[] = [];

  // Flattened board for easier rendering
  get flattenedBoard(): string[] {
    if (!this.gameState || !this.gameState.currentState || !this.gameState.currentState.board) {
      return Array(9).fill('');
    }
    return this.gameState.currentState.board.flat();
  }

  constructor(
    private gameService: GameService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.currentUserId = this.authService.getCurrentUser()?._id;
    this.gameSubscription = this.gameService.getGameStateUpdates().subscribe(state => {
      console.log('Game state update received:', state);
      if (state && state.currentState) {
        console.log('Current state:', state.currentState);
        console.log('Board:', state.currentState.board);
        console.log('Flattened board:', this.flattenedBoard);
      }
      this.gameState = state;
      this.isLoading = false;
      // Only show waiting if there's no state or if status is 'pending'
      this.isWaiting = !state || state.status === 'pending';
      if (state && state.status === 'finished' && !state.currentState.isDraw) {
        this.calculateWinningCells(this.flattenedBoard);
      }
      if (state && state.status === 'active') {
        // reset rematch indicators when a new game begins
        this.rematchOfferReceived = false;
        this.rematchPending = false;
        this.winningCells = [];
      }
    });
    // Rematch events
    this.rematchSubs.push(
      this.gameService.onRematchOffered().subscribe(({ from }) => {
        if (from !== this.currentUserId) {
          this.rematchOfferReceived = true;
          this.rematchPending = false;
        }
      }),
      this.gameService.onRematchDeclined().subscribe(() => {
        this.rematchPending = false;
        this.rematchOfferReceived = false;
        // Optional: navigate back to games on decline
        this.router.navigate(['/games']);
      }),
      this.gameService.onRematchAccepted().subscribe(({ gameId }) => {
        this.rematchPending = false;
        this.rematchOfferReceived = false;
        // Join the new game
        this.router.navigate(['/games/tic-tac-toe', gameId]);
      })
    );
  }

  ngOnInit(): void {
    // Ensure game service is connected
    this.gameService.connect();

    this.routeSubscription = this.route.paramMap.subscribe(params => {
      const gameId = params.get('gameId');
      if (gameId) {
        this.isLoading = true;
        this.gameService.joinGame(gameId);
        // Also request the current game state
        this.gameService.getGameState(gameId).subscribe({
          next: (gameState) => {
            if (gameState) {
              this.gameState = gameState;
              this.isLoading = false;
              this.isWaiting = false;
            }
          },
          error: (err) => {
            console.error('Failed to load game state:', err);
            this.isLoading = false;
          }
        });
      } else {
        this.isLoading = false;
        this.router.navigate(['/games']); // Redirect if no gameId
      }
    });
  }

  ngOnDestroy(): void {
    if (this.gameSubscription) {
      this.gameSubscription.unsubscribe();
    }
    if (this.routeSubscription) {
      this.routeSubscription.unsubscribe();
    }
    this.rematchSubs.forEach(s => s.unsubscribe());
    // Don't disconnect the game service here as it might be used by other components
  }

  makeMove(row: number, col: number): void {
    console.log('makeMove called:', { row, col, gameState: this.gameState });
    if (this.canMakeMove(row, col) && this.gameState) {
      console.log('Making move:', { gameId: this.gameState._id, move: { row, col } });
      this.gameService.makeMove(this.gameState._id, { row, col });
    } else {
      console.log('Cannot make move:', { canMakeMove: this.canMakeMove(row, col), hasGameState: !!this.gameState });
    }
  }

  makeMoveByIndex(index: number): void {
    const row = Math.floor(index / 3);
    const col = index % 3;
    this.makeMove(row, col);
  }

  canMakeMove(row: number, col: number): boolean {
    if (!this.gameState || !this.gameState.currentState || !this.gameState.currentState.board) return false;
    const cell = this.gameState.currentState.board[row]?.[col];
    return cell === '' || cell === null || cell === undefined;
  }

  canMakeMoveByIndex(index: number): boolean {
    const row = Math.floor(index / 3);
    const col = index % 3;
    return this.canMakeMove(row, col);
  }

  calculateWinningCells(board: string[]): void {
    const winningCombinations = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
      [0, 4, 8], [2, 4, 6] // Diagonals
    ];

    for (const combination of winningCombinations) {
      const [a, b, c] = combination;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        this.winningCells = combination;
        break;
      }
    }
  }

  get winningMessage(): string {
    if (this.gameState && this.gameState.status === 'finished') {
      if (this.gameState.currentState.isDraw) return "It's a draw!";
      const winnerId = typeof this.gameState.winner === 'string' ? this.gameState.winner : this.gameState.winner?._id;
      const winner = this.gameState.players.find((player: Player) => player._id === winnerId);
      const username = (typeof this.gameState.winner === 'object' && this.gameState.winner?.username)
        ? this.gameState.winner.username
        : winner?.username;
      return username ? `${username} wins!` : 'Game Over!';
    }
    return '';
  }

  requestRematch(): void {
    if (this.gameState) {
      this.rematchPending = true;
      this.rematchOfferReceived = false;
      this.gameService.requestRematch(this.gameState._id);
    }
  }

  respondRematch(accept: boolean): void {
    if (this.gameState) {
      this.rematchOfferReceived = false;
      this.rematchPending = false;
      this.gameService.respondRematch(this.gameState._id, accept);
      if (!accept) {
        this.router.navigate(['/games']);
      }
    }
  }
}
