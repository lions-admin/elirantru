/**
 * Form errors (styles/components/forms.css), progressive: forms submit normally without JS.
 * For a form marked `data-validate`:
 *  - on submit, every invalid field gets .field--error, aria-invalid and its message (the element with
 *    `data-error-for="<input id>"`, revealed); an error summary (`[data-error-summary]` inside the form)
 *    lists links to them and receives focus. Submission is stopped only when something is invalid.
 *  - a field's error clears as soon as its value becomes valid, and the summary updates or disappears
 *    (pitfall 12: no stale errors).
 * Messages: the field's `data-error` attribute, else the browser's validationMessage.
 */
type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

export function initForms(root: ParentNode = document): void {
  for (const form of root.querySelectorAll<HTMLFormElement>('form[data-validate]')) {
    form.noValidate = true;
    const summary = form.querySelector<HTMLElement>('[data-error-summary]');
    const controls = () => Array.from(form.elements).filter((el): el is Control => 'validity' in el && (el as Control).willValidate);

    const show = (c: Control, on: boolean) => {
      const field = c.closest('.field');
      const msg = form.querySelector<HTMLElement>(`[data-error-for="${c.id}"]`);
      field?.classList.toggle('field--error', on);
      if (on) c.setAttribute('aria-invalid', 'true');
      else c.removeAttribute('aria-invalid');
      if (msg) {
        msg.hidden = !on;
        if (on) msg.textContent = c.dataset.error || c.validationMessage;
        const ids = new Set((c.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
        if (on) ids.add(msg.id);
        else ids.delete(msg.id);
        c.setAttribute('aria-describedby', Array.from(ids).join(' '));
      }
    };

    const renderSummary = (bad: Control[], focus: boolean) => {
      if (!summary) return;
      const list = summary.querySelector('ul');
      if (!bad.length) {
        summary.hidden = true;
        return;
      }
      if (list) {
        list.replaceChildren(
          ...bad.map((c) => {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.href = `#${c.id}`;
            a.textContent = c.dataset.error || c.validationMessage;
            a.addEventListener('click', (e) => {
              e.preventDefault();
              c.focus();
            });
            li.append(a);
            return li;
          }),
        );
      }
      summary.hidden = false;
      if (focus) summary.focus();
    };

    form.addEventListener('submit', (e) => {
      const bad = controls().filter((c) => !c.checkValidity());
      for (const c of controls()) show(c, bad.includes(c));
      if (bad.length) {
        e.preventDefault();
        renderSummary(bad, true);
      } else if (summary) summary.hidden = true;
    });

    form.addEventListener('input', (e) => {
      const c = e.target as Control;
      if (!('validity' in c) || c.getAttribute('aria-invalid') !== 'true') return;
      if (c.checkValidity()) {
        show(c, false);
        renderSummary(controls().filter((x) => x.getAttribute('aria-invalid') === 'true'), false);
      }
    });
  }
}
