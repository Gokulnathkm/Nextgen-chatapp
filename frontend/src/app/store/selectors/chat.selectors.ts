// chat.selectors.ts
import { createFeatureSelector, createSelector } from '@ngrx/store';
import { ChatState } from '../reducers/chat.reducer';
import { Room } from '../../models/room.model';

// Creates a selector for the entire 'chat' feature state
export const selectChatState = createFeatureSelector<ChatState>('chat');

// Selects the list of rooms from the chat state
export const selectAllRooms = createSelector(
  selectChatState,
  (state: ChatState): Room[] => state.rooms
);

// Selects the ID of the currently chosen room
export const selectCurrentRoomId = createSelector(
  selectChatState,
  (state: ChatState): string | null => state.selectedRoomId
);

// Selects the messages for the currently chosen room
export const selectCurrentRoomMessages = createSelector(
  selectChatState,
  (state: ChatState) => state.messages
);

// Selects the loading status of the chat state
export const selectChatLoading = createSelector(
  selectChatState,
  (state: ChatState): boolean => state.loading
);

// A composed selector that derives the full Room object for the currently selected room
export const selectCurrentRoom = createSelector(
  selectAllRooms,
  selectCurrentRoomId,
  (rooms: Room[], roomId: string | null): Room | undefined => {
    // Find the room that matches the current roomId
    return rooms.find(room => room._id === roomId);
  }
);