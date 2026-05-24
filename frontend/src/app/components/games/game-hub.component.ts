import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { GameService } from '../../services/game.service';
import { ImageUrlPipe } from '../../pipes/image-url-pipe';

@Component({
  selector: 'app-game-hub',
  standalone: true,
  imports: [CommonModule, RouterLink, ImageUrlPipe],
  templateUrl: './game-hub.component.html',
})
export class GameHubComponent implements OnInit {
  gameHistory: any[] = [];
  isLoadingHistory: boolean = true;
  currentPage: number = 1;
  totalPages: number = 1;

  constructor(private gameService: GameService) {}

  ngOnInit(): void {
    this.loadGameHistory();
  }

  loadGameHistory(page: number = 1): void {
    this.isLoadingHistory = true;
    this.gameService.getGameHistory(page, 10).subscribe({
      next: (response: any) => {
        this.gameHistory = response.games || [];
        this.currentPage = response.page || 1;
        this.totalPages = response.pages || 1;
        this.isLoadingHistory = false;
      },
      error: (err) => {
        console.error('Failed to load game history:', err);
        this.isLoadingHistory = false;
      }
    });
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.loadGameHistory(this.currentPage + 1);
    }
  }

  prevPage(): void {
    if (this.currentPage > 1) {
      this.loadGameHistory(this.currentPage - 1);
    }
  }
}
