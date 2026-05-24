// media-uploader.component.ts
import { Component, Input } from '@angular/core';
import { HttpClient, HttpEventType } from '@angular/common/http';
import { ChatService } from '../../services/chat.service';
import { NotificationService } from '../../services/notification.service';
import { environment } from '../../../environments/environment';
import { CommonModule } from '@angular/common'; // Import CommonModule

@Component({
  selector: 'app-media-uploader',
  standalone: true, // <-- ADD THIS
    imports: [
        CommonModule // For *ngIf, *ngFor, ngClass
    ], // <-- ADD THIS
  templateUrl: './media-uploader.component.html',
})
export class MediaUploaderComponent {
  @Input() roomId!: string;
  uploadProgress = 0;
  isUploading = false;

  constructor(
    private http: HttpClient,
    private chatService: ChatService,
    private notificationService: NotificationService
  ) {}

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      this.uploadFile(file);
    }
  }

  uploadFile(file: File): void {
    const formData = new FormData();
    formData.append('media', file); // 'media' should match your backend middleware field name

    this.isUploading = true;
    this.uploadProgress = 0;

    this.http.post(`${environment.apiUrl}/chat/upload/${this.roomId}`, formData, {
      reportProgress: true,
      observe: 'events'
    }).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress) {
          this.uploadProgress = Math.round(100 * event.loaded / (event.total || 1));
        } else if (event.type === HttpEventType.Response) {
          this.isUploading = false;
          const responseBody = event.body as any;
          // After upload, the backend should return the new message object or just the URL.
          // Let's assume the backend handles creating the message and we just get a confirmation.
          this.notificationService.showSuccess('File uploaded successfully!');
          // The backend should then emit the new media message via socket, so no need to call chatService here.
        }
      },
      error: (err) => {
        this.isUploading = false;
        this.notificationService.showError('File upload failed.');
        console.error('Upload error:', err);
      }
    });
  }
}