/**
 * submit_inquiry: the one tool the assistant has. It validates what the model collected,
 * emails it to Eliran through Resend (when configured) and builds a wa.me link with the
 * same summary prefilled for the visitor.
 */
import type Anthropic from '@anthropic-ai/sdk';
import { CONFIG } from '../../src/data/config.js';

export const EVENT_TYPES = {
  private_dinner: 'ארוחה פרטית',
  personal_event: 'אירוע אישי',
  workshop: 'סדנה בטבע',
  other: 'אחר',
} as const;
export type EventType = keyof typeof EVENT_TYPES;

export interface Inquiry {
  name: string;
  phone: string;
  /** YYYY-MM-DD or "flexible" */
  date: string;
  /** Free text on purpose: "12", "בערך 20", "15–18". */
  guests: string;
  location: string;
  event_type: EventType;
  notes: string;
  summary: string;
}

/**
 * Strict schema. No length or pattern keywords: strict tool use accepts only a subset of
 * JSON Schema, so the limits live in the descriptions and in validateInquiry() below.
 */
export const SUBMIT_INQUIRY_TOOL: Anthropic.Beta.BetaTool = {
  name: 'submit_inquiry',
  description:
    'Hand the planned evening over to Eliran. Call it once, only after the visitor has given their name and phone ' +
    'number and has confirmed the summary you showed them. Eliran receives it by email; the visitor gets a WhatsApp ' +
    'link with the same summary. Never call it twice in one conversation.',
  strict: true,
  eager_input_streaming: true,
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['name', 'phone', 'date', 'guests', 'location', 'event_type', 'notes', 'summary'],
    properties: {
      name: { type: 'string', description: "Visitor's name as they wrote it (max 80 characters)." },
      phone: { type: 'string', description: 'Phone number as the visitor wrote it, digits with optional +, spaces or dashes.' },
      date: {
        type: 'string',
        description: 'Date of the evening as YYYY-MM-DD, or the exact word "flexible" when there is no fixed date yet.',
      },
      guests: { type: 'string', description: 'Number of guests as the visitor said it, e.g. "12" or "בערך 20" (max 40 characters).' },
      location: { type: 'string', description: 'Place or area of the evening (max 120 characters). Empty string if unknown.' },
      event_type: { type: 'string', enum: Object.keys(EVENT_TYPES), description: 'Kind of evening.' },
      notes: {
        type: 'string',
        description: 'Preferences, dietary needs and allergies exactly as the visitor stated them, and anything else Eliran should know (max 800 characters). Empty string if none.',
      },
      summary: { type: 'string', description: 'Two or three short Hebrew sentences summarising the evening for Eliran (max 500 characters).' },
    },
  },
};

const LIMITS = { name: 80, phone: 24, date: 20, guests: 40, location: 120, notes: 800, summary: 500 } as const;

export type Validation = { ok: true; value: Inquiry } | { ok: false; errors: string[] };

/** Strips control characters (keeps newlines in notes/summary) and trims. */
function clean(s: string, multiline: boolean) {
  const re = multiline ? /[\u0000-\u0009\u000B-\u001F\u007F‪-‮⁦-⁩]/g : /[\u0000-\u001F\u007F‪-‮⁦-⁩]/g;
  return s.replace(re, ' ').replace(/[ \t]+/g, ' ').trim();
}

export function validateInquiry(input: unknown, today: string): Validation {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, errors: ['input must be an object'] };
  const o = input as Record<string, unknown>;
  const allowed = new Set(Object.keys(LIMITS).concat('event_type'));
  for (const k of Object.keys(o)) if (!allowed.has(k)) errors.push(`unknown field: ${k}`);

  const str = (k: keyof typeof LIMITS, required: boolean, multiline = false) => {
    const v = o[k];
    if (typeof v !== 'string') {
      errors.push(`${k}: must be a string`);
      return '';
    }
    const c = clean(v, multiline);
    if (required && !c) errors.push(`${k}: required`);
    if (c.length > LIMITS[k]) errors.push(`${k}: longer than ${LIMITS[k]} characters`);
    return c;
  };

  const name = str('name', true);
  const phoneRaw = str('phone', true);
  const date = str('date', true);
  const guests = str('guests', true);
  const location = str('location', false);
  const notes = str('notes', false, true);
  const summary = str('summary', true, true);

  const digits = phoneRaw.replace(/[\s\-().]/g, '');
  if (phoneRaw && !/^\+?\d{9,15}$/.test(digits)) errors.push('phone: not a valid phone number');

  if (date && date !== 'flexible') {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    const d = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
    if (!m || !d || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) errors.push('date: must be YYYY-MM-DD or "flexible"');
    else if (date < today) errors.push('date: is in the past');
  }

  const et = o.event_type;
  if (typeof et !== 'string' || !(et in EVENT_TYPES)) errors.push(`event_type: must be one of ${Object.keys(EVENT_TYPES).join(', ')}`);

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: { name, phone: phoneRaw, date, guests, location, event_type: et as EventType, notes, summary },
  };
}

/** "2026-12-24" -> "24.12.2026"; "flexible" -> "גמיש". */
export function formatDate(date: string) {
  if (date === 'flexible') return 'גמיש';
  const [y, m, d] = date.split('-');
  return `${+d}.${+m}.${y}`;
}

