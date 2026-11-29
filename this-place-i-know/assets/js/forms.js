/* Demo forms: accessible validation + honest success states.
 * Any <form data-demo-form="type"> is handled here. Submissions are NOT sent
 * anywhere: they are stored in this browser (localStorage) so the admin
 * dashboard demo can show them. Replace submitDemo() with a real API call
 * (for example a Supabase insert or a form service) when the backend exists. */
(function () {
  const { $, $$, inbox, icon, esc } = window.TPIKUI;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function errFor(input) {
    let el = input.closest('.field')?.querySelector('.err');
    return el || null;
  }
  function validate(form) {
    let first = null;
    $$('input, select, textarea', form).forEach((input) => {
      if (input.type === 'hidden' || input.disabled) return;
      let msg = '';
      const v = (input.type === 'checkbox' ? input.checked : input.value.trim());
      if (input.required && !v) msg = input.dataset.msg || 'Please fill this in.';
      else if (input.type === 'email' && input.value && !EMAIL.test(input.value.trim())) msg = 'Please enter an email address like name@example.com.';
      else if (input.minLength > 0 && input.value && input.value.trim().length < input.minLength) msg = `Please write at least ${input.minLength} characters.`;
      const e = errFor(input);
      if (msg) {
        input.setAttribute('aria-invalid', 'true');
        if (e) { e.textContent = msg; input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), e.id].filter(Boolean).join(' ')); }
        first = first || input;
      } else {
        input.removeAttribute('aria-invalid');
        if (e) e.textContent = '';
      }
    });
    return first;
  }

  async function submitDemo(type, data) {
    // Simulated latency so the loading state can be seen and tested.
    await new Promise((r) => setTimeout(r, 700));
    inbox.add({ type, data });
    return { ok: true };
  }

  $$('form[data-demo-form]').forEach((form, fi) => {
    form.noValidate = true;
    // Give every error slot an id for aria-describedby.
    $$('.err', form).forEach((e, i) => { if (!e.id) e.id = `err-${fi}-${i}`; e.setAttribute('aria-live', 'polite'); });
    form.addEventListener('input', (ev) => { if (ev.target.getAttribute('aria-invalid') === 'true') validate(form); });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const type = form.dataset.demoForm;
      // Newsletter: single input, inline status line.
      if (type === 'newsletter' || type === 'interest') {
        const input = $('input[type=email]', form);
        const status = form.parentElement.querySelector('[data-form-status]');
        if (!EMAIL.test(input.value.trim())) {
          input.setAttribute('aria-invalid', 'true');
          if (status) { status.textContent = 'Please enter an email address like name@example.com.'; status.setAttribute('role', 'alert'); }
          input.focus();
          return;
        }
        input.removeAttribute('aria-invalid');
        const btn = $('button[type=submit]', form);
        btn.disabled = true; btn.textContent = 'Saving';
        const extra = form.dataset.context ? { context: form.dataset.context } : {};
        await submitDemo(type, { email: input.value.trim(), ...extra });
        btn.textContent = 'Saved';
        if (status) { status.removeAttribute('role'); status.setAttribute('role', 'status'); status.textContent = 'Thanks. In this preview your email is saved in this browser only. We will connect a mailing list before launch.'; }
        form.reset();
        setTimeout(() => { btn.disabled = false; btn.textContent = type === 'interest' ? 'Notify me' : 'Sign up'; }, 2400);
        return;
      }
      const bad = validate(form);
      if (bad) { bad.focus(); const sum = $('[data-form-summary]', form); if (sum) sum.textContent = 'Please check the highlighted fields.'; return; }
      const btn = $('button[type=submit]', form);
      const label = btn.textContent;
      btn.disabled = true; btn.textContent = 'Sending';
      const data = Object.fromEntries(new FormData(form).entries());
      try {
        await submitDemo(type, data);
        const card = form.closest('[data-form-host]') || form;
        card.innerHTML = `<div class="form-success" role="status" tabindex="-1"><div class="tick">${icon('check')}</div><h2 class="display" style="font-size:36px">Thank you${data.name ? ', ' + esc(String(data.name).split(' ')[0]) : ''}.</h2><p class="muted">Your message is saved in this browser for the demo. <strong>It has not been sent to anyone yet</strong>, because the enquiry backend is not connected.</p><p class="muted small">Need to reach us now? Use the email address shown on this page.</p></div>`;
        card.querySelector('.form-success').focus();
      } catch (e) {
        btn.disabled = false; btn.textContent = label;
        const sum = $('[data-form-summary]', form);
        if (sum) sum.textContent = 'Something went wrong saving your message. Please try again.';
      }
    });
  });
})();
