/**
 * Abuse limits for /api/chat. This endpoint spends the client's money, so every request is
 * bounded before it reaches the model.
 *
 * The rate limiter is in-memory, per function instance: best effort only. Vercel runs
 * several instances and recycles them, so a determined caller can exceed these numbers.
 * For real protection add, in this order: a Vercel Firewall rate-limit rule on /api/chat
 * (no code), a shared counter (Upstash Redis / Vercel KV via the Marketplace) keyed by IP,
 * BotID on the endpoint, and a monthly spend limit on the Anthropic workspace.
 */

export const LIMITS = {
  /** Raw request body. */
  bodyBytes: 48_000,
  /** One visitor message. Mirrored in the client (textarea maxlength). */
  userChars: 1_000,
  /** One assistant message as echoed back by the client. */
  assistantChars: 3_000,
  /** Messages in a conversation (user + assistant). */
  messages: 40,
  /** All message text in a conversation. */
  totalChars: 24_000,
  /** Output cap per model call (thinking counts toward it). */
  maxTokens: 1_500,
  /** Model calls per request: reply, plus one more after the tool result. */
  modelCalls: 3,
} as const;

export const RATE = {
  perMinute: 8,
  perHour: 60,
  inquiriesPerHour: 3,
} as const;

type Bucket = number[];
const hits = new Map<string, Bucket>();
const inquiries = new Map<string, Bucket>();

function prune(b: Bucket, now: number, windowMs: number) {
  while (b.length && b[0] <= now - windowMs) b.shift();
}

function sweep(map: Map<string, Bucket>, now: number) {
  if (map.size < 5_000) return;
  for (const [k, b] of map) {
    prune(b, now, 3_600_000);
    if (!b.length) map.delete(k);
  }
}

/** Records a request; returns seconds to wait when over the limit. */
export function rateLimit(ip: string, now = Date.now()): { ok: true } | { ok: false; retryAfter: number } {
  sweep(hits, now);
  const b = hits.get(ip) ?? [];
  prune(b, now, 3_600_000);
  const lastMinute = b.filter((t) => t > now - 60_000);
  if (lastMinute.length >= RATE.perMinute) return { ok: false, retryAfter: Math.ceil((lastMinute[0] + 60_000 - now) / 1000) };
  if (b.length >= RATE.perHour) return { ok: false, retryAfter: Math.ceil((b[0] + 3_600_000 - now) / 1000) };
  b.push(now);
  hits.set(ip, b);
  return { ok: true };
}

export function inquiryAllowed(ip: string, now = Date.now()) {
  const b = inquiries.get(ip) ?? [];
  prune(b, now, 3_600_000);
  return b.length < RATE.inquiriesPerHour;
}

export function recordInquiry(ip: string, now = Date.now()) {
  sweep(inquiries, now);
  const b = inquiries.get(ip) ?? [];
  b.push(now);
  inquiries.set(ip, b);
}

/** Test hook. */
export function resetRateLimits() {
  hits.clear();
  inquiries.clear();
}

export function clientIp(req: Request) {
  // On Vercel, x-real-ip / x-forwarded-for are set by the edge and not taken from the client.
  return req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

/**
 * Same-origin only. Browsers always send Origin on a cross-site POST and on same-origin
 * fetch POSTs; a request without it is not from the site. Extra origins (a preview domain,
 * a custom domain served by another project) can be listed in CHAT_ALLOWED_ORIGINS.
 */
export function originAllowed(req: Request, extra = ''): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  let o: URL;
  try {
    o = new URL(origin);
  } catch {
    return false;
  }
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (host && o.host === host) return true;
  const allowed = extra
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  return allowed.includes(o.origin);
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
  /** The client already showed a hand-over card in this conversation. */
  submitted: boolean;
}

export type Parsed = { ok: true; value: ChatRequest } | { ok: false; error: string };

/**
 * Validates the conversation the client sends. The client keeps the transcript (text only)
 * and sends it whole each turn; it must start and end with the visitor and alternate.
 */
export function parseChatRequest(raw: string): Parsed {
  if (raw.length > LIMITS.bodyBytes) return { ok: false, error: 'too_large' };
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'bad_json' };
  }
  if (!body || typeof body !== 'object') return { ok: false, error: 'bad_request' };
  const b = body as Record<string, unknown>;
  if (!Array.isArray(b.messages) || b.messages.length === 0) return { ok: false, error: 'bad_request' };
  if (b.messages.length > LIMITS.messages) return { ok: false, error: 'conversation_too_long' };
  let total = 0;
  const messages: ChatMessage[] = [];
  for (let i = 0; i < b.messages.length; i++) {
    const m = b.messages[i] as Record<string, unknown>;
    const role = i % 2 === 0 ? 'user' : 'assistant';
    if (!m || m.role !== role || typeof m.content !== 'string') return { ok: false, error: 'bad_request' };
    const content = m.content.replace(/\u0000/g, '').trim();
    if (!content) return { ok: false, error: 'bad_request' };
    if (content.length > (role === 'user' ? LIMITS.userChars : LIMITS.assistantChars)) return { ok: false, error: 'message_too_long' };
    total += content.length;
    messages.push({ role, content });
  }
  if (messages[messages.length - 1].role !== 'user') return { ok: false, error: 'bad_request' };
  if (total > LIMITS.totalChars) return { ok: false, error: 'conversation_too_long' };
  return { ok: true, value: { messages, submitted: b.submitted === true } };
}
