import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { WebRTCService, CallSignaling } from './webrtc.service';

export interface CallState {
  isInCall: boolean;
  callType: 'video' | 'audio' | null;
  isIncoming: boolean;
  isOutgoing: boolean;
  callerId?: string;
  callerName?: string;
  roomId?: string;
  isConnected?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class CallService {
  private callStateSubject = new BehaviorSubject<CallState>({
    isInCall: false,
    callType: null,
    isIncoming: false,
    isOutgoing: false,
    isConnected: false
  });

  public callState$ = this.callStateSubject.asObservable();
  private socket: any = null; // Will be injected from chat service
  private currentUserId: string | null = null;

  constructor(private webRTCService: WebRTCService) {
    // Set up ICE candidate handler
    this.webRTCService.setIceCandidateHandler((candidate) => {
      this.sendSignalingMessage({
        type: 'ice-candidate',
        data: candidate,
        from: this.currentUserId!,
        to: this.getCurrentCallState().callerId!,
        roomId: this.getCurrentCallState().roomId!,
        callType: this.getCurrentCallState().callType!
      });
    });
  }

  setSocket(socket: any): void {
    console.log('Setting socket for call service:', socket);
    this.socket = socket;
    this.setupSignalingListeners();
  }

  isSocketReady(): boolean {
    return this.socket && this.socket.connected;
  }

  setCurrentUserId(userId: string): void {
    this.currentUserId = userId;
  }

  // Start an outgoing call
  async startCall(roomId: string, callType: 'video' | 'audio', targetUserId: string, targetUserName: string): Promise<void> {
    try {
      // Initialize WebRTC
      await this.webRTCService.initializePeerConnection();

      // Start local media stream
      await this.webRTCService.startLocalStream(callType);

      // Update call state
      this.callStateSubject.next({
        isInCall: true,
        callType,
        isIncoming: false,
        isOutgoing: true,
        callerId: targetUserId,
        callerName: targetUserName,
        roomId,
        isConnected: false
      });

      // Send call invitation via WebSocket
      const signalingMessage: CallSignaling = {
        type: 'call-invitation',
        data: { callType },
        from: this.currentUserId!,
        to: targetUserId,
        roomId,
        callType
      };
      console.log('Sending call invitation:', signalingMessage);
      this.sendSignalingMessage(signalingMessage);

      console.log(`Starting ${callType} call to ${targetUserName} in room ${roomId}`);
    } catch (error) {
      console.error('Error starting call:', error);
      this.endCall();
    }
  }

  // Receive an incoming call
  receiveCall(callType: 'video' | 'audio', callerId: string, callerName: string, roomId: string): void {
    this.callStateSubject.next({
      isInCall: true,
      callType,
      isIncoming: true,
      isOutgoing: false,
      callerId,
      callerName,
      roomId,
      isConnected: false
    });

    console.log(`Incoming ${callType} call from ${callerName}`);
  }

  // Accept an incoming call
  async acceptCall(): Promise<void> {
    const currentState = this.callStateSubject.value;
    if (currentState.isIncoming) {
      try {
        // Initialize WebRTC
        await this.webRTCService.initializePeerConnection();

        // Start local media stream
        await this.webRTCService.startLocalStream(currentState.callType!);

        // Send call accepted message
        this.sendSignalingMessage({
          type: 'call-accepted',
          data: { callType: currentState.callType },
          from: this.currentUserId!,
          to: currentState.callerId!,
          roomId: currentState.roomId!,
          callType: currentState.callType!
        });

        this.callStateSubject.next({
          ...currentState,
          isIncoming: false,
          isOutgoing: false,
          isConnected: false
        });

        console.log('Call accepted');
      } catch (error) {
        console.error('Error accepting call:', error);
        this.rejectCall();
      }
    }
  }

  // Reject an incoming call
  rejectCall(): void {
    const currentState = this.callStateSubject.value;
    if (currentState.isIncoming) {
      this.sendSignalingMessage({
        type: 'call-rejected',
        data: {},
        from: this.currentUserId!,
        to: currentState.callerId!,
        roomId: currentState.roomId!,
        callType: currentState.callType!
      });
    }
    this.endCall();
    console.log('Call rejected');
  }

  // End the current call
  endCall(): void {
    const currentState = this.callStateSubject.value;
    if (currentState.isInCall) {
      this.sendSignalingMessage({
        type: 'call-ended',
        data: {},
        from: this.currentUserId!,
        to: currentState.callerId!,
        roomId: currentState.roomId!,
        callType: currentState.callType!
      });
    }

    this.webRTCService.cleanup();
    this.callStateSubject.next({
      isInCall: false,
      callType: null,
      isIncoming: false,
      isOutgoing: false,
      isConnected: false
    });
    console.log('Call ended');
  }

  // Get current call state
  getCurrentCallState(): CallState {
    return this.callStateSubject.value;
  }

  // WebSocket signaling methods
  private setupSignalingListeners(): void {
    if (!this.socket) {
      console.log('No socket available for call signaling');
      return;
    }

    console.log('Setting up call signaling listeners');

    this.socket.on('call:invitation', (data: CallSignaling) => {
      console.log('Received call invitation:', data);
      this.receiveCall(data.callType, data.from, 'Caller', data.roomId);
    });

    this.socket.on('call:accepted', async (data: CallSignaling) => {
      console.log('Call accepted:', data);
      const currentState = this.getCurrentCallState();
      if (currentState.isOutgoing) {
        // Create and send offer
        const offer = await this.webRTCService.createOffer();
        this.sendSignalingMessage({
          type: 'offer',
          data: offer,
          from: this.currentUserId!,
          to: data.from,
          roomId: data.roomId,
          callType: data.callType
        });
      }
    });

    this.socket.on('call:rejected', (data: CallSignaling) => {
      console.log('Call rejected:', data);
      this.endCall();
    });

    this.socket.on('call:ended', (data: CallSignaling) => {
      console.log('Call ended:', data);
      this.endCall();
    });

    this.socket.on('call:offer', async (data: CallSignaling) => {
      console.log('Received offer:', data);
      try {
        await this.webRTCService.setRemoteDescription(data.data);
        const answer = await this.webRTCService.createAnswer();
        this.sendSignalingMessage({
          type: 'answer',
          data: answer,
          from: this.currentUserId!,
          to: data.from,
          roomId: data.roomId,
          callType: data.callType
        });
      } catch (error) {
        console.error('Error handling offer:', error);
      }
    });

    this.socket.on('call:answer', async (data: CallSignaling) => {
      console.log('Received answer:', data);
      try {
        await this.webRTCService.setRemoteDescription(data.data);
        // Update call state to connected
        const currentState = this.getCurrentCallState();
        this.callStateSubject.next({
          ...currentState,
          isConnected: true
        });
      } catch (error) {
        console.error('Error handling answer:', error);
      }
    });

    this.socket.on('call:ice-candidate', async (data: CallSignaling) => {
      console.log('Received ICE candidate:', data);
      try {
        await this.webRTCService.addIceCandidate(data.data);
      } catch (error) {
        console.error('Error handling ICE candidate:', error);
      }
    });
  }

  private sendSignalingMessage(message: CallSignaling): void {
    if (this.socket) {
      console.log('Sending call signaling message:', message);
      console.log('Current user ID:', this.currentUserId);
      console.log('Target user ID:', message.to);
      console.log('Socket connected:', this.socket.connected);
      this.socket.emit('call:signaling', message);
    } else {
      console.error('No socket available to send signaling message');
    }
  }

  // Media control methods
  toggleMute(): boolean {
    return this.webRTCService.toggleMute();
  }

  toggleVideo(): boolean {
    return this.webRTCService.toggleVideo();
  }

  isMuted(): boolean {
    return this.webRTCService.isMuted();
  }

  isVideoOff(): boolean {
    return this.webRTCService.isVideoOff();
  }

  // Test method to verify socket connection
  testSocketConnection(): void {
    if (this.socket) {
      console.log('Testing socket connection...');
      this.socket.emit('test:ping', 'Hello from call service');
      this.socket.on('test:pong', (message: string) => {
        console.log('Socket test successful:', message);
      });
    } else {
      console.error('No socket available for testing');
    }
  }

  // Debug method to check connection status
  debugConnectionStatus(): void {
    console.log('=== Call Service Debug Info ===');
    console.log('Socket available:', !!this.socket);
    console.log('Socket connected:', this.socket?.connected);
    console.log('Current user ID:', this.currentUserId);
    console.log('Socket ID:', this.socket?.id);
    console.log('===============================');
  }

  // Get media streams
  getMediaStreams() {
    return this.webRTCService.getMediaStreams();
  }
}
