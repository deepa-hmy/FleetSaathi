import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Functions, httpsCallable } from '@angular/fire/functions';

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  /** When set, the UI can render a clickable link to this route */
  path?: string;
}

@Injectable({ providedIn: 'root' })
export class AiChatbotService {
  private responseByIndex: string[] = [];
  private responseMapLoaded = false;

  constructor(
    private http: HttpClient,
    private functions: Functions,
  ) {}

  /** Load training outputs in order so we can map model label index -> response text */
  loadResponseMap(): Observable<void> {
    if (this.responseByIndex.length > 0) {
      this.responseMapLoaded = true;
      return of(void 0);
    }
    return this.http
      .get<{ input: string; output: string }[]>('assets/training_data_fleetsaathi.json')
      .pipe(
        map((data) => {
          this.responseByIndex = data.map((item) => item.output);
          this.responseMapLoaded = true;
          console.log('[FleetSaathi AI] Loaded response map:', this.responseByIndex.length, 'entries');
          return void 0;
        }),
        catchError((err) => {
          console.error('[FleetSaathi AI] Failed to load training data (assets/training_data_fleetsaathi.json):', err);
          return of(void 0);
        })
      );
  }

  /** Navigation intent: take me to, open, show, where is, go to, path of, I want to */
  private hasNavIntent(q: string): boolean {
    return /take|go|open|show|where\s+is|navigate|path|take me|i want to|want to do|want to (mount|unmount|change|replace)/.test(q);
  }

  /** Product overview for "tell me about the product" type questions */
  private productFallback(message: string): string | null {
    const q = message.trim().toLowerCase();
    if (!/about|tell me|more about|what is (this |the )?product|describe (the )?product|fleetsaathi|overview/.test(q)) return null;
    return (
      'FleetSaathi is a fleet management SaaS platform that helps organizations increase visibility into fleet data, ' +
      'manage costs effectively, and optimize operations. It tracks documents, maintenance, tyres, trips, fuel, tolls, inventory, and more in one place. ' +
      'You get renewal alerts, preventive maintenance, tyre lifecycle and cost-per-km, trip analytics, fuel and FASTag control, and reports. ' +
      'Use the Command Dashboard for an overview, or ask me to take you to a specific module (e.g. GPS, Documents, Tyre, Reports).'
    );
  }

  // Path or text fallback: returns either "Navigate to: **/route** — ..." or plain answer text
  private keywordFallback(message: string): string | null {
    const q = message.trim().toLowerCase();
    const product = this.productFallback(message);
    if (product) return product;
    if (/gps|map|live tracking|vehicle location|command center/.test(q) && this.hasNavIntent(q)) return '/gps';
    if (/trip dashboard|trip analytics|trip report/.test(q) && this.hasNavIntent(q)) return '/trip-dashboard';
    if (/(document|renewal|compliance|expir)/.test(q) && this.hasNavIntent(q)) return '/document-dashboard';
    if (/(maintenance|service schedule|fault)/.test(q) && this.hasNavIntent(q)) return '/maintenance-dashboard';
    if (/fuel/.test(q) && (this.hasNavIntent(q) || /dashboard|report|entry/.test(q))) return '/fuel-dashboard';
    if (/tyre|tire/.test(q) && (this.hasNavIntent(q) || /rotation|change|replace|mount|unmount|want to do/.test(q))) return '/tyre';
    if (/report/.test(q) && this.hasNavIntent(q)) return '/report';
    return null;
  }

  /** If keyword fallback returned a path (starts with /), format as navigation message */
  private formatPathResponse(path: string): string {
    return path.startsWith('/')
      ? `Navigate to: **${path}** — use the sidebar or open this route in the app.`
      : path;
  }

