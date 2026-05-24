// role.guard.ts
import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { User } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router,
    private notificationService: NotificationService
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {

    const expectedRoles = route.data['expectedRoles'] as Array<string>;
    const currentUser = this.authService.getCurrentUser();

    if (!currentUser || !this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return false;
    }

    const hasRequiredRole = expectedRoles.some(role => currentUser.roles.includes(role));

    if (hasRequiredRole) {
      return true;
    }

    // Role not authorized
    this.notificationService.showError('You do not have permission to access this page.');
    this.router.navigate(['/chat']); // or a dedicated 'unauthorized' page
    return false;
  }
}