/** The Hebrew lines shared by the email and the WhatsApp text. */
export function summaryLines(q: Inquiry) {
  const lines = [
    `סוג הערב: ${EVENT_TYPES[q.event_type]}`,
    `תאריך: ${formatDate(q.date)}`,
    `אורחים: ${q.guests}`,
  ];
  if (q.location) lines.push(`מקום: ${q.location}`);
  if (q.notes) lines.push(`הערות: ${q.notes}`);
  return lines;
}

export function whatsappText(q: Inquiry) {
  return [`שלום אלירן, כאן ${q.name}. אשמח לתאם ערב:`, ...summaryLines(q).map((l) => `• ${l}`), '', q.summary].join('\n');
}

export function whatsappLink(q: Inquiry, number = CONFIG.contact.whatsapp) {
  return `https://wa.me/${number}?text=${encodeURIComponent(whatsappText(q))}`;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function emailContent(q: Inquiry) {
  const rows: [string, string][] = [
    ['שם', q.name],
    ['טלפון', q.phone],
    ['סוג הערב', EVENT_TYPES[q.event_type]],
    ['תאריך', formatDate(q.date)],
    ['אורחים', q.guests],
    ['מקום', q.location || '—'],
    ['הערות', q.notes || '—'],
  ];
  const subject = `בקשה לערב: ${q.name} · ${formatDate(q.date)} · ${q.guests} אורחים`;
  const text = [
    'בקשה חדשה מהצ׳ט באתר.',
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    'סיכום:',
    q.summary,
    '',
    'נאסף על ידי עוזר AI. לא נמסר לפונה מחיר ולא אושר תאריך.',
  ].join('\n');
  const html =
    `<div dir="rtl" lang="he" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#121110">` +
    `<p>בקשה חדשה מהצ׳ט באתר.</p><table cellpadding="4" style="border-collapse:collapse">` +
    rows.map(([k, v]) => `<tr><th align="right" valign="top">${esc(k)}</th><td dir="auto">${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('') +
    `</table><p><strong>סיכום:</strong><br>${esc(q.summary).replace(/\n/g, '<br>')}</p>` +
    `<p style="color:#777;font-size:13px">נאסף על ידי עוזר AI. לא נמסר לפונה מחיר ולא אושר תאריך.</p></div>`;
  return { subject, text, html };
}

export interface MailEnv {
  RESEND_API_KEY?: string;
  LEADS_EMAIL_FROM?: string;
  LEADS_EMAIL_TO?: string;
}

export type EmailResult = { status: 'sent'; id?: string } | { status: 'skipped'; reason: string } | { status: 'failed'; reason: string };

export async function sendEmail(q: Inquiry, env: MailEnv, fetchImpl: typeof fetch = fetch): Promise<EmailResult> {
  if (!env.RESEND_API_KEY || !env.LEADS_EMAIL_FROM) return { status: 'skipped', reason: 'email is not configured' };
  const { subject, text, html } = emailContent(q);
  try {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.LEADS_EMAIL_FROM, to: [env.LEADS_EMAIL_TO || CONFIG.contact.email], subject, text, html }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { status: 'failed', reason: `resend responded ${res.status}` };
    const body = (await res.json().catch(() => ({}))) as { id?: string };
    return { status: 'sent', id: body.id };
  } catch (e) {
    return { status: 'failed', reason: e instanceof Error ? e.name : 'network error' };
  }
}

/** What the client renders as the hand-over card. */
export interface InquiryEvent {
  t: 'inquiry';
  emailed: boolean;
  whatsapp: string;
  fields: { label: string; value: string }[];
  summary: string;
}

export interface InquiryOutcome {
  /** Sent back to the model as the tool_result. */
  toolResult: string;
  isError: boolean;
  /** Sent to the client; absent when validation failed. */
  event?: InquiryEvent;
}

/**
 * Runs the tool. `alreadySubmitted` enforces one hand-over per conversation; the caller
 * decides it from the conversation state and the per-IP counter.
 */
export async function handleInquiry(
  input: unknown,
  opts: { env: MailEnv; today: string; alreadySubmitted: boolean; fetchImpl?: typeof fetch },
): Promise<InquiryOutcome> {
  if (opts.alreadySubmitted) {
    return {
      isError: true,
      toolResult:
        'Not sent: a request was already handed over in this conversation. Tell the visitor that Eliran already has their request, ' +
        'and that any change can be added on WhatsApp.',
    };
  }
  const v = validateInquiry(input, opts.today);
  if (!v.ok) {
    return {
      isError: true,
      toolResult: `Not sent. Fix these fields, asking the visitor where needed, then call the tool again: ${v.errors.join('; ')}`,
    };
  }
  const q = v.value;
  const mail = await sendEmail(q, opts.env, opts.fetchImpl);
  const link = whatsappLink(q);
  const emailLine =
    mail.status === 'sent'
      ? 'The request was emailed to Eliran.'
      : `The request was NOT emailed (${mail.reason}). Do not say it was emailed; tell the visitor to send it with the WhatsApp button below.`;
  return {
    isError: false,
    toolResult:
      `${emailLine} The visitor now sees a summary card with a WhatsApp button that has the summary prefilled. ` +
      'Close with one or two short sentences: Eliran will reply personally with an offer. No price, no promise of availability.',
    event: {
      t: 'inquiry',
      emailed: mail.status === 'sent',
      whatsapp: link,
      fields: [
        { label: 'שם', value: q.name },
        { label: 'טלפון', value: q.phone },
        ...summaryLines(q).map((l) => {
          const i = l.indexOf(': ');
          return { label: l.slice(0, i), value: l.slice(i + 2) };
        }),
      ],
      summary: q.summary,
    },
  };
}
