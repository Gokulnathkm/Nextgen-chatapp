// event.model.ts
import { User } from './user.model'; // Import the User interface

// Define a type for a participant in an event
export interface Participant {
    user: Partial<User>; // The user object (might be partial)
    status: 'going' | 'not_going' | 'maybe' | 'invited';
    _id: string;
}

export interface EventParticipant {
  user: { _id: string; username: string; avatar?: string };
  status: 'going' | 'not_going' | 'maybe' | 'invited';
}

export interface Event {
  _id: string;
  title: string;
  description?: string;
  creator: { _id: string; username: string };
  room?: string;
  startTime: string | Date;
  endTime?: string | Date;
  participants: EventParticipant[];
  isPoll?: boolean;
  pollQuestion?: string;
  pollOptions?: any[]; // Define a proper PollOption interface for a real app
}
