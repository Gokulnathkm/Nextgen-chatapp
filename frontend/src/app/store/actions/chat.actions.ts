// chat.actions.ts
import { createAction, props } from '@ngrx/store';
import { Room } from '../../models/room.model';
import { Message } from '../../models/message.model';

export const loadRooms = createAction('[Chat] Load Rooms');
export const loadRoomsSuccess = createAction('[Chat API] Load Rooms Success', props<{ rooms: Room[] }>());
export const loadRoomsFailure = createAction('[Chat API] Load Rooms Failure', props<{ error: any }>());

export const selectRoom = createAction('[Chat] Select Room', props<{ roomId: string }>());

export const loadMessages = createAction('[Chat] Load Messages', props<{ roomId: string }>());
export const loadMessagesSuccess = createAction('[Chat API] Load Messages Success', props<{ messages: Message[] }>());
export const loadMessagesFailure = createAction('[Chat API] Load Messages Failure', props<{ error: any }>());

export const receiveMessage = createAction('[Chat Socket] Receive Message', props<{ message: Message }>());
export const sendMessage = createAction('[Chat] Send Message', props<{ roomId: string, content: string }>());