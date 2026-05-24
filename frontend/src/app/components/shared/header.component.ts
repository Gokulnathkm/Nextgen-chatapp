import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Observable } from 'rxjs';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
})
export class HeaderComponent implements OnInit {
  // ✅ Authentication
  isLoggedIn: boolean = false;
  username: string | undefined;
  currentUser$: Observable<User | null>;

  // ✅ Mobile menu state
  isMobileMenuOpen: boolean = false;

  constructor(public authService: AuthService, private router: Router) {
    // Subscribe to the current user from your AuthService
    this.currentUser$ = this.authService.getCurrentUserObs();
  }

  ngOnInit(): void {
    // Listen for authentication changes
    this.authService.getAuthState().subscribe((isLoggedIn) => {
      this.isLoggedIn = isLoggedIn;
    });
  }

  // ✅ Toggle the mobile navigation drawer
  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  // ✅ Logout logic
  logout(): void {
    this.authService.logout();
    this.isLoggedIn = false;
    this.isMobileMenuOpen = false; // close menu on logout
    this.router.navigate(['/login']);
  }
}
