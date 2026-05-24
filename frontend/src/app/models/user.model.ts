// user.model.ts
export interface User {
  _id: string;
  id: string; // Often included for frontend convenience
  username: string;
  email: string;
  avatar?: string;
  bio?: string;
  status?: 'online' | 'offline' | 'away' | 'busy';
  roles: string[];
  createdAt: string; // Or Date
}
