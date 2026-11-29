/* Admin dashboard: VISUAL INTERFACE ONLY.
 * - No authentication, no server, no writes. Edits are not saved anywhere.
 * - Partner enquiries shown here are the demo form entries stored in THIS browser.
 * - Do not deploy admin.html publicly. Real admin needs server-side auth and
 *   role checks (see README, "Admin"). */
(function () {
  const { $, $$, esc, fmt, icon, inbox, toast, LOGO, MEDIA } = window.TPIKUI;
  const { TOURS, DESTINATIONS } = window.TPIK;
  const root = $('#admin-root');
  const local = ['localhost', '127.0.0.1', ''].includes(location.hostname);

  function gate() {
    root.innerHTML = `<div class="admin-gate"><div class="form-card">
      <p class="eyebrow">Admin preview</p>
      <h1 class="display" style="font-size:40px">Not secured. <em style="color:var(--gold-ink)">Demo only.</em></h1>
      <p class="muted">This is a visual interface for managing tours, stops, media, prices, orders and enquiries. It has no login, saves nothing and is not connected to any data store.</p>
      ${local ? '' : `<div class="notice notice-warn" style="margin:16px 0">${icon('lock')}<span><strong>This page is being served from ${esc(location.hostname)}.</strong> Remove admin.html from any public deployment until real authentication is in place.</span></div>`}
      <button class="btn btn-gold" type="button" id="enter">View the demo interface</button>
      <p class="small muted" style="margin:14px 0 0"><a href="index.html">Back to the website</a></p>
    </div></div>`;
    $('#enter').addEventListener('click', () => { sessionStorage.setItem('tpik:admin-demo', '1'); shell(); });
  }

  const SECTIONS = [
    ['overview', 'Overview', 'star'], ['tours', 'Tours', 'route'], ['stops', 'Stops', 'pin'],
    ['videos', 'Videos', 'video'], ['audio', 'Audio', 'audio'], ['prices', 'Prices', 'brand'],
    ['orders', 'Orders', 'lock'], ['enquiries', 'Partner enquiries', 'hotel']
  ];
  let current = 'overview';

  function shell() {
    const enq = inbox.all();
    root.innerHTML = `<div class="admin-shell">
      <aside class="admin-side" aria-label="Admin sections">
        <a class="brand" href="index.html">${LOGO}<span class="brand-word">This Place <em>I Know</em></span></a>
        <ul class="admin-nav" role="tablist" aria-orientation="vertical">${SECTIONS.map(([k, l, i]) => `<li><button type="button" role="tab" data-sec="${k}" aria-selected="${k === current}" aria-controls="admin-main">${icon(i)}${l}${k === 'enquiries' && enq.length ? `<span class="count">${enq.length}</span>` : ''}</button></li>`).join('')}</ul>
      </aside>
      <main class="admin-main" id="admin-main" role="tabpanel" tabindex="-1">
        <div class="admin-banner" role="note">${icon('lock')}<span><strong>Demo interface.</strong> Not secured, not connected, nothing is saved. Sample data only.</span></div>
        <div id="sec"></div>
      </main>
    </div>`;
    $$('[data-sec]').forEach((b) => b.addEventListener('click', () => { current = b.dataset.sec; $$('[data-sec]').forEach((x) => x.setAttribute('aria-selected', x === b)); render(); $('#admin-main').focus(); }));
    render();
  }

  const statusPill = (s) => s === 'published' ? '<span class="status pub">Published</span>' : '<span class="status soon">Coming soon</span>';
  const head = (h, sub, action = '') => `<div class="admin-head"><div><p class="eyebrow">Admin</p><h1>${h}</h1>${sub ? `<p class="muted" style="margin:6px 0 0">${sub}</p>` : ''}</div>${action}</div>`;
  const notSaved = () => toast('Not saved. This admin is a demo with no backend.');
  const stopRows = () => TOURS.flatMap((t) => t.stops.map((s) => ({ t, s })));

  function render() {
    const host = $('#sec');
    const enq = inbox.all();
    const views = {
      overview: () => `${head('Overview', 'A snapshot of the sample catalogue.')}
        <dl class="kpis">
          <div class="kpi"><dt>Published tours</dt><dd>${TOURS.filter((t) => t.status === 'published').length}</dd><p class="sub">${TOURS.filter((t) => t.status !== 'published').length} coming soon</p></div>
          <div class="kpi"><dt>Stops drafted</dt><dd>${stopRows().length}</dd><p class="sub">Scripts need fact-checking</p></div>
          <div class="kpi"><dt>Orders</dt><dd>0</dd><p class="sub">Payments not connected</p></div>
          <div class="kpi"><dt>Demo enquiries</dt><dd>${enq.length}</dd><p class="sub">Stored in this browser</p></div>
        </dl>
        <div class="panel"><div class="panel-head"><h2>Destinations</h2></div><div class="table-wrap"><table class="data"><thead><tr><th scope="col">Destination</th><th scope="col">Region</th><th scope="col">Status</th><th scope="col">Tours</th></tr></thead><tbody>
          ${DESTINATIONS.map((d) => `<tr><td><strong>${esc(d.name)}</strong></td><td>${esc(d.region)}</td><td>${statusPill(d.status)}</td><td>${TOURS.filter((t) => t.destination === d.id).length}</td></tr>`).join('')}
        </tbody></table></div></div>`,
      tours: () => `${head('Tours', 'Every tour in the sample catalogue.', `<button class="btn btn-sm" type="button" data-ns>New tour</button>`)}
        <div class="panel"><div class="table-wrap"><table class="data"><thead><tr><th scope="col">Tour</th><th scope="col">Location</th><th scope="col">Theme</th><th scope="col">Status</th><th scope="col">Duration</th><th scope="col">Distance</th><th scope="col">Stops</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>
          ${TOURS.map((t) => `<tr><td><strong>${esc(t.title)}</strong></td><td>${esc(t.area)}</td><td>${esc(t.theme)}</td><td>${statusPill(t.status)}</td><td>${fmt.durationShort(t.durationMin)}</td><td>${t.distanceKm == null ? '<span class="status draft">Unverified</span>' : t.distanceKm + ' km'}</td><td>${t.stops.length}</td><td><a class="link-quiet" href="tour.html?t=${t.id}">View</a></td></tr>`).join('')}
        </tbody></table></div></div>`,
      stops: () => `${head('Stops', 'Stop list per tour. Narration is draft until fact-checked.')}
        ${TOURS.filter((t) => t.stops.length).map((t) => `<div class="panel"><div class="panel-head"><h2>${esc(t.title)}</h2><button class="btn btn-ghost btn-sm" type="button" data-ns>Add stop</button></div><div class="table-wrap"><table class="data"><thead><tr><th scope="col">#</th><th scope="col">Stop</th><th scope="col">Script</th><th scope="col">Challenge</th><th scope="col">Directions</th></tr></thead><tbody>
          ${t.stops.map((s) => `<tr><td>${s.n}</td><td><strong>${esc(s.name)}</strong></td><td><span class="status draft">Draft</span></td><td>${esc(s.challenge)}</td><td><span class="status draft">Needs survey</span></td></tr>`).join('')}
        </tbody></table></div></div>`).join('')}`,
      videos: () => `${head('Videos', 'Stop films. Upload targets are placeholders; nothing is uploaded.')}
        <div class="panel"><div class="upload-zone">${icon('video')}<p><strong>Drag a film here</strong><br>Uploads need secure storage and signed URLs. Not connected.</p><button class="btn btn-sm" type="button" disabled>Choose file</button></div>
        <div class="table-wrap"><table class="data"><thead><tr><th scope="col">Stop</th><th scope="col">File key</th><th scope="col">Status</th></tr></thead><tbody>
          ${stopRows().map(({ t, s }) => { const k = `${t.id}-${s.n}`; const has = (MEDIA.stopVideos || []).includes(k); return `<tr><td>${esc(t.title)} · ${s.n}. ${esc(s.name)}</td><td><code>${k}.mp4</code></td><td>${has ? '<span class="status pub">Uploaded</span>' : '<span class="status draft">Missing</span>'}</td></tr>`; }).join('')}
        </tbody></table></div></div>`,
      audio: () => `${head('Audio', 'Narration recordings per stop.')}
        <div class="panel"><div class="upload-zone">${icon('audio')}<p><strong>Drag an audio file here</strong><br>Not connected.</p><button class="btn btn-sm" type="button" disabled>Choose file</button></div>
        <div class="table-wrap"><table class="data"><thead><tr><th scope="col">Stop</th><th scope="col">Script</th><th scope="col">Recording</th><th scope="col">Transcript</th></tr></thead><tbody>
          ${stopRows().map(({ t, s }) => `<tr><td>${esc(t.title)} · ${s.n}. ${esc(s.name)}</td><td><span class="status draft">Draft</span></td><td><span class="status draft">Not recorded</span></td><td><span class="status pub">From script</span></td></tr>`).join('')}
        </tbody></table></div></div>`,
      prices: () => `${head('Prices', 'Edit prices for published tours. Changes are not saved.', `<button class="btn btn-gold btn-sm" type="button" data-ns>Save changes</button>`)}
        <div class="panel"><div class="table-wrap"><table class="data"><thead><tr><th scope="col">Tour</th><th scope="col">Status</th><th scope="col">Price (GBP)</th></tr></thead><tbody>
          ${TOURS.map((t) => `<tr><td><strong>${esc(t.title)}</strong></td><td>${statusPill(t.status)}</td><td><label class="sr-only" for="p-${t.id}">Price for ${esc(t.title)}</label><input id="p-${t.id}" type="number" step="0.01" min="0" inputmode="decimal" value="${t.price ?? ''}" placeholder="TBC" ${t.status === 'published' ? '' : 'disabled'}></td></tr>`).join('')}
        </tbody></table></div></div>`,
      orders: () => `${head('Orders', '')}
        <div class="panel"><div class="admin-empty">${icon('lock')}<h2 class="display" style="font-size:30px">No orders</h2><p>Payments are not connected, so there are no orders to show. Once a payment provider is live, orders will be listed here from the server.</p></div></div>`,
      enquiries: () => `${head('Partner enquiries', 'Form entries submitted in this browser during the demo.', enq.length ? `<button class="btn btn-ghost btn-sm" type="button" id="clear-inbox">Clear demo entries</button>` : '')}
        <div class="panel">${enq.length ? `<div class="table-wrap"><table class="data"><thead><tr><th scope="col">When</th><th scope="col">Type</th><th scope="col">From</th><th scope="col">Details</th></tr></thead><tbody>
          ${enq.map((e) => `<tr><td>${new Date(e.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</td><td><span class="status ${e.type === 'contact' ? 'pub' : 'soon'}">${esc(e.type)}</span></td><td>${esc(e.data.name || '')} ${esc(e.data.email || '')}</td><td>${esc(e.data.topic ? e.data.topic + ': ' : '')}${esc(e.data.organisation ? '(' + e.data.organisation + ') ' : '')}${esc(e.data.message || e.data.context || '')}</td></tr>`).join('')}
        </tbody></table></div>` : `<div class="admin-empty">${icon('hotel')}<h2 class="display" style="font-size:30px">No enquiries yet</h2><p>Submit the <a href="contact.html?topic=partner">contact form</a> or a newsletter sign-up in this browser and it will appear here.</p></div>`}</div>`
    };
    host.innerHTML = views[current]();
    $$('[data-ns]', host).forEach((b) => b.addEventListener('click', notSaved));
    $$('input', host).forEach((i) => i.addEventListener('change', notSaved));
    const c = $('#clear-inbox'); if (c) c.addEventListener('click', () => { window.TPIKUI.store.set('inbox', []); shell(); });
  }

  if (sessionStorage.getItem('tpik:admin-demo') === '1') shell(); else gate();
})();
