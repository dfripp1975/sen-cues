/* Explore: working search, filters, sort, URL sync, mobile filter sheet,
 * plus loading, empty and error states. Runs on the sample data in data.js. */
(function () {
  const { $, $$, tourCard, icon, esc, hydrateMedia, initReveal } = window.TPIKUI;
  const { TOURS, DESTINATIONS, THEMES } = window.TPIK || {};
  const results = $('#results');
  const count = $('#result-count');
  const form = $('#filter-form');

  if (!Array.isArray(TOURS)) {
    results.removeAttribute('aria-busy');
    results.innerHTML = `<div class="empty" role="alert" style="grid-column:1/-1">${icon('info')}<h3>We could not load the tours</h3><p>Please refresh the page. If it keeps happening, try again in a few minutes.</p><button class="btn" type="button" onclick="location.reload()">Try again</button></div>`;
    count.textContent = 'Experiences could not be loaded';
    return;
  }

  // Locations that have at least one tour, then themes.
  const locs = DESTINATIONS.filter((d) => TOURS.some((t) => t.destination === d.id));
  $('#f-location').innerHTML = locs.map((d) => `<label class="check"><input type="checkbox" name="location" value="${d.id}"> ${esc(d.name)}</label>`).join('');
  $('#f-theme').innerHTML = THEMES.map((t) => `<label class="check"><input type="checkbox" name="theme" value="${esc(t)}"> ${esc(t)}</label>`).join('');

  // Read initial state from the URL (so homepage chips and search work).
  const params = new URLSearchParams(location.search);
  $('#q').value = params.get('q') || '';
  ['location', 'theme', 'price', 'duration', 'distance'].forEach((k) => params.getAll(k).forEach((v) => { const el = form.querySelector(`input[name="${k}"][value="${CSS.escape(v)}"]`); if (el) el.checked = true; }));
  if (params.get('soon') === '0') form.soon.checked = false;
  if (params.get('sort')) $('#sort').value = params.get('sort');

  const inRange = (v, ranges) => ranges.some((r) => { const [a, b] = r.split('-').map(Number); return v != null && v >= a && v < b; });
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  function state() {
    const fd = new FormData(form);
    return {
      q: $('#q').value.trim(),
      location: fd.getAll('location'), theme: fd.getAll('theme'), price: fd.getAll('price'),
      duration: fd.getAll('duration'), distance: fd.getAll('distance'), soon: form.soon.checked,
      sort: $('#sort').value
    };
  }

  function apply(first) {
    const s = state();
    let list = TOURS.filter((t) => {
      if (!s.soon && t.status !== 'published') return false;
      if (s.location.length && !s.location.includes(t.destination)) return false;
      if (s.theme.length && !s.theme.includes(t.theme)) return false;
      if (s.price.length && !inRange(t.price, s.price)) return false;
      if (s.duration.length && !inRange(t.durationMin, s.duration)) return false;
      if (s.distance.length && !inRange(t.distanceKm, s.distance)) return false;
      if (s.q) {
        const dest = DESTINATIONS.find((d) => d.id === t.destination);
        const hay = norm([t.title, t.area, t.theme, t.strap, dest && dest.name, dest && dest.region, ...t.stops.map((x) => x.name)].join(' '));
        if (!norm(s.q).split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    const live = (t) => (t.status === 'published' ? 0 : 1);
    const nullLast = (v, dir) => (v == null ? Infinity : v * dir);
    const sorters = {
      featured: (a, b) => live(a) - live(b) || (b.featured - a.featured),
      'price-asc': (a, b) => nullLast(a.price, 1) - nullLast(b.price, 1),
      'price-desc': (a, b) => nullLast(a.price, -1) - nullLast(b.price, -1),
      'duration-asc': (a, b) => nullLast(a.durationMin, 1) - nullLast(b.durationMin, 1),
      'duration-desc': (a, b) => nullLast(a.durationMin, -1) - nullLast(b.durationMin, -1)
    };
    list = list.slice().sort(sorters[s.sort] || sorters.featured);

    results.removeAttribute('aria-busy');
    if (!list.length) {
      const distOnly = s.distance.length;
      results.innerHTML = `<div class="empty" style="grid-column:1/-1">${icon('search')}<h3>No experiences match yet</h3><p>${distOnly ? 'No routes have a verified walking distance yet. We publish distances only after each route is walked and measured.' : s.q ? `Nothing matches “${esc(s.q)}”. Try a place name such as London or Greenwich, or clear a filter.` : 'Try removing a filter or two.'}</p><div class="btn-row" style="justify-content:center"><button class="btn" type="button" data-clear>Clear all filters</button><a class="btn btn-ghost" href="contact.html?topic=suggest">Suggest a place</a></div></div>`;
      $('[data-clear]', results).addEventListener('click', clearAll);
    } else {
      results.innerHTML = list.map((t) => `<div data-reveal>${tourCard(t)}</div>`).join('');
      hydrateMedia(results);
      initReveal(results);
    }
    const liveCount = list.filter((t) => t.status === 'published').length;
    count.textContent = `${list.length} experience${list.length === 1 ? '' : 's'}${list.length ? ` (${liveCount} available now)` : ''}`;

    // Active filter chips
    const chips = [];
    if (s.q) chips.push(['q', s.q, `“${s.q}”`]);
    s.location.forEach((v) => chips.push(['location', v, DESTINATIONS.find((d) => d.id === v)?.name || v]));
    s.theme.forEach((v) => chips.push(['theme', v, v]));
    s.price.forEach((v) => chips.push(['price', v, form.querySelector(`[name=price][value="${v}"]`).parentElement.textContent.trim()]));
    s.duration.forEach((v) => chips.push(['duration', v, form.querySelector(`[name=duration][value="${v}"]`).parentElement.textContent.trim()]));
    s.distance.forEach((v) => chips.push(['distance', v, form.querySelector(`[name=distance][value="${v}"]`).parentElement.textContent.trim()]));
    $('#active-filters').innerHTML = chips.map(([k, v, label]) => `<button class="chip" type="button" data-k="${k}" data-v="${esc(v)}" aria-label="Remove filter ${esc(label)}">${esc(label)} ${icon('close')}</button>`).join('');
    const n = chips.filter((c) => c[0] !== 'q').length;
    $('#filter-count').textContent = n ? `(${n})` : '';

    // URL sync (no history spam)
    if (!first) {
      const p = new URLSearchParams();
      if (s.q) p.set('q', s.q);
      ['location', 'theme', 'price', 'duration', 'distance'].forEach((k) => s[k].forEach((v) => p.append(k, v)));
      if (!s.soon) p.set('soon', '0');
      if (s.sort !== 'featured') p.set('sort', s.sort);
      history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
    }
  }

  function clearAll() { form.reset(); form.soon.checked = true; $('#q').value = ''; $('#sort').value = 'featured'; apply(); }

  form.addEventListener('change', () => apply());
  form.addEventListener('reset', () => setTimeout(() => { form.soon.checked = true; apply(); }));
  $('#sort').addEventListener('change', () => apply());
  let deb;
  $('#q').addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(apply, 180); });
  $('#search-form').addEventListener('submit', (e) => { e.preventDefault(); apply(); });
  $('#active-filters').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    if (b.dataset.k === 'q') $('#q').value = '';
    else { const el = form.querySelector(`input[name="${b.dataset.k}"][value="${CSS.escape(b.dataset.v)}"]`); if (el) el.checked = false; }
    apply();
  });

  // Mobile filter sheet
  const sheet = $('#filters'), backdrop = $('#sheet-backdrop'), toggle = $('#filter-toggle');
  function openSheet(open) {
    sheet.classList.toggle('open', open); backdrop.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
    if (open) setTimeout(() => $('#filters-close').focus(), 50); else toggle.focus();
  }
  toggle.addEventListener('click', () => openSheet(true));
  $('#filters-close').addEventListener('click', () => openSheet(false));
  $('#filters-apply').addEventListener('click', () => openSheet(false));
  backdrop.addEventListener('click', () => openSheet(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet.classList.contains('open')) openSheet(false); });

  // Brief loading state so the skeleton is visible and testable.
  setTimeout(() => apply(true), 350);
})();
