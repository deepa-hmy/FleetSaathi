import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AiChatbotService, ChatMessage } from '../../services/ai-chatbot.service';

// Matches "Navigate to: **/gps**" style and extracts the route path
const NAV_PATH_REGEX = /Navigate to: \*\*(\/[^*]+)\*\*/;

@Component({
  selector: 'app-ai-chatbot',
  templateUrl: './ai-chatbot.component.html',
  styleUrls: ['./ai-chatbot.component.scss'],
})
export class AiChatbotComponent implements OnInit {
  isOpen = false;
  loading = false;
  messages: ChatMessage[] = [];
  inputText = '';

  readonly welcomeMessage: ChatMessage = {
    role: 'assistant',
    text: "Hi! I'm FleetSaathi Assistant. Ask me how to navigate the app, what a module does, or where to find reports and dashboards. Try: \"Take me to GPS\" or \"What does the Document module do?\"",
    timestamp: new Date(),
  };

  constructor(
    private chatbot: AiChatbotService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.chatbot.loadResponseMap().subscribe();
  }

  toggle(): void {
    this.isOpen = !this.isOpen;
    if (this.isOpen && this.messages.length === 0) {
      this.messages = [this.welcomeMessage];
    }
  }

  private parsePath(reply: string): string | undefined {
    const m = reply.match(NAV_PATH_REGEX);
    return m ? m[1] : undefined;
  }

  send(): void {
    const text = (this.inputText || '').trim();
    if (!text || this.loading) return;

    this.inputText = '';
    this.messages.push({ role: 'user', text, timestamp: new Date() });
    this.loading = true;

    this.chatbot.ask(text).subscribe((reply) => {
      const path = this.parsePath(reply);
      this.messages.push({
        role: 'assistant',
        text: reply,
        timestamp: new Date(),
        path,
      });
      this.loading = false;
    });
  }

  /** Navigate to route and optionally close the chat */
  navigateTo(path: string): void {
    this.router.navigateByUrl(path);
    this.isOpen = false;
  }
}
