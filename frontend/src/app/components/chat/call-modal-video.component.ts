import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CallService, CallState } from '../../services/call.service';
import { WebRTCService, MediaStreams } from '../../services/webrtc.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-call-modal-video',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Call Modal -->
    <div *ngIf="callState.isInCall" class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75">
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-4xl w-full mx-4 overflow-hidden">

        <!-- Incoming Call -->
        <div *ngIf="callState.isIncoming" class="p-8 text-center">
          <div class="mb-6">
            <div class="w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mx-auto mb-4 flex items-center justify-center">
              <svg class="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z"></path>
              </svg>
            </div>
            <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Incoming {{ callState.callType === 'video' ? 'Video' : 'Audio' }} Call
            </h3>
            <p class="text-gray-600 dark:text-gray-400">{{ callState.callerName }}</p>
          </div>

          <div class="flex justify-center space-x-4">
            <button (click)="onRejectCall()"
                    class="w-16 h-16 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center transform hover:scale-110 transition-all duration-200">
              <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
            <button (click)="onAcceptCall()"
                    class="w-16 h-16 bg-green-500 hover:bg-green-600 text-white rounded-full flex items-center justify-center transform hover:scale-110 transition-all duration-200">
              <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
              </svg>
            </button>
          </div>
        </div>

        <!-- Outgoing Call -->
        <div *ngIf="callState.isOutgoing" class="p-8 text-center">
          <div class="mb-6">
            <div class="w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mx-auto mb-4 flex items-center justify-center animate-pulse">
              <svg class="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z"></path>
              </svg>
            </div>
            <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Calling {{ callState.callerName }}
            </h3>
            <p class="text-gray-600 dark:text-gray-400">
              {{ callState.callType === 'video' ? 'Video' : 'Audio' }} call in progress...
            </p>
          </div>

          <button (click)="onEndCall()"
                  class="w-16 h-16 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center mx-auto transform hover:scale-110 transition-all duration-200">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <!-- Active Call -->
        <div *ngIf="!callState.isIncoming && !callState.isOutgoing" class="p-8">
          <!-- Video Call Layout -->
          <div *ngIf="callState.callType === 'video'" class="mb-6">
            <div class="relative bg-gray-900 rounded-xl overflow-hidden mb-4" style="aspect-ratio: 16/9;">
              <!-- Remote Video -->
              <video *ngIf="mediaStreams.remoteStream"
                     [srcObject]="mediaStreams.remoteStream"
                     autoplay
                     playsinline
                     class="w-full h-full object-cover">
              </video>

              <!-- No Remote Video Placeholder -->
              <div *ngIf="!mediaStreams.remoteStream"
                   class="w-full h-full flex items-center justify-center bg-gray-800">
                <div class="text-center">
                  <div class="w-16 h-16 bg-gray-600 rounded-full mx-auto mb-3 flex items-center justify-center">
                    <svg class="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"></path>
                      <path fill-rule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clip-rule="evenodd"></path>
                    </svg>
                  </div>
                  <p class="text-white text-sm">{{ callState.callerName }}</p>
                </div>
              </div>

              <!-- Local Video (Picture-in-Picture) -->
              <div class="absolute top-4 right-4 w-32 h-24 bg-gray-800 rounded-lg overflow-hidden border-2 border-white">
                <video *ngIf="mediaStreams.localStream"
                       [srcObject]="mediaStreams.localStream"
                       autoplay
                       playsinline
                       muted
                       class="w-full h-full object-cover">
                </video>
                <div *ngIf="!mediaStreams.localStream"
                     class="w-full h-full flex items-center justify-center bg-gray-700">
                  <svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"></path>
                    <path fill-rule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clip-rule="evenodd"></path>
                  </svg>
                </div>
              </div>
            </div>
          </div>

          <!-- Audio Call Layout -->
          <div *ngIf="callState.callType === 'audio'" class="text-center mb-6">
            <div class="w-24 h-24 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full mx-auto mb-4 flex items-center justify-center">
              <svg class="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z"></path>
              </svg>
            </div>
            <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              {{ callState.callerName }}
            </h3>
            <p class="text-gray-600 dark:text-gray-400">Audio call active</p>
            <p class="text-sm text-gray-500 mt-2">{{ callDuration }}</p>
          </div>

          <!-- Call Controls -->
          <div class="flex justify-center space-x-4">
            <button (click)="onToggleMute()"
                    [class]="isMuted ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-500 hover:bg-gray-600'"
                    class="w-12 h-12 text-white rounded-full flex items-center justify-center transform hover:scale-110 transition-all duration-200">
              <svg *ngIf="!isMuted" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
              </svg>
              <svg *ngIf="isMuted" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"></path>
              </svg>
            </button>

            <button (click)="onEndCall()"
                    class="w-16 h-16 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center transform hover:scale-110 transition-all duration-200">
              <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>

            <button *ngIf="callState.callType === 'video'" (click)="onToggleVideo()"
                    [class]="isVideoOff ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-500 hover:bg-gray-600'"
                    class="w-12 h-12 text-white rounded-full flex items-center justify-center transform hover:scale-110 transition-all duration-200">
              <svg *ngIf="!isVideoOff" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
              </svg>
              <svg *ngIf="isVideoOff" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class CallModalVideoComponent implements OnInit, OnDestroy {
  @Input() callState: CallState = {
    isInCall: false,
    callType: null,
    isIncoming: false,
    isOutgoing: false,
    isConnected: false
  };

  @Output() acceptCall = new EventEmitter<void>();
  @Output() rejectCall = new EventEmitter<void>();
  @Output() endCall = new EventEmitter<void>();
  @Output() toggleMute = new EventEmitter<void>();
  @Output() toggleVideo = new EventEmitter<void>();

  isMuted = false;
  isVideoOff = false;
  callDuration = '00:00';
  private callStartTime: Date | null = null;
  private durationInterval: any;
  mediaStreams: MediaStreams = { localStream: null, remoteStream: null };
  private mediaSubscription: Subscription = new Subscription();

  constructor(private callService: CallService, private webRTCService: WebRTCService) {}

  ngOnInit(): void {
    if (this.callState.isInCall && !this.callState.isIncoming && !this.callState.isOutgoing) {
      this.startCallTimer();
    }

    // Subscribe to media streams
    this.mediaSubscription = this.webRTCService.mediaStreams$.subscribe(streams => {
      this.mediaStreams = streams;
    });

    // Update mute/video state
    this.isMuted = this.callService.isMuted();
    this.isVideoOff = this.callService.isVideoOff();
  }

  ngOnDestroy(): void {
    if (this.durationInterval) {
      clearInterval(this.durationInterval);
    }
    this.mediaSubscription.unsubscribe();
  }

  private startCallTimer(): void {
    this.callStartTime = new Date();
    this.durationInterval = setInterval(() => {
      if (this.callStartTime) {
        const now = new Date();
        const diff = now.getTime() - this.callStartTime.getTime();
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        this.callDuration = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      }
    }, 1000);
  }

  onAcceptCall(): void {
    this.acceptCall.emit();
    this.startCallTimer();
  }

  onRejectCall(): void {
    this.rejectCall.emit();
  }

  onEndCall(): void {
    this.endCall.emit();
    if (this.durationInterval) {
      clearInterval(this.durationInterval);
    }
  }

  onToggleMute(): void {
    this.isMuted = this.callService.toggleMute();
    this.toggleMute.emit();
  }

  onToggleVideo(): void {
    this.isVideoOff = !this.callService.toggleVideo();
    this.toggleVideo.emit();
  }
}
