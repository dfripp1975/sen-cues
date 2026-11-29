/* Account templates (NO real authentication) + My Tours demo library. */
(function () {
  const { $, $$, esc, fmt, mediaHTML, library, store, icon, toast } = window.TPIKUI;
  const { TOURS } = window.TPIK;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Tabs
  const tabs = $$('.auth-tabs [role=tab]');
  function sel(tab, focus) {
    tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; document.getElementById(t.getAttribute('aria-controls')).hidden = !on; });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => sel(t));
    t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); sel(tabs[(i + 1) % 2], true); } });
  });
  if (location.hash === '#register') sel(tabs[1]);

  // Forms validate, then explain honestly that no account exists.
  $$('#pane-in, #pane-up').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let bad = null;
      $$('input', form).forEach((i) => {
        const err = i.closest('.field')?.querySelector('.err');
        let m = '';
        if (i.required && (i.type === 'checkbox' ? !i.checked : !i.value.trim())) m = 'Please fill this in.';
        else if (i.type === 'email' && !EMAIL.test(i.value.trim())) m = 'Please enter an email address like name@example.com.';
        else if (i.minLength > 0 && i.value.length < i.minLength) m = `Please use at least ${i.minLength} characters.`;
        i.toggleAttribute('aria-invalid', !!m);
        if (err) err.textContent = m;
        if (m && !bad) bad = i;
      });
      const msg = $('[data-auth-msg]', form);
      if (bad) { bad.focus(); msg.textContent = ''; return; }
      msg.textContent = 'Accounts are not connected yet, so nothing was checked or created. Your demo library below works without signing in.';
    });
  });
  $$('[data-demo-link]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); toast('Password reset is not connected in this preview.'); }));

  // Library
  function render() {
    const ids = library.all();
    const host = $('#library');
    if (!ids.length) {
      host.innerHTML = `<div class="empty">${icon('route')}<h3>No tours yet</h3><p>When you add a tour, it will appear here, ready to open on your phone.</p><a class="btn" href="explore.html">Explore experiences</a></div>`;
      return;
    }
    host.innerHTML = ids.map((id) => {
      const t = TOURS.find((x) => x.id === id);
      if (!t) return '';
      const p = store.get('progress:' + id, { visited: [] });
      const pct = Math.round(((p.visited || []).length / t.stops.length) * 100);
      return `<article class="library-item">
        <div class="thumb">${mediaHTML(t.id, t.scene, '', { route: false })}</div>
        <div><h3>${esc(t.title)}</h3><p class="muted small" style="margin:0">${esc(t.area)} · ${fmt.durationShort(t.durationMin)}</p>
          <div class="progress-line" role="progressbar" aria-label="Tour progress" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
          <p class="small muted" style="margin:6px 0 0">${pct ? pct + '% explored' : 'Not started'}</p></div>
        <div class="actions btn-row"><a class="btn btn-gold btn-sm" href="player.html?t=${t.id}">${pct ? 'Continue' : 'Start tour'}</a><button class="btn btn-ghost btn-sm" type="button" data-remove="${t.id}">Remove</button></div>
      </article>`;
    }).join('');
    $$('[data-remove]', host).forEach((b) => b.addEventListener('click', () => { library.remove(b.dataset.remove); toast('Removed from your demo library.'); render(); }));
  }
  render();
})();
