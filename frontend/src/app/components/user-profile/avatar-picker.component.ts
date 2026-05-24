// avatar-picker.component.ts
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { UserService } from '../../services/user.service';
import { NotificationService } from '../../services/notification.service';
import { finalize } from 'rxjs/operators';
import { CommonModule } from '@angular/common'; // Import CommonModule

@Component({
  selector: 'app-avatar-picker',
  standalone: true, // <-- ADD THIS
    imports: [
        CommonModule // For *ngIf, *ngFor, ngClass
    ], // <-- ADD THIS
  templateUrl: './avatar-picker.component.html'
})
export class AvatarPickerComponent {
  @Input() currentAvatar: string | undefined;
  @Input() userId!: string;
  @Input() isEditable = false;
  @Output() avatarUpdated = new EventEmitter<string>();

  isUploading = false;
  selectedFile: File | null = null;
  previewUrl: string | ArrayBuffer | null = null;

  constructor(
    private userService: UserService,
    private notificationService: NotificationService
  ) {}

  // Upload functionality removed - using pravatar.cc instead

  getAvatarUrl(): string {
    // Always use pravatar.cc with user ID for consistent avatars
    if (this.userId) {
      return `https://i.pravatar.cc/150?img=${this.userId.slice(-2)}`;
    }
    return 'https://i.pravatar.cc/150';
  }
}
