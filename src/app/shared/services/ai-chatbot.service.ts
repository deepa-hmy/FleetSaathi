import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError, switchMap, timeout } from 'rxjs/operators';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { environment } from '../../../environments/environment';

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  /** When set, the UI can render a clickable link to this route */
  path?: string;
}

/** Gradio Space API: POST returns event_id, GET event_id returns SSE with "data: [...]" */
const GRADIO_TIMEOUT_MS = 45000;

@Injectable({ providedIn: 'root' })
export class AiChatbotService {
  private responseByIndex: string[] = [];
  private responseMapLoaded = false;

  constructor(
    private http: HttpClient,
    private functions: Functions,
  ) {}

  /** Load training outputs in order so we can map model label index -> response text (used only when not using Gradio). */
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

  /** Prefer Gradio Space when configured; else Firebase HTTP; else callable + direct HF fallback. */
  ask(userMessage: string): Observable<string> {
    const msg = (userMessage || '').trim();
    if (!msg) {
      return of('Please type a question.');
    }

    const gradioUrl = (environment as { gradioSpaceUrl?: string })?.gradioSpaceUrl?.trim();
    const gradioApi = (environment as { gradioApiName?: string })?.gradioApiName?.trim() || 'predict';

    if (gradioUrl) {
      return this.callGradioSpace(gradioUrl, gradioApi, msg);
    }

    if (!this.responseMapLoaded || this.responseByIndex.length === 0) {
      console.warn('[FleetSaathi AI] Response map not ready yet');
      return of(
        'The assistant is still loading. Please try again in a moment.'
      );
    }

    const explicitUrl = (environment as { aiChatHttpUrl?: string })?.aiChatHttpUrl?.trim();
    const projectId = (environment?.firebase as { projectId?: string })?.projectId;
    const httpUrl = explicitUrl || (projectId ? `https://us-central1-${projectId}.cloudfunctions.net/aiChatHttp` : '');
    if (httpUrl) {
      return this.http.post<{ result?: unknown; error?: string }>(httpUrl, { message: userMessage }).pipe(
        map((body) => {
          if (body?.error) throw new Error(body.error);
          return this.resultToMessage(body?.result);
        }),
        catchError((err) => {
          this.logError(err);
          const errMsg = err?.error?.error ?? err?.message ?? this.getUserFriendlyFirebaseError(err);
          return of(errMsg);
        })
      );
    }

    const call = httpsCallable<{ message: string }, { result: unknown }>(
      this.functions,
      'aiChat'
    );

    const state = { completed: false };
    return new Observable<string>((subscriber) => {
      call({ message: userMessage })
        .then(({ data }) => {
          subscriber.next(this.resultToMessage(data?.result));
          subscriber.complete();
        })
        .catch((err: unknown) => {
          const hfKey = (environment as { huggingFaceApiKey?: string })?.huggingFaceApiKey?.trim();
          if (hfKey) {
            this.logError(err);
            return new Promise<void>((resolve) => {
              this.tryDirectHf(userMessage).subscribe({
                next: (text) => {
                  if (text) subscriber.next(text);
                  else subscriber.next(this.getUserFriendlyFirebaseError(err));
                  state.completed = true;
                  subscriber.complete();
                  resolve();
                },
                error: () => {
                  subscriber.next(this.getUserFriendlyFirebaseError(err));
                  state.completed = true;
                  subscriber.complete();
                  resolve();
                }
              });
            });
          }
          this.logError(err);
          subscriber.next(this.getUserFriendlyFirebaseError(err));
          subscriber.complete();
          return;
        })
        .finally(() => {
          if (!state.completed) subscriber.complete();
        });
    });
  }

