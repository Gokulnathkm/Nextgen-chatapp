import { Pipe, PipeTransform } from '@angular/core';
import { User } from '../models/user.model';

@Pipe({
  name: 'filterCurrentUser',
  standalone: true
})
export class FilterCurrentUserPipe implements PipeTransform {

  /**
   * Takes an array of users and filters out the currently logged-in user.
   * @param users The array of users (e.g., from a room's members list).
   * @param currentUserId The ID of the user to filter out.
   * @returns An array of users excluding the current user.
   */
  transform(users: User[] | undefined, currentUserId: string | undefined): User[] {
    if (!users || !currentUserId) {
      return [];
    }
    return users.filter(user => user._id !== currentUserId);
  }

}
