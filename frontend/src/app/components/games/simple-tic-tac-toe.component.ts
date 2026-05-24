import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-simple-tic-tac-toe',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="relative bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-2xl shadow-2xl overflow-hidden animate-scale-in max-w-lg mx-auto mt-8">
      <!-- Animated Background Pattern -->
      <div class="absolute inset-0 opacity-10">
        <div class="absolute inset-0" style="background-image: repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,.1) 10px, rgba(255,255,255,.1) 20px);"></div>
      </div>

      <div class="relative p-6">
        <!-- Header -->
        <div class="relative text-center mb-6">
          <a routerLink="/games" class="absolute left-0 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors flex items-center gap-2">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
            <span class="hidden sm:inline text-sm font-medium">Back</span>
          </a>
          <h3 class="text-3xl font-bold text-white mb-2 flex items-center justify-center gap-2">
            <svg class="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd"/>
            </svg>
            Local Play
          </h3>
          <div class="h-1 w-20 bg-white/50 rounded-full mx-auto"></div>
        </div>

        <!-- Status Bar -->
        <div class="bg-white/95 backdrop-blur-sm rounded-xl p-4 mb-6 shadow-lg text-center">
          <div *ngIf="!gameOver">
            <p class="text-sm text-gray-600 mb-1">Current Turn</p>
            <span class="inline-flex items-center gap-2 text-2xl font-bold"
                  [ngClass]="currentPlayer === 'X' ? 'text-indigo-600' : 'text-pink-500'">
              <span class="inline-block w-3 h-3 rounded-full animate-pulse"
                    [ngClass]="currentPlayer === 'X' ? 'bg-indigo-600' : 'bg-pink-500'"></span>
              Player {{ currentPlayer }}
            </span>
          </div>

          <div *ngIf="gameOver" class="animate-bounce-in">
            <div class="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full mb-3 shadow-lg">
              <svg class="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
              </svg>
            </div>
            <p class="text-2xl font-bold text-gray-900">
              <span *ngIf="winner">{{ winner }} Wins!</span>
              <span *ngIf="!winner">It's a Draw!</span>
            </p>
          </div>
        </div>

        <!-- Tic-Tac-Toe Grid -->
        <div class="max-w-sm mx-auto mb-6">
          <div class="bg-white/10 backdrop-blur-sm rounded-2xl p-4 shadow-2xl">
            <div class="grid grid-cols-3 gap-3">
              <div *ngFor="let cell of board; let i = index"
                   (click)="makeMove(i)"
                   [ngClass]="{
                     'cursor-pointer hover:bg-white/30 hover:scale-105 active:scale-95': !cell && !gameOver,
                     'cursor-not-allowed': cell || gameOver,
                     'animate-pop': cell !== '',
                     'ring-4 ring-yellow-400 bg-white/40 shadow-[0_0_15px_rgba(250,204,21,0.6)] z-10': winningCells.includes(i)
                   }"
                   class="aspect-square bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center text-5xl sm:text-6xl font-bold transition-all duration-300 shadow-lg border-2 border-white/30 relative">
                <span [class.text-indigo-600]="cell === 'X'"
                      [class.text-pink-500]="cell === 'O'"
                      [class.animate-scale-in]="cell !== ''"
                      class="drop-shadow-lg">
                  {{ cell }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Reset Button -->
        <div *ngIf="gameOver" class="space-y-3 animate-slide-up text-center">
          <button (click)="resetGame()" 
                  class="w-full px-6 py-3 bg-white hover:bg-gray-50 text-indigo-600 font-bold rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-200 flex items-center justify-center gap-2">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
            Play Again
          </button>
        </div>
      </div>
    </div>
    
    <style>
      @keyframes scale-in { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
      @keyframes bounce-in { 0% { opacity: 0; transform: scale(0.3); } 50% { transform: scale(1.05); } 70% { transform: scale(0.9); } 100% { opacity: 1; transform: scale(1); } }
      @keyframes pop { 0% { transform: scale(0); } 50% { transform: scale(1.2); } 100% { transform: scale(1); } }
      @keyframes slide-up { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      .animate-scale-in { animation: scale-in 0.3s ease-out forwards; }
      .animate-bounce-in { animation: bounce-in 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards; }
      .animate-pop { animation: pop 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55); }
      .animate-slide-up { animation: slide-up 0.4s ease-out forwards; }
    </style>
  `
})
export class SimpleTicTacToeComponent implements OnInit {
  board: string[] = Array(9).fill('');
  currentPlayer: 'X' | 'O' = 'X';
  gameOver: boolean = false;
  winner: string | null = null;
  winningCells: number[] = [];

  ngOnInit(): void {
    this.resetGame();
  }

  makeMove(index: number): void {
    if (this.board[index] || this.gameOver) {
      return;
    }

    this.board[index] = this.currentPlayer;

    if (this.checkWinner()) {
      this.gameOver = true;
      this.winner = this.currentPlayer;
    } else if (this.board.every(cell => cell !== '')) {
      this.gameOver = true;
      this.winner = null; // Draw
    } else {
      this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
    }
  }

  checkWinner(): boolean {
    const winningCombinations = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
      [0, 4, 8], [2, 4, 6] // Diagonals
    ];

    for (const combination of winningCombinations) {
      const [a, b, c] = combination;
      if (this.board[a] && this.board[a] === this.board[b] && this.board[a] === this.board[c]) {
        this.winningCells = combination;
        return true;
      }
    }
    return false;
  }

  resetGame(): void {
    this.board = Array(9).fill('');
    this.currentPlayer = 'X';
    this.gameOver = false;
    this.winner = null;
    this.winningCells = [];
  }
}

