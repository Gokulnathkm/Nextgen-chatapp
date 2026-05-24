import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  ChangeDetectorRef
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
  FormsModule
} from '@angular/forms';
import { Subscription, Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ChatService } from '../../services/chat.service';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { User } from '../../models/user.model';
import { Message } from '../../models/message.model';
import { Room } from '../../models/room.model';
import { GameService } from '../../services/game.service';
import { CallService, CallState } from '../../services/call.service';
import { ImageUrlPipe } from '../../pipes/image-url-pipe';
import { FilterCurrentUserPipe } from '../../pipes/filter-current-user.pipe';
import { MessageComponent } from './message.component';
import { MediaUploaderComponent } from './media-uploader.component';
import { ModalComponent } from '../shared/modal.component';
import { CallModalVideoComponent } from './call-modal-video.component';

type Member = User | string;

@Component({
  selector: 'app-chat-window',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MessageComponent,
    MediaUploaderComponent,
    ModalComponent,
    CallModalVideoComponent,
    ImageUrlPipe,
    FilterCurrentUserPipe
  ],
  templateUrl: './chat-window.component.html',
})
export class ChatWindowComponent implements OnInit, OnDestroy {
  @ViewChild('messageContainer') private messageContainer!: ElementRef;

  // 🔹 Sidebar toggle state
  isSidebarOpen: boolean = false;

  // 🔹 Chat data
  rooms$: Observable<Room[]>;
  selectedRoom: Room | null = null;
  messages: Message[] = [];
  messageForm: FormGroup;
  currentUser: User | null;
  typingUsers: { username: string }[] = [];
  private typingTimeout: any;

  // 🔹 UI states
  isNewChatModalOpen = false;
  isLoadingUsers = false;
  allUsers: User[] = [];
  filteredUsers: User[] = [];
  searchTerm = '';

  // 🔹 Game invitations
  incomingInvitation: { from: string, gameType: string, invitationId: string, roomId: string } | null = null;
  pendingInvitation: { targetUserId: string, gameType: string, invitationId: string } | null = null;

  // 🔹 Call state
  callState: CallState = {
    isInCall: false,
    callType: null,
    isIncoming: false,
    isOutgoing: false
  };

  private subscriptions = new Subscription();

  constructor(
    private chatService: ChatService,
    private authService: AuthService,
    private fb: FormBuilder,
    private userService: UserService,
    private gameService: GameService,
    private callService: CallService,
    private cdRef: ChangeDetectorRef,
    private router: Router
  ) {
    this.rooms$ = this.chatService.rooms$;
    this.currentUser = this.authService.getCurrentUser();
    this.messageForm = this.fb.group({
      content: ['', Validators.required]
    });
  }

