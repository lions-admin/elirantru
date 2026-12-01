/**
 * Demo mode: used when /api/chat has no API key (or no function is deployed). A short
 * scripted flow collects the same details and ends with the WhatsApp link. No email.
 */
import { CONFIG } from '../data/config';
import type { Card, DemoStep, State } from './store';
import { T } from './text';

const ORDER: DemoStep[] = ['type', 'date', 'guests', 'place', 'notes', 'name', 'done'];

const isNone = (s: string) => /^(אין|לא|ללא|-|—|no|none)\.?$/i.test(s.trim());

export function demoCard(data: Record<string, string>): Card {
  const L = T.labels;
  const fields = [
    { label: L.name, value: data.name },
    { label: L.type, value: data.type },
    { label: L.date, value: data.date },
    { label: L.guests, value: data.guests },
    { label: L.place, value: data.place },
    ...(data.notes ? [{ label: L.notes, value: data.notes }] : []),
  ].filter((f) => f.value);
  const text = [
    `שלום אלירן, כאן ${data.name}. אשמח לתאם ערב:`,
    ...fields.filter((f) => f.label !== L.name).map((f) => `• ${f.label}: ${f.value}`),
  ].join('\n');
  return {
    emailed: false,
    whatsapp: `https://wa.me/${CONFIG.contact.whatsapp}?text=${encodeURIComponent(text)}`,
    fields,
    summary: '',
  };
}

/** Records the visitor's answer for the current step and returns the next assistant line. */
export function demoStep(s: State, input: string): { text: string; card?: Card } {
  const step = s.demo.step;
  if (step === 'done') return { text: T.demo.after };
  const value = input.trim().slice(0, 300);
  s.demo.data[step] = step === 'notes' && isNone(value) ? '' : value;
  const next = ORDER[ORDER.indexOf(step) + 1];
  s.demo.step = next;
  if (next === 'done') return { text: T.demo.done, card: demoCard(s.demo.data) };
  return { text: T.demo[next] };
}
