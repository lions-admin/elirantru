/**
 * The chat window (lazy chunk). Opened by launcher.ts on any a[href="#contact"].
 * A modal dialog: pauses the site's smooth scroll, makes the page inert, traps focus,
 * Esc closes, focus returns to the launcher. Assistant text streams into the log; the
 * finished reply is announced once through a polite live region.
 */
import css from './chat.css?inline';
import { CONFIG } from '../data/config';
import { ChatError, streamChat, toWire, wireTooLong } from './api';
import { demoStep } from './demo';
import { load, save, type Card, type Msg, type State } from './store';
import { T } from './text';

const WA = `https://wa.me/${CONFIG.contact.whatsapp}`;

const ICON = {
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>',
  // RTL: "send" points left.
  send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6m5-6l-6 6 6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.2z"/></svg>',
};

type El = HTMLElement;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
}

/** The model is asked for plain text; strip stray markdown emphasis and headings anyway. */
const plain = (s: string) => s.replace(/\*\*|__/g, '').replace(/^#{1,4}\s+/gm, '');

const scroll = () => window.eliran?.scroll;

class ChatUI {
  root: El;
  dialog: El;
  log: El;
  status: El;
  input: HTMLTextAreaElement;
  sendBtn: HTMLButtonElement;
  state: State;
  launcher: HTMLElement | null = null;
  abort: AbortController | null = null;
  streaming = false;
  isOpen = false;
  inerted: Element[] = [];
  /** Element of the assistant message currently streaming, and its message. */
  live: { el: El; msg: Extract<Msg, { role: 'assistant' }> } | null = null;
  raf = 0;
  error: { el: El } | null = null;

  constructor() {
    const style = h('style', { id: 'ec-style' });
    style.textContent = css;
    document.head.append(style);

    this.state = load();
    this.root = h('div', { class: 'ec-root', 'data-lenis-prevent': '', hidden: '' });
    const scrim = h('div', { class: 'ec-scrim' });
    scrim.addEventListener('click', () => this.close());

    this.dialog = h('section', {
      class: 'ec',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'ec-title',
      'aria-describedby': 'ec-note',
      tabindex: '-1',
      lang: 'he',
      dir: 'rtl',
    });

    const head = h('header', { class: 'ec-head' });
    const titles = h('div', { class: 'ec-titles' });
    titles.append(h('h2', { class: 'ec-title', id: 'ec-title' }, T.title), h('p', { class: 'ec-sub' }, T.subtitle));
    const closeBtn = h('button', { type: 'button', class: 'ec-close', 'aria-label': T.close });
    closeBtn.innerHTML = ICON.close;
    closeBtn.addEventListener('click', () => this.close());
    head.append(titles, closeBtn);

    const note = h('p', { class: 'ec-note', id: 'ec-note' }, T.note + ' ');
    note.append(h('a', { href: WA, target: '_blank', rel: 'noopener' }, T.noteLink));

    // Not a live region itself: streaming would flood screen readers. Finished replies go to `status`.
    this.log = h('div', { class: 'ec-log', role: 'region', 'aria-label': T.log, tabindex: '0' });
    this.status = h('div', { class: 'vh', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });

    const form = h('form', { class: 'ec-form' }) as HTMLFormElement;
    const label = h('label', { class: 'vh', for: 'ec-input' }, T.inputLabel);
    this.input = h('textarea', {
      id: 'ec-input',
      class: 'ec-input',
      rows: '1',
      maxlength: '1000',
      // rtl, not auto: an empty dir=auto field resolves to LTR, which put the Hebrew placeholder at the left with
      // its ellipsis on the wrong side (and clipped it in WebKit). Typed Latin text still runs LTR per paragraph
      // (unicode-bidi: plaintext in chat.css).
      dir: 'rtl',
      enterkeyhint: 'send',
      autocomplete: 'off',
      placeholder: T.placeholder,
    }) as HTMLTextAreaElement;
    this.sendBtn = h('button', { type: 'submit', class: 'ec-send' }) as HTMLButtonElement;
    form.append(label, this.input, this.sendBtn);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.streaming) this.abort?.abort();
      else this.send(this.input.value);
    });
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (!this.streaming) this.send(this.input.value);
      }
    });
    this.input.addEventListener('input', () => this.autosize());
    // On-screen keyboard: keep the latest message in view once the visual viewport has shrunk.
    this.input.addEventListener('focus', () => window.setTimeout(() => this.scrollLog(true), 350));

    this.dialog.append(head, note, this.log, this.status, form);
    this.root.append(scrim, this.dialog);
    this.root.addEventListener('keydown', (e) => this.onKey(e));
    document.body.append(this.root);

    this.renderAll();
    this.setControls();
  }

  /* ---------------- open / close ---------------- */

  open(launcher: HTMLElement) {
    this.launcher = launcher;
    if (this.isOpen) return;
    this.isOpen = true;
    for (const el of Array.from(document.body.children)) {
      if (el !== this.root && !(el as HTMLElement).inert && el.tagName !== 'SCRIPT') {
        (el as HTMLElement).inert = true;
        this.inerted.push(el);
      }
    }
    scroll()?.pause();
    document.documentElement.classList.add('ec-open');
    this.root.hidden = false;
    this.watchViewport(true);
    this.scrollLog(true);
    // Touch devices: don't pop the keyboard over the greeting; focus the dialog instead.
    const coarse = matchMedia('(pointer: coarse)').matches;
    requestAnimationFrame(() => (coarse ? this.dialog : this.input).focus({ preventScroll: true }));
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.hidden = true;
    for (const el of this.inerted) (el as HTMLElement).inert = false;
    this.inerted = [];
    this.watchViewport(false);
    document.documentElement.classList.remove('ec-open');
    scroll()?.resume();
    this.launcher?.focus({ preventScroll: true });
  }

  private vv = () => {
    const v = window.visualViewport;
    if (!v) return;
    this.root.style.setProperty('--ec-top', `${v.offsetTop}px`);
    this.root.style.setProperty('--ec-vh', `${v.height}px`);
    this.root.classList.toggle('ec-kb', window.innerHeight - v.height > 120);
    if (document.activeElement === this.input) this.scrollLog(true);
  };

  private watchViewport(on: boolean) {
    const v = window.visualViewport;
    if (!v) return;
    const m = on ? 'addEventListener' : 'removeEventListener';
    v[m]('resize', this.vv);
    v[m]('scroll', this.vv);
    if (on) this.vv();
  }

  private onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      this.close();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = Array.from(
      this.dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), textarea, [tabindex="0"]'),
    ).filter((el) => el.getClientRects().length > 0);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === this.dialog)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  /* ---------------- rendering ---------------- */

  private renderAll() {
    this.log.replaceChildren();
    this.live = null;
    this.error = null;
    this.log.append(h('p', { class: 'ec-msg ec-a', dir: 'auto' }, T.greeting));
    if (!this.state.msgs.some((m) => m.role === 'user')) this.log.append(this.starters());
    for (const m of this.state.msgs) this.log.append(this.renderMsg(m));
  }

  private starters() {
    const ul = h('ul', { class: 'ec-starters', 'aria-label': T.startersLabel });
    for (const s of T.starters) {
      const li = h('li');
      const b = h('button', { type: 'button', class: 'ec-starter' }, s);
      b.addEventListener('click', () => this.send(s));
      li.append(b);
      ul.append(li);
    }
    return ul;
  }

  private renderMsg(m: Msg): El {
    if (m.role === 'user') return h('p', { class: 'ec-msg ec-u', dir: 'auto' }, m.text);
    if (m.role === 'note') return h('p', { class: 'ec-sys', dir: 'auto' }, m.text);
    if (m.role === 'card') return this.renderCard(m.card);
    const el = h('p', { class: 'ec-msg ec-a', dir: 'auto' }, plain(m.text));
    if (m.stopped) el.append(h('span', { class: 'ec-stopped' }, T.stopped));
    return el;
  }

  private renderCard(c: Card): El {
    const id = `ec-card-${Math.random().toString(36).slice(2, 8)}`;
    const card = h('div', { class: 'ec-card', role: 'group', 'aria-labelledby': id });
    card.append(h('h3', { id }, T.cardTitle));
    const dl = h('dl');
    for (const f of c.fields) {
      // dd inherits RTL (aligned with its label); the value is its own bidi isolate (a phone number stays LTR).
      const dd = h('dd');
      dd.append(h('bdi', {}, f.value));
      const row = h('div', { class: 'ec-row' });
      row.append(h('dt', {}, f.label), dd);
      dl.append(row);
    }
    card.append(dl);
    if (c.summary) card.append(h('p', { class: 'ec-card-sum', dir: 'auto' }, c.summary));
    // Independent facts on their own rows; each status has a shape as well as a colour.
    const st = h('ul', { class: 'ec-status' });
    const fact = (title: string, pill: string, tone: string, detail?: string) => {
      const li = h('li');
      const head = h('div', { class: 'ec-status-head' });
      head.append(h('span', {}, title), h('span', { class: `ec-pill ${tone}` }, pill));
      li.append(head);
      if (detail) li.append(h('p', {}, detail));
      st.append(li);
    };
    if (c.emailed) fact(T.statusMail, T.statusSent, 'ec-pill--ok', T.cardEmailed);
    else {
      fact(T.statusMail, T.statusNotSent, '');
      fact(T.statusWa, T.statusWaiting, 'ec-pill--pending', T.cardWaOnly);
    }
    card.append(st);
    const wa = h('a', { class: 'ec-wa', href: c.whatsapp, target: '_blank', rel: 'noopener' });
    wa.innerHTML = ICON.wa;
    wa.append(h('span', {}, T.cardWa));
    card.append(wa);
    return card;
  }

  private add(m: Msg) {
    this.state.msgs.push(m);
    const el = this.renderMsg(m);
    this.log.querySelector('.ec-starters')?.remove();
    this.log.append(el);
    this.scrollLog(true);
    return el;
  }

  private nearBottom() {
    return this.log.scrollHeight - this.log.scrollTop - this.log.clientHeight < 80;
  }

  private scrollLog(force = false) {
    if (force || this.nearBottom()) this.log.scrollTop = this.log.scrollHeight;
  }

  private announce(text: string) {
    this.status.textContent = '';
    window.setTimeout(() => (this.status.textContent = text), 60);
  }

  private setControls() {
    const s = this.streaming;
    this.sendBtn.dataset.mode = s ? 'stop' : 'send';
    this.sendBtn.innerHTML = s ? ICON.stop : ICON.send;
    this.sendBtn.setAttribute('aria-label', s ? T.stop : T.send);
    this.log.setAttribute('aria-busy', String(s));
  }

  private autosize() {
    this.input.style.height = 'auto';
    this.input.style.height = `${Math.min(this.input.scrollHeight + 2, 132)}px`;
  }

  private typing() {
    const el = h('div', { class: 'ec-msg ec-a ec-typing', 'aria-hidden': 'true' });
    el.append(h('i'), h('i'), h('i'));
    this.log.append(el);
    this.scrollLog(true);
    this.status.textContent = T.thinking;
    return el;
  }

  private showError(code: ChatError['code'], retry: boolean) {
    this.error?.el.remove();
    const msg =
      code === 'rate_limited' ? T.errRate : code === 'conversation_too_long' ? T.errLong : code === 'busy' ? T.errBusy : T.errNetwork;
    const el = h('div', { class: 'ec-err', role: 'alert' });
    el.append(h('span', {}, msg));
    if (retry) {
      const b = h('button', { type: 'button' }, T.retry);
      b.addEventListener('click', () => {
        el.remove();
        this.error = null;
        this.runAI();
      });
      el.append(b);
    }
    el.append(h('a', { href: WA, target: '_blank', rel: 'noopener' }, T.noteLink));
    this.log.append(el);
    this.error = { el };
    this.scrollLog(true);
  }

  /* ---------------- conversation ---------------- */

  send(raw: string) {
    const text = raw.trim().slice(0, 1000);
    if (!text || this.streaming) return;
    this.error?.el.remove();
    this.error = null;
    this.input.value = '';
    this.autosize();
    this.add({ role: 'user', text });
    save(this.state);
    if (this.state.mode === 'demo') this.runDemo(text);
    else this.runAI();
  }

  private runDemo(text: string) {
    const s = this.state;
    // First demo turn: a typed question instead of a kind of evening -> ask for the kind first.
    if (s.demo.step === 'type' && !/ארוח|אירוע|סדנ|יום הולדת|dinner|event|workshop/i.test(text)) {
      this.reply(T.demo.type);
      return;
    }
    const r = demoStep(s, text);
    if (r.card) {
      s.submitted = true;
      this.add({ role: 'card', card: r.card });
    }
    this.reply(r.text);
  }

  private reply(text: string) {
    this.add({ role: 'assistant', text });
    save(this.state);
    this.announce(text);
  }

  /** Drop what a failed attempt left behind, so the transcript ends with the visitor again. */
  private trimFailed() {
    const m = this.state.msgs;
    while (m.length && m[m.length - 1].role === 'assistant') m.pop();
  }

  async runAI() {
    if (this.streaming) return;
    const wire = toWire(this.state.msgs);
    if (!wire.length || wire[wire.length - 1].role !== 'user') return;
    if (wireTooLong(wire)) {
      this.showError('conversation_too_long', false);
      return;
    }
    this.streaming = true;
    this.setControls();
    const typingEl = this.typing();
    const ctrl = (this.abort = new AbortController());
    let current: Extract<Msg, { role: 'assistant' }> | null = null;
    const spoken: string[] = [];

    const flush = () => {
      this.raf = 0;
      if (this.live) {
        this.live.el.textContent = plain(this.live.msg.text);
        this.scrollLog();
      }
    };
    const onText = (d: string) => {
      typingEl.remove();
      if (!current) {
        current = { role: 'assistant', text: '' };
        const el = this.add(current);
        this.live = { el, msg: current };
      }
      current.text += d;
      if (!this.raf) this.raf = requestAnimationFrame(flush);
    };
    const onCard = (c: Card) => {
      typingEl.remove();
      if (current) {
        flush();
        spoken.push(current.text);
      }
      current = null;
      this.live = null;
      this.state.submitted = true;
      this.add({ role: 'card', card: c });
      spoken.push(T.cardAnnounce + (c.emailed ? T.cardEmailed : T.cardWaOnly));
      save(this.state);
    };

    try {
      const outcome = await streamChat(wire, this.state.submitted, { signal: ctrl.signal, onText, onCard });
      typingEl.remove();
      if (this.raf) cancelAnimationFrame(this.raf);
      flush();
      if (outcome === 'not_configured') {
        this.state.mode = 'demo';
        this.add({ role: 'note', text: T.demoNote });
        this.streaming = false;
        const lastUser = [...this.state.msgs].reverse().find((m) => m.role === 'user');
        this.runDemo(lastUser && lastUser.role === 'user' ? lastUser.text : '');
        this.announce(`${T.demoNote} ${this.lastAssistantText()}`);
      } else {
        if (current) spoken.push((current as { text: string }).text);
        if (spoken.length) this.announce(plain(spoken.join(' ')));
      }
    } catch (err) {
      typingEl.remove();
      if (this.raf) cancelAnimationFrame(this.raf);
      flush();
      const code = err instanceof ChatError ? err.code : 'network';
      if (code === 'aborted') {
        if (current && (current as { text: string }).text) {
          (current as { stopped?: boolean }).stopped = true;
          this.live?.el.append(h('span', { class: 'ec-stopped' }, T.stopped));
        } else this.trimFailed();
        this.announce(T.stopped);
      } else {
        // A failed reply's partial text is dropped so the transcript ends with the visitor and can be retried.
        const lastIsCard = this.state.msgs[this.state.msgs.length - 1]?.role === 'card';
        const retryable = code !== 'conversation_too_long' && code !== 'bad_request' && !lastIsCard;
        if (retryable) this.trimFailed();
        this.renderAll();
        this.showError(code, retryable);
      }
    } finally {
      this.live = null;
      this.abort = null;
      this.streaming = false;
      this.setControls();
      save(this.state);
    }
  }

  private lastAssistantText() {
    const m = [...this.state.msgs].reverse().find((x) => x.role === 'assistant');
    return m && m.role === 'assistant' ? m.text : '';
  }
}

let ui: ChatUI | null = null;

export function openChat(launcher: HTMLElement) {
  (ui ??= new ChatUI()).open(launcher);
}
