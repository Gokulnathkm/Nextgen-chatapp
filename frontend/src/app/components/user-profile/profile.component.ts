import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { User } from '../../models/user.model';
import { finalize } from 'rxjs/operators';
import { CommonModule } from '@angular/common';
import { AvatarPickerComponent } from './avatar-picker.component';
import { ImageUrlPipe } from "../../pipes/image-url-pipe"; // Corrected typo in file name

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AvatarPickerComponent,
    ImageUrlPipe
  ],
  templateUrl: './profile.component.html',
})
export class ProfileComponent implements OnInit {
  user: User | null = null;
  profileForm: FormGroup;
  isCurrentUserProfile = false;
  isLoading = true;
  isUpdating = false;

  constructor(
    private route: ActivatedRoute,
    private userService: UserService,
    private authService: AuthService,
    private fb: FormBuilder,
    private notificationService: NotificationService
  ) {
    this.profileForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: [{ value: '', disabled: true }],
      bio: ['', Validators.maxLength(200)]
    });
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const userId = params.get('userId');
      const currentUserId = this.authService.getCurrentUser()?._id;

      console.log('UserId from route:', userId);

      // --- START OF FIX ---
      // This guard clause prevents the API call if the userId is invalid.
      if (!userId || userId === 'null' || userId === 'undefined') {
        this.isLoading = false; // Stop the loading spinner
        console.error('User ID from route is invalid:', userId);
        this.notificationService.showError('Invalid user ID in URL.');
        // In a real app, you might redirect the user away from this broken page.
        // e.g., this.router.navigate(['/chat']);
        return; // Stop further execution in this function
      }
      // --- END OF FIX ---

      this.isCurrentUserProfile = userId === currentUserId;
      this.loadUserProfile(userId);

      if (!this.isCurrentUserProfile) {
        this.profileForm.disable();
      }
    });
  }

  loadUserProfile(userId: string): void {
    console.log('Loading profile for userId:', userId);

    this.isLoading = true;
    this.userService.getUserProfile(userId)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: (user) => {
          this.user = user;
          this.profileForm.patchValue({
            username: user.username,
            email: user.email,
            bio: user.bio
          });
        },
        error: (err) => {
          this.notificationService.showError('Could not load user profile.');
          console.error('Error fetching user profile:', err);
        }
      });
  }

  onAvatarUpdated(newAvatarUrl: string): void {
    if (this.user) {
      this.user.avatar = newAvatarUrl;
      this.notificationService.showSuccess('Avatar updated successfully!');
    }
  }

  onSubmit(): void {
    if (this.profileForm.invalid || !this.user) {
      return;
    }
    this.isUpdating = true;
    const updates = {
      username: this.profileForm.value.username,
      bio: this.profileForm.value.bio
    };

    this.userService.updateUserProfile(this.user._id, updates)
      .pipe(finalize(() => this.isUpdating = false))
      .subscribe({
        next: (updatedUser) => {
          this.user = updatedUser;
          this.notificationService.showSuccess('Profile updated successfully!');
        },
        error: (err) => {
          this.notificationService.showError('Failed to update profile.');
          console.error('Error updating profile:', err);
        }
      });
  }
}
