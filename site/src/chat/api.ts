/** Client for POST /api/chat (NDJSON stream; see api/chat.ts for the protocol). */
import type { Card, Msg } from './store';

export const LIMITS = { userChars: 1000, assistantChars: 3000, messages: 40, totalChars: 24000 } as const;

export class ChatError extends Error {
  constructor(
    public code: 'network' | 'busy' | 'upstream' | 'rate_limited' | 'conversation_too_long' | 'bad_request' | 'aborted',
  ) {
    super(code);
  }
}

export interface Wire {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Turns the visible transcript into what the server accepts: text only, starting and ending
 * with the visitor, strictly alternating. A hand-over card becomes a short assistant note so
 * the model knows the request was already sent.
 */
export function toWire(msgs: Msg[]): Wire[] {
  const out: Wire[] = [];
  const push = (role: Wire['role'], text: string) => {
    text = text.trim();
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last.role === role) {
      last.content = `${last.content}\n\n${text}`;
      // Two visitor messages in a row (an unanswered one, then another): keep the newest if too long.
      if (role === 'user' && last.content.length > LIMITS.userChars) last.content = text.slice(0, LIMITS.userChars);
    } else out.push({ role, content: text });
  };
  for (const m of msgs) {
    if (m.role === 'user') push('user', m.text);
    else if (m.role === 'assistant') push('assistant', m.text);
    else if (m.role === 'card') push('assistant', `(סיכום הבקשה הוצג למבקר והועבר לאלירן${m.card.emailed ? ' במייל' : ''}.)`);
  }
  while (out.length && out[0].role !== 'user') out.shift();
  for (const w of out) if (w.role === 'assistant' && w.content.length > LIMITS.assistantChars) w.content = w.content.slice(0, LIMITS.assistantChars);
  return out;
}

export function wireTooLong(w: Wire[]) {
  return w.length > LIMITS.messages || w.reduce((n, m) => n + m.content.length, 0) > LIMITS.totalChars;
}

export type Outcome = 'done' | 'not_configured';

export async function streamChat(
  messages: Wire[],
  submitted: boolean,
  h: { signal: AbortSignal; onText: (d: string) => void; onCard: (c: Card) => void },
): Promise<Outcome> {
  let res: Response;
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, submitted }),
      signal: h.signal,
    });
  } catch {
    throw new ChatError(h.signal.aborted ? 'aborted' : 'network');
  }
  if (!res.ok) {
    // 404: no function deployed (static preview); 503 not_configured: no API key. Both → demo mode.
    if (res.status === 404) return 'not_configured';
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    if (body.error === 'not_configured') return 'not_configured';
    if (res.status === 429) throw new ChatError('rate_limited');
    if (body.error === 'conversation_too_long' || body.error === 'message_too_long' || res.status === 413) throw new ChatError('conversation_too_long');
    if (res.status === 400) throw new ChatError('bad_request');
    throw new ChatError('upstream');
  }
  if (!res.body) throw new ChatError('network');

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let done = false;
  const handle = (line: string) => {
    if (!line.trim()) return;
    let e: { t?: string; d?: string; code?: string } & Partial<Card>;
    try {
      e = JSON.parse(line);
    } catch {
      return;
    }
    if (e.t === 'text' && typeof e.d === 'string') h.onText(e.d);
    else if (e.t === 'inquiry' && typeof e.whatsapp === 'string' && Array.isArray(e.fields)) {
      h.onCard({ emailed: !!e.emailed, whatsapp: e.whatsapp, fields: e.fields, summary: String(e.summary ?? '') });
    } else if (e.t === 'error') throw new ChatError(e.code === 'busy' ? 'busy' : 'upstream');
    else if (e.t === 'done') done = true;
  };
  try {
    for (;;) {
      const { value, done: end } = await reader.read();
      if (end) break;
      buf += dec.decode(value, { stream: true });
      let i: number;
      while ((i = buf.indexOf('\n')) >= 0) {
        handle(buf.slice(0, i));
        buf = buf.slice(i + 1);
      }
    }
    handle(buf);
  } catch (err) {
    if (err instanceof ChatError) throw err;
    throw new ChatError(h.signal.aborted ? 'aborted' : 'network');
  }
  if (!done) throw new ChatError('network');
  return 'done';
}
