// chat.reducer.ts
import { createReducer, on, Action } from '@ngrx/store';
import { Room } from '../../models/room.model';
import { Message } from '../../models/message.model';
import * as ChatActions from '../actions/chat.actions';

export interface ChatState {
  rooms: Room[];
  selectedRoomId: string | null;
  messages: Message[];
  loading: boolean;
  error: any;
}

export const initialState: ChatState = {
  rooms: [],
  selectedRoomId: null,
  messages: [],
  loading: false,
  error: null,
};

export const chatReducer = createReducer(
  initialState,

  // Handle loading rooms
  on(ChatActions.loadRooms, (state): ChatState => ({
    ...state,
    loading: true
  })),

  on(ChatActions.loadRoomsSuccess, (state, { rooms }): ChatState => ({
    ...state,
    rooms,
    loading: false,
    error: null
  })),

  on(ChatActions.loadRoomsFailure, (state, { error }): ChatState => ({
    ...state,
    error,
    loading: false
  })),

  // Handle selecting a room
  on(ChatActions.selectRoom, (state, { roomId }): ChatState => ({
    ...state,
    selectedRoomId: roomId,
    messages: [] // Clear messages when changing rooms
  })),

  // Handle loading messages for a room
  on(ChatActions.loadMessages, (state): ChatState => ({
    ...state,
    loading: true
  })),

  on(ChatActions.loadMessagesSuccess, (state, { messages }): ChatState => ({
    ...state,
    messages,
    loading: false,
    error: null
  })),
    
  on(ChatActions.loadMessagesFailure, (state, { error }): ChatState => ({
    ...state,
    error,
    loading: false
  })),

  // Handle receiving a new message from the socket
  on(ChatActions.receiveMessage, (state, { message }): ChatState => {
    // Add message only if it belongs to the currently selected room
    if (state.selectedRoomId === message.room) {
      return {
        ...state,
        // Avoid adding duplicate messages if one is already there
        messages: state.messages.find(m => m._id === message._id) ? state.messages : [...state.messages, message]
      };
    }
    return state;
  })
);