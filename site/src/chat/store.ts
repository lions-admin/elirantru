/** Conversation state, kept in sessionStorage: survives closing the window and reloads in the tab, not across days. */

export interface CardField {
  label: string;
  value: string;
}
export interface Card {
  emailed: boolean;
  whatsapp: string;
  fields: CardField[];
  summary: string;
}

export type Msg =
  | { role: 'user'; text: string }
  | { role: 'assistant'; text: string; stopped?: boolean }
  | { role: 'card'; card: Card }
  | { role: 'note'; text: string };

export type DemoStep = 'type' | 'date' | 'guests' | 'place' | 'notes' | 'name' | 'done';

export interface State {
  v: 1;
  t: number;
  mode: 'ai' | 'demo';
  msgs: Msg[];
  /** A hand-over card was shown: at most one per conversation. */
  submitted: boolean;
  demo: { step: DemoStep; data: Record<string, string> };
}

const KEY = 'eliran-chat-v1';
const MAX_AGE = 12 * 3600_000;

export function fresh(): State {
  return { v: 1, t: Date.now(), mode: 'ai', msgs: [], submitted: false, demo: { step: 'type', data: {} } };
}

export function load(): State {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return fresh();
    const s = JSON.parse(raw) as State;
    if (s.v !== 1 || !Array.isArray(s.msgs) || Date.now() - s.t > MAX_AGE) return fresh();
    return s;
  } catch {
    return fresh();
  }
}

export function save(s: State) {
  try {
    s.t = Date.now();
    sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode / quota: the conversation just won't survive a reload */
  }
}