  /** Call Firebase aiChat function (proxies to Hugging Face) and return response text */
  ask(userMessage: string): Observable<string> {
    if (!this.responseMapLoaded || this.responseByIndex.length === 0) {
      console.warn('[FleetSaathi AI] Response map not ready yet');
      return of(
        'The assistant is still loading. Please try again in a moment.'
      );
    }

    const call = httpsCallable<{ message: string }, { result: unknown }>(
      this.functions,
      'aiChat'
    );

    return new Observable<string>((subscriber) => {
      call({ message: userMessage })
        .then(({ data }) => {
          const raw = data?.result;
          const parsed = this.normalizeHfResult(raw);
          if (!parsed) {
            const fallback = this.keywordFallback(userMessage);
            if (fallback) {
              subscriber.next(this.formatPathResponse(fallback));
              return;
            }
            console.warn('[FleetSaathi AI] Unexpected API response:', raw);
            subscriber.next(this.fallbackResponse());
            return;
          }
          const { label } = parsed;
          // If the model returns the answer as the label (e.g. "/gps" or full text), use it
          if (label.startsWith('/') || (label.length > 2 && !/^LABEL_\d+$/.test(label))) {
            const text = label.startsWith('/')
              ? `Navigate to: **${label}** — use the sidebar or open this route in the app.`
              : label;
            subscriber.next(text);
            return;
          }
          const index = this.parseLabelIndex(label);
          if (index >= 0 && index < this.responseByIndex.length) {
            const response = this.responseByIndex[index];
            if (response.startsWith('/')) {
              subscriber.next(`Navigate to: **${response}** — use the sidebar or open this route in the app.`);
              return;
            }
            subscriber.next(response);
            return;
          }
          const fallback = this.keywordFallback(userMessage);
          if (fallback) {
            subscriber.next(this.formatPathResponse(fallback));
            return;
          }
          console.warn('[FleetSaathi AI] Label index out of range:', { label, index, mapLength: this.responseByIndex.length });
          subscriber.next(this.fallbackResponse());
        })
        .catch((err: unknown) => {
          const fallback = this.keywordFallback(userMessage);
          if (fallback) {
            subscriber.next(this.formatPathResponse(fallback));
            return;
          }
          const message = this.getUserFriendlyFirebaseError(err);
          this.logError(err);
          subscriber.next(message);
        })
        .finally(() => subscriber.complete());
    });
  }

  /** Normalize HF API response: can be array or single object */
  private normalizeHfResult(raw: unknown): { label: string; score?: number } | null {
    if (!raw) return null;
    if (Array.isArray(raw) && raw.length > 0) {
      const first = raw[0];
      if (first && typeof first.label !== 'undefined') return { label: String(first.label), score: first.score };
      return null;
    }
    if (typeof raw === 'object' && raw !== null && 'label' in (raw as object)) {
      const o = raw as { label: unknown; score?: number };
      return { label: String(o.label), score: o.score };
    }
    return null;
  }

  private parseLabelIndex(label: string): number {
    if (typeof label !== 'string') return -1;
    const match = label.match(/LABEL_(\d+)/);
    return match ? parseInt(match[1], 10) : -1;
  }

  private logError(err: unknown): void {
    console.error('[FleetSaathi AI] Request failed:', err);
  }

  private getUserFriendlyFirebaseError(err: unknown): string {
    const code = (err as { code?: string })?.code ?? '';
    const message = (err as { message?: string })?.message?.trim() || '';
    // Never show raw error codes to the user
    const isCodeLike = (s: string) => /^(internal|unavailable|permission-denied|invalid-argument|failed-precondition)$/i.test(s) || s.startsWith('functions/');
    const friendly = message && !isCodeLike(message) ? message : null;

    if (code === 'functions/unavailable') {
      return friendly || 'The model is loading. Please try again in a few seconds.';
    }
    if (code === 'functions/permission-denied' || code === 'functions/failed-precondition') {
      return friendly || 'AI chat is not configured. Please add a Hugging Face API key in Firebase (functions config or HF_API_KEY).';
    }
    if (code === 'functions/internal' || code === 'functions/invalid-argument') {
      return friendly || this.fallbackResponse();
    }
    return friendly || 'Could not reach the AI service. Try again later.';
  }

  private fallbackResponse(): string {
    return "I couldn't process that right now. You can try asking things like: \"Where is GPS?\", \"What does the Document module do?\", or \"Take me to trip dashboard.\"";
  }
}
