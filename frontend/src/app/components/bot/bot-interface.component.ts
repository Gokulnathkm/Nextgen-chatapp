// bot-interface.component.ts
import { Component, Input } from '@angular/core';
import { BotService } from '../../services/bot.service';

@Component({
  selector: 'app-bot-interface',
  template: `
    <!-- This component's logic would typically be part of the main chat input -->
    <!-- For example, if a user types /weather London, the chat component would parse it -->
    <!-- and call the bot service. This is a placeholder. -->
  `
})
export class BotInterfaceComponent {
  @Input() roomId!: string;

  constructor(private botService: BotService) {}

  // This function would be called from the chat input component
  sendCommand(fullCommand: string): void {
    if (!fullCommand.startsWith('/')) return;

    const parts = fullCommand.slice(1).split(' ');
    const command = parts[0];
    const args = parts.slice(1);

    this.botService.sendCommand(this.roomId, command, args).subscribe({
      next: (res) => console.log('Bot command sent, response:', res),
      error: (err) => console.error('Bot command error:', err)
    });
  }
}