  /**
   * Call FleetSaathi Gradio Space (https://huggingface.co/spaces/viditshah36/FleetSaathi).
   * POST /call/{apiName} with { data: [query] } -> event_id; GET /call/{apiName}/{event_id} -> SSE "data: [result]".
   */
  private callGradioSpace(baseUrl: string, apiName: string, query: string): Observable<string> {
    const callUrl = `${baseUrl.replace(/\/$/, '')}/call/${apiName}`;
    return this.http
      .post<{ event_id?: string }>(callUrl, { data: [query] }, { responseType: 'json' })
      .pipe(
        timeout(GRADIO_TIMEOUT_MS),
        switchMap((res) => {
          const eventId = res?.event_id;
          if (!eventId) {
            console.warn('[FleetSaathi AI] Gradio response missing event_id', res);
            return of(this.fallbackResponse());
          }
          return this.http.get(`${callUrl}/${eventId}`, { responseType: 'text' }).pipe(
            timeout(GRADIO_TIMEOUT_MS),
            map((text) => this.parseGradioResult(text))
          );
        }),
        catchError((err: unknown) => {
          const status = (err as { status?: number })?.status;
          if (status === 404 && apiName === '0') {
            return this.callGradioSpace(baseUrl, 'predict', query);
          }
          this.logError(err);
          const e = err as { error?: { error?: string }; message?: string; name?: string };
          const msg = e?.error?.error ?? e?.message ?? (e?.name === 'TimeoutError' ? 'Request timed out. Try again.' : 'Could not reach the assistant.');
          return of(msg || this.fallbackResponse());
        })
      );
  }

  /** Parse Gradio SSE-style response: lines "data: [...]", take first JSON array and use first element as response text. */
  private parseGradioResult(responseText: string): string {
    const lines = (responseText || '').split('\n').filter((line) => line.startsWith('data: '));
    if (lines.length === 0) {
      return this.fallbackResponse();
    }
    try {
      const first = lines[0].replace(/^data:\s*/, '');
      const data = JSON.parse(first);
      const responseText = Array.isArray(data) ? data[0] : data;
      const text = typeof responseText === 'string' ? responseText : (responseText != null ? String(responseText) : '');
      return this.gradioTextToMessage(text.trim());
    } catch (e) {
      console.warn('[FleetSaathi AI] Gradio parse error', e);
      return this.fallbackResponse();
    }
  }

  /** Turn Gradio response text into our message; extract route and format for navigation link. */
  private gradioTextToMessage(text: string): string {
    if (!text) return this.fallbackResponse();
    // Route in backticks: `(/gps)` or `/gps`
    let route = text.match(/`(\/[\w/-]+)`/)?.[1] ?? null;
    // Or markdown link: [/gps](/gps) or [/trip-dashboard](/trip-dashboard)
    if (!route) route = text.match(/\[\s*(\/[\w/-]+)\s*\]\s*\(\s*\/[\w/-]+\s*\)/)?.[1] ?? null;
    if (route) {
      return `Navigate to: **${route}** — use the sidebar or open this route in the app.`;
    }
    return text;
  }

  /** Convert HF API raw result to display string (used by both HTTP and callable paths). */
  private resultToMessage(raw: unknown): string {
    const parsed = this.normalizeHfResult(raw);
    if (!parsed) {
      const rawStr = typeof raw === 'object' ? JSON.stringify(raw) : String(raw);
      console.warn('[FleetSaathi AI] Unexpected API response (connection OK, shape not recognized):', raw);
      return 'Model returned an unexpected format. Check browser console (F12) for raw response. Raw: ' +
        (rawStr.length > 200 ? rawStr.slice(0, 200) + '…' : rawStr);
    }
    const { label } = parsed;
    if (label.startsWith('/') || (label.length > 2 && !/^LABEL_\d+$/.test(label))) {
      return label.startsWith('/')
        ? `Navigate to: **${label}** — use the sidebar or open this route in the app.`
        : label;
    }
    const index = this.parseLabelIndex(label);
    if (index >= 0 && index < this.responseByIndex.length) {
      const response = this.responseByIndex[index];
      return response.startsWith('/')
        ? `Navigate to: **${response}** — use the sidebar or open this route in the app.`
        : response;
    }
    console.warn('[FleetSaathi AI] Label index out of range:', { label, index, mapLength: this.responseByIndex.length });
    return `Model returned label "${label}" (index ${index}) but response map has ${this.responseByIndex.length} entries. Check that training_data_fleetsaathi.json matches the model.`;
  }

