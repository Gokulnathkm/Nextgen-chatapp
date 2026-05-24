import { Component, Input } from '@angular/core';
import { Message } from '../../models/message.model';
import { CommonModule } from '@angular/common';
import { ImageUrlPipe } from "../../pipes/image-url-pipe";

@Component({
  selector: 'app-message',
  standalone: true,
  imports: [
    CommonModule,
    ImageUrlPipe
  ],
  templateUrl: './message.component.html',
})
export class MessageComponent {
  @Input() message!: Message;
  @Input() isCurrentUser!: boolean;  // This will control alignment (sender or receiver)
}