  // 🔹 Lifecycle Hooks
  ngOnInit(): void {
    this.chatService.connect();
    this.gameService.connect();

    // Initialize call service with user ID first
    this.callService.setCurrentUserId(this.currentUser!._id);

    // Wait for socket to be ready, then set it for call service
    this.subscriptions.add(
      this.chatService.getSocketReady().subscribe(socket => {
        console.log('Socket ready, setting up call service');
        this.callService.setSocket(socket);
        // Test socket connection
        setTimeout(() => {
          this.callService.testSocketConnection();
          this.callService.debugConnectionStatus();
        }, 1000);
      })
    );

    this.chatService.loadRooms().subscribe({
      next: rooms => console.log('Loaded rooms:', rooms),
      error: err => console.error('Failed to load rooms:', err)
    });

    this.loadAllUsers();

    // Listen for new messages
    this.subscriptions.add(
      this.chatService.getMessages().subscribe({
        next: message => {
          if (message.room === this.selectedRoom?._id) {
            if (!this.messages.some(m => m._id === message._id)) {
              this.messages.push(message);
              this.scrollToBottom();
            }
          }
        },
        error: err => console.error('Message subscription error:', err)
      })
    );

    // Listen for typing indicators
    this.subscriptions.add(
      this.chatService.getTypingUsers().subscribe({
        next: typingInfo => {
          if (
            typingInfo.roomId === this.selectedRoom?._id &&
            typingInfo.username !== this.currentUser?.username
          ) {
            if (typingInfo.isTyping) {
              if (!this.typingUsers.some(u => u.username === typingInfo.username)) {
                this.typingUsers.push({ username: typingInfo.username });
              }
            } else {
              this.typingUsers = this.typingUsers.filter(u => u.username !== typingInfo.username);
            }
          }
        },
        error: err => console.error('Typing subscription error:', err)
      })
    );

    // Listen for room messages
    this.subscriptions.add(
      this.chatService.selectedRoomMessages$.subscribe({
        next: messages => {
          this.messages = messages;
          this.scrollToBottom();
        },
        error: err => console.error('Room messages subscription error:', err)
      })
    );

    // Listen for game invitation updates
    this.subscriptions.add(
      this.gameService.getInvitationUpdates().subscribe(invitation => {
        this.incomingInvitation = invitation;
        this.cdRef.detectChanges();
      })
    );

    // Listen for game start updates
    this.subscriptions.add(
      this.gameService.getGameStartedUpdates().subscribe({
        next: (gameId: string | null) => {
          if (gameId) {
            this.router.navigate(['/games/tic-tac-toe', gameId]).catch(err =>
              console.error('Navigation error:', err)
            );
          }
        },
        error: err => console.error('Game started subscription error:', err)
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.chatService.disconnect();
    this.gameService.disconnect();
  }

  // 🔹 Sidebar toggle logic
  toggleSidebar(): void {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  // 🔹 Room and Message Handling
  selectRoom(room: Room): void {
    if (this.selectedRoom?._id !== room._id) {
      if (this.selectedRoom) {
        this.chatService.leaveRoom(this.selectedRoom._id);
        this.gameService.leaveRoom(this.selectedRoom._id);
      }
      this.selectedRoom = room;
      this.chatService.joinRoom(room._id);
      this.gameService.joinRoom(room._id);
      this.chatService.loadMessagesForRoom(room._id);
      this.messages = [];
      this.typingUsers = [];
      this.incomingInvitation = null;
      this.pendingInvitation = null;
      this.isSidebarOpen = false; // Auto close sidebar on mobile after selecting room
    }
  }

  sendMessage(): void {
    if (this.messageForm.invalid || !this.selectedRoom) return;
    const content = this.messageForm.value.content;
    this.chatService.sendMessage(this.selectedRoom._id, content);
    this.messageForm.reset();
  }

  onTyping(): void {
    if (!this.selectedRoom) return;

    this.chatService.sendTypingStatus(this.selectedRoom._id, true);
    clearTimeout(this.typingTimeout);
    this.typingTimeout = setTimeout(() => {
      this.chatService.sendTypingStatus(this.selectedRoom!._id, false);
    }, 3000);
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const container = this.messageContainer?.nativeElement;
      if (container) container.scrollTop = container.scrollHeight;
    }, 100);
  }

  // 🔹 Trackers and Helpers
  trackByMessageId(index: number, message: Message): string {
    return message._id ?? '';
  }

  trackByRoomId(index: number, room: Room): string {
    return room._id;
  }

  isMessageFromCurrentUser(message: Message): boolean {
    return message?.sender?._id === this.currentUser?._id;
  }

  get typingUsersText(): string {
    if (!this.typingUsers.length) return '';
    return this.typingUsers.map(u => u.username).join(', ');
  }

  // 🔹 User and Search
  loadAllUsers(): void {
    this.isLoadingUsers = true;
    this.userService.getUsers().subscribe({
      next: (response: any) => {
        let users: User[] = [];
        if (Array.isArray(response)) users = response;
        else if (response?.data && Array.isArray(response.data)) users = response.data;
        this.allUsers = users.filter(u => u._id !== this.currentUser?._id);
        this.filteredUsers = this.allUsers;
        this.isLoadingUsers = false;
      },
      error: err => {
        console.error('Failed to load users:', err);
        this.isLoadingUsers = false;
      }
    });
  }

  openNewChatModal(): void {
    this.isNewChatModalOpen = true;
  }

  closeNewChatModal(): void {
    this.isNewChatModalOpen = false;
    this.searchTerm = '';
    this.filteredUsers = this.allUsers;
  }

  searchUsers(): void {
    const term = this.searchTerm.trim().toLowerCase();
    this.filteredUsers = term
      ? this.allUsers.filter(u => u.username.toLowerCase().includes(term))
      : this.allUsers;
  }

  startNewChat(user: User): void {
    this.chatService.createPrivateRoom(user._id).subscribe({
      next: newRoom => {
        this.selectRoom(newRoom);
        this.closeNewChatModal();
      },
      error: err => console.error('Failed to create private room:', err)
    });
  }

  // 🔹 Game Features
  openGame(gameType: string): void {
    if (gameType === 'tic-tac-toe' && this.selectedRoom) {
      const targetUserId = this.getOtherUserId();
      if (targetUserId && this.selectedRoom._id) {
        const invitationId = Math.random().toString(36).substr(2, 9);
        this.pendingInvitation = { targetUserId, gameType, invitationId };
        this.gameService.sendGameInvitation(targetUserId, gameType, this.selectedRoom._id, invitationId);
      } else {
        console.error('No other user found in the room or no room ID.');
      }
    }
  }

  private getOtherUserId(): string | null {
    if (!this.selectedRoom || !this.currentUser?._id) return null;
    const members = this.selectedRoom.members as Member[];
    const otherUser = members.find(member => {
      if (typeof member === 'object' && member !== null) {
        const id = (member as User)?._id || (member as any)?.id;
        return id && id !== this.currentUser!._id;
      } else if (typeof member === 'string') {
        return member !== this.currentUser!._id;
      }
      return false;
    });
    return otherUser
      ? typeof otherUser === 'object'
        ? (otherUser as User)?._id || (otherUser as any)?.id
        : otherUser
      : null;
  }

  acceptInvitation(): void {
    if (this.incomingInvitation && this.selectedRoom?._id) {
      this.gameService.acceptInvitation(this.incomingInvitation.invitationId, this.selectedRoom._id);
      this.incomingInvitation = null;
    }
  }

  declineInvitation(): void {
    if (this.incomingInvitation) this.incomingInvitation = null;
  }

  // Call functionality
  async startVideoCall(): Promise<void> {
    if (this.selectedRoom) {
      const otherUserId = this.getOtherUserId();
      const otherUserName = this.getOtherUserName();
      if (otherUserId && otherUserName) {
        await this.callService.startCall(this.selectedRoom._id, 'video', otherUserId, otherUserName);
        this.updateCallState();
      }
    }
  }

  async startAudioCall(): Promise<void> {
    if (this.selectedRoom) {
      const otherUserId = this.getOtherUserId();
      const otherUserName = this.getOtherUserName();
      if (otherUserId && otherUserName) {
        await this.callService.startCall(this.selectedRoom._id, 'audio', otherUserId, otherUserName);
        this.updateCallState();
      }
    }
  }

  async acceptCall(): Promise<void> {
    await this.callService.acceptCall();
    this.updateCallState();
  }

  rejectCall(): void {
    this.callService.rejectCall();
    this.updateCallState();
  }

  endCall(): void {
    this.callService.endCall();
    this.updateCallState();
  }

  toggleMute(): void {
    this.callService.toggleMute();
    this.updateCallState();
  }

  toggleVideo(): void {
    this.callService.toggleVideo();
    this.updateCallState();
  }

  private updateCallState(): void {
    this.callState = this.callService.getCurrentCallState();
  }

  private getOtherUserName(): string | null {
    if (!this.selectedRoom) return null;
    const members = this.selectedRoom.members as Member[];
    const otherUser = members.find(member => {
      if (typeof member === 'object' && member !== null) {
        const id = (member as User)?._id || (member as any)?.id;
        return id && id !== this.currentUser!._id;
      } else if (typeof member === 'string') {
        return member !== this.currentUser!._id;
      }
      return false;
    });
    return otherUser && typeof otherUser === 'object'
      ? (otherUser as User)?.username || 'Unknown User'
      : 'Unknown User';
  }
}
