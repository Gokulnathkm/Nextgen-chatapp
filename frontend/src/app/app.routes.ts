import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';
import { LoginComponent } from './components/auth/login.component';
import { RegisterComponent } from './components/auth/register.component';
import { ChatWindowComponent } from './components/chat/chat-window.component';
import { ProfileComponent } from './components/user-profile/profile.component';
import { EventListComponent } from './components/event/event-list.component';
import { EventCreateComponent } from './components/event/event-create.component';
import { TicTacToeComponent } from './components/games/tic-tac-toe.component';
import { SimpleTicTacToeComponent } from './components/games/simple-tic-tac-toe.component';
import { GameHubComponent } from './components/games/game-hub.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  {
    path: 'chat',
    component: ChatWindowComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'profile/:userId',
    component: ProfileComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'events',
    component: EventListComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'events/create',
    component: EventCreateComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'games',
    component: GameHubComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'games/tic-tac-toe/local',
    component: SimpleTicTacToeComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'games/tic-tac-toe/:gameId',
    component: TicTacToeComponent,
    canActivate: [AuthGuard],
  },
  // Keep legacy route for backward compatibility
  {
    path: 'tic-tac-toe/:gameId',
    redirectTo: 'games/tic-tac-toe/:gameId',
    pathMatch: 'full'
  },
  { path: '', redirectTo: '/chat', pathMatch: 'full' },
  { path: '**', redirectTo: '/chat' },
];
