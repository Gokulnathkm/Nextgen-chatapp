import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { map, switchMap, take } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router,
    private notificationService: NotificationService
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    return this.authService.getAuthState().pipe(
      take(1),
      switchMap(isLoggedIn => {
        if (!isLoggedIn) {
          this.notificationService.showWarning('You must be logged in to view this page.');
          return this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } }).then(() => false);
        }
        return this.authService.getCurrentUserObs().pipe(
          take(1),
          map(user => {
            if (user) {
              return true;
            }
            this.notificationService.showWarning('User data is not available.');
            return this.router.createUrlTree(['/login']);
          })
        );
      })
    );
  }
}
