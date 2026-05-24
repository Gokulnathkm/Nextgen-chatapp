import { User } from "./user.model";

// room.model.ts
export interface Room {
isPrivate: any;
  _id: string;
  name: string;
  members: string[]; // Array of User IDs
  creator: string; // User ID
  lastMessage?: string; // Message ID or object
  participants: User[];
}