  /** Normalize HF API response: label/score (classification), or Page/Route/Value (generation-style) */
  private normalizeHfResult(raw: unknown): { label: string; score?: number } | null {
    if (!raw) return null;
    if (Array.isArray(raw) && raw.length > 0) {
      const first = raw[0];
      if (first && typeof first.label !== 'undefined') return { label: String(first.label), score: first.score };
      return null;
    }
    if (typeof raw !== 'object' || raw === null) return null;
    const o = raw as Record<string, unknown>;
    if (typeof o['label'] !== 'undefined') {
      return { label: String(o['label']), score: o['score'] as number | undefined };
    }
    // Hugging Face generation-style: Page, Route, or Value as the response text
    const text = (o['Route'] ?? o['route'] ?? o['Page'] ?? o['page'] ?? o['Value'] ?? o['value']) as string | undefined;
    if (typeof text === 'string' && text.trim()) {
      return { label: text.trim(), score: (o['Confidence'] ?? o['confidence']) as number | undefined };
    }
    return null;
  }

  private parseLabelIndex(label: string): number {
    if (typeof label !== 'string') return -1;
    const match = label.match(/LABEL_(\d+)/);
    return match ? parseInt(match[1], 10) : -1;
  }

  private logError(err: unknown): void {
    const code = (err as { code?: string })?.code;
    const message = (err as { message?: string })?.message;
    console.error('[FleetSaathi AI] Request failed:', { code, message, err });
  }

  /** Direct call to Hugging Face Inference API when Firebase fails (e.g. key not set in production). CORS may block in browser. */
  private tryDirectHf(userMessage: string): Observable<string> {
    const key = (environment as { huggingFaceApiKey?: string })?.huggingFaceApiKey?.trim();
    if (!key) return of('');
    const url = 'https://router.huggingface.co/models/viditshah36/FleetSaathi';
    return this.http.post<unknown>(url, { inputs: userMessage.trim() }, {
      headers: { Authorization: `Bearer ${key}` },
    }).pipe(
      map((raw) => {
        const parsed = this.normalizeHfResult(raw);
        if (!parsed) return this.fallbackResponse();
        const { label } = parsed;
        if (label.startsWith('/') || (label.length > 2 && !/^LABEL_\d+$/.test(label))) {
          return label.startsWith('/') ? `Navigate to: **${label}** — use the sidebar or open this route in the app.` : label;
        }
        const index = this.parseLabelIndex(label);
        if (index >= 0 && index < this.responseByIndex.length) {
          const response = this.responseByIndex[index];
          return response.startsWith('/') ? `Navigate to: **${response}** — use the sidebar or open this route in the app.` : response;
        }
        return this.fallbackResponse();
      }),
      catchError(() => of(''))
    );
  }

  private getUserFriendlyFirebaseError(err: unknown): string {
    const code = (err as { code?: string })?.code ?? '';
    const message = (err as { message?: string })?.message?.trim() || '';
    // Never show raw error codes to the user
    const isCodeLike = (s: string) => /^(internal|unavailable|permission-denied|invalid-argument|failed-precondition|not-found)$/i.test(s) || s.startsWith('functions/');
    const friendly = message && !isCodeLike(message) ? message : null;

    if (code === 'functions/unavailable') {
      return friendly || 'The model is loading. Please try again in a few seconds.';
    }
    if (code === 'functions/permission-denied' || code === 'functions/failed-precondition') {
      return friendly || 'AI chat is not configured. Please add a Hugging Face API key in Firebase (functions config or HF_API_KEY).';
    }
    if (code === 'functions/not-found') {
      return friendly || 'Model not found. Check that viditshah36/FleetSaathi exists on Hugging Face.';
    }
    if (code === 'functions/internal' || code === 'functions/invalid-argument') {
      return friendly || 'AI service error. Check Firebase Functions logs and browser console (F12) for details.';
    }
    return friendly || 'Could not reach the AI service. Check browser console (F12) for connection details.';
  }

  private fallbackResponse(): string {
    return "I couldn't process that right now. You can try asking things like: \"Where is GPS?\", \"What does the Document module do?\", or \"Take me to trip dashboard.\"";
  }
}
