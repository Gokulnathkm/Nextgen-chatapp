// message.model.ts
import { User } from './user.model';

export interface Message {
  _id: string;
  room: string;
  // sender may be a full User or a partial/populated subset from the server
  sender: Partial<User>;
  content: string;
  contentType: 'text' | 'image' | 'file' | 'bot_response' | 'invitation' | 'accept' | 'decline';
  createdAt: string; // Or Date
  edited?: boolean;
}
