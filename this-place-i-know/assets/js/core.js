/*
 * This Place I Know: shared components and helpers
 * Header, footer, media slots, illustrated placeholder scenes, tour cards,
 * reveal-on-scroll, FAQ accordions, toasts and the demo library store.
 */
(function () {
  const D = window.TPIK;
  const M = window.TPIK_MEDIA || { images: [], stopVideos: [] };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Formatting ---------- */
  const fmt = {
    price: (p) => (p == null ? 'Price TBC' : '£' + p.toFixed(2)),
    duration: (m) => (m == null ? 'Duration TBC' : m >= 60 ? `${Math.floor(m / 60)} hr${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : m + ' min'),
    durationShort: (m) => (m == null ? 'TBC' : m + ' min'),
    distance: (k) => (k == null ? 'Distance not yet verified' : k + ' km'),
    stops: (n) => (n == null ? 'Stops TBC' : n + ' stops')
  };

  /* ---------- Brand mark (placeholder location pin; swap for the real logo) ---------- */
  const LOGO = `<svg class="logo-mark" viewBox="0 0 32 40" aria-hidden="true" focusable="false"><path d="M16 1.5C8 1.5 1.5 7.9 1.5 15.8c0 10.4 12.2 21.4 13.6 22.6a1.4 1.4 0 0 0 1.8 0c1.4-1.2 13.6-12.2 13.6-22.6C30.5 7.9 24 1.5 16 1.5Z" fill="currentColor"/><circle cx="16" cy="15.5" r="7.2" fill="var(--charcoal)"/><path d="M14 12.2v6.6l5.4-3.3Z" fill="currentColor"/></svg>`;

  /* ---------- Header ---------- */
  const NAV = [
    ['explore.html', 'Explore'],
    ['destinations.html', 'Destinations'],
    ['how-it-works.html', 'How it works'],
    ['partners.html', 'For partners'],
    ['our-story.html', 'Our story']
  ];
  function currentPage() {
    const p = location.pathname.split('/').pop() || 'index.html';
    return p;
  }
  function renderHeader() {
    const host = $('#site-header');
    if (!host) return;
    const here = currentPage();
    const tone = document.body.dataset.header || 'dark';
    host.className = 'site-header tone-' + tone;
    host.innerHTML = `
      <a class="skip" href="#main">Skip to content</a>
      <div class="bar">
        <a class="brand" href="index.html" aria-label="This Place I Know, home">${LOGO}<span class="brand-word">This Place <em>I Know</em></span></a>
        <nav class="nav-main" aria-label="Main">
          <ul>${NAV.map(([h, t]) => `<li><a href="${h}"${here === h ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul>
        </nav>
        <div class="bar-actions">
          <a class="link-quiet" href="account.html"${here === 'account.html' ? ' aria-current="page"' : ''}>My Tours</a>
          <a class="btn btn-gold btn-sm" href="explore.html">Find a tour</a>
          <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-menu"><span class="sr-only">Menu</span><span class="menu-lines" aria-hidden="true"></span></button>
        </div>
      </div>
      <div class="mobile-menu" id="mobile-menu" hidden>
        <nav aria-label="Mobile">
          <ul>${[['index.html', 'Home'], ...NAV, ['account.html', 'My Tours'], ['contact.html', 'Contact']].map(([h, t]) => `<li><a href="${h}"${here === h ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul>
          <a class="btn btn-gold btn-block" href="explore.html">Find a tour</a>
        </nav>
      </div>`;
    const btn = $('.menu-btn', host);
    const menu = $('#mobile-menu', host);
    const close = () => { btn.setAttribute('aria-expanded', 'false'); menu.hidden = true; document.body.classList.remove('menu-open'); };
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      menu.hidden = !open;
      document.body.classList.toggle('menu-open', open);
      if (open) $('a', menu).focus();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { close(); btn.focus(); } });
    matchMedia('(min-width: 961px)').addEventListener('change', (e) => e.matches && close());
    const onScroll = () => host.classList.toggle('scrolled', scrollY > 24);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Footer ---------- */
  function renderFooter() {
    const host = $('#site-footer');
    if (!host) return;
    host.className = 'site-footer';
    host.innerHTML = `
      <div class="wrap footer-grid">
        <div class="footer-brand">
          <a class="brand" href="index.html" aria-label="This Place I Know, home">${LOGO}<span class="brand-word">This Place <em>I Know</em></span></a>
          <p class="footer-tag">Discover More. Experience Everywhere.</p>
          <p class="muted small">Self-guided video and audio walking experiences. Launching in London.</p>
        </div>
        <nav aria-label="Experiences"><h2 class="footer-h">Experiences</h2><ul>
          <li><a href="explore.html">Explore all tours</a></li>
          <li><a href="destinations.html">Destinations</a></li>
          <li><a href="destination.html?d=london">London</a></li>
          <li><a href="how-it-works.html">How it works</a></li>
        </ul></nav>
        <nav aria-label="Company"><h2 class="footer-h">Company</h2><ul>
          <li><a href="our-story.html">Our story</a></li>
          <li><a href="partners.html">For partners</a></li>
          <li><a href="contact.html">Contact</a></li>
          <li><a href="account.html">My Tours</a></li>
        </ul></nav>
        <nav aria-label="Legal"><h2 class="footer-h">Legal</h2><ul>
          <li><a href="privacy.html">Privacy</a></li>
          <li><a href="terms.html">Terms</a></li>
          <li><a href="cookies.html">Cookies</a></li>
          <li><a href="accessibility.html">Accessibility</a></li>
          <li><a href="refunds.html">Refunds</a></li>
        </ul></nav>
      </div>
      <div class="wrap footer-base">
        <p class="small muted">&copy; <span data-year></span> This Place I Know. All rights reserved.</p>
        <p class="small muted demo-note"><span class="dot" aria-hidden="true"></span> Preview build: payments, accounts and location features are not live yet.</p>
      </div>`;
    $('[data-year]', host).textContent = new Date().getFullYear();
  }

  /* ---------- Illustrated placeholder scenes ---------- */
  // Each scene: sky tint, horizon glow, landmark motif, water or not. All drawn, nothing photographic.
  const SCENES = {
    london: { tint: '#2a2730', glow: '#b8874a', mark: 'wheel', water: true, seed: 11 },
    soho: { tint: '#2c2430', glow: '#c4884f', mark: 'street', water: false, seed: 23 },
    greenwich: { tint: '#232a2c', glow: '#c99a55', mark: 'dome', water: true, seed: 37 },
    westminster: { tint: '#272631', glow: '#c6924f', mark: 'tower', water: true, seed: 41 },
    canterbury: { tint: '#262a28', glow: '#b99256', mark: 'cathedral', water: false, seed: 53 },
    oxford: { tint: '#27282e', glow: '#c39a5b', mark: 'spires', water: false, seed: 61 },
    bath: { tint: '#2b2a26', glow: '#d0a25e', mark: 'crescent', water: false, seed: 71 },
    york: { tint: '#25272c', glow: '#b48c52', mark: 'minster', water: false, seed: 83 },
    edinburgh: { tint: '#22262d', glow: '#a98a5a', mark: 'castle', water: false, seed: 97 },
    liverpool: { tint: '#232831', glow: '#c08a4e', mark: 'waterfront', water: true, seed: 101 },
    cambridge: { tint: '#242a29', glow: '#c49d5d', mark: 'bridge', water: true, seed: 113 },
    brighton: { tint: '#262a33', glow: '#d2a660', mark: 'pier', water: true, seed: 127 },
    default: { tint: '#24262d', glow: '#c49a55', mark: 'street', water: false, seed: 7 }
  };
  function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

  function landmark(kind, x, base) {
    const g = 'stroke="var(--gold)" stroke-width="2.2" fill="#14161c" stroke-linejoin="round"';
    switch (kind) {
      case 'wheel': {
        const r = 150, cx = x, cy = base - r - 20;
        let spokes = '';
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; spokes += `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * r}" y2="${cy + Math.sin(a) * r}" stroke="var(--gold)" stroke-width="1" opacity=".55"/>`; }
        let pods = '';
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; pods += `<circle cx="${cx + Math.cos(a) * r}" cy="${cy + Math.sin(a) * r}" r="5" fill="var(--gold)" opacity=".85"/>`; }
        return `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--gold)" stroke-width="2.2"/>${spokes}${pods}<path d="M${cx - 60} ${base} L${cx} ${cy} L${cx + 60} ${base}" fill="none" stroke="var(--gold)" stroke-width="2.4"/></g>`;
      }
      case 'tower':
        return `<g><path d="M${x - 34} ${base} V${base - 300} H${x + 34} V${base} Z" ${g}/><path d="M${x - 40} ${base - 300} H${x + 40} V${base - 380} H${x - 40} Z" ${g}/><circle cx="${x}" cy="${base - 340}" r="24" fill="none" stroke="var(--gold)" stroke-width="2"/><path d="M${x - 40} ${base - 380} L${x} ${base - 470} L${x + 40} ${base - 380}" ${g}/><line x1="${x}" y1="${base - 470}" x2="${x}" y2="${base - 500}" stroke="var(--gold)" stroke-width="2"/><path d="M${x + 34} ${base} V${base - 150} H${x + 300} V${base}" ${g}/><path d="M${x + 60} ${base - 150} V${base - 190} M${x + 120} ${base - 150} V${base - 190} M${x + 180} ${base - 150} V${base - 190} M${x + 240} ${base - 150} V${base - 190}" stroke="var(--gold)" stroke-width="2"/></g>`;
      case 'dome':
        return `<g><path d="M${x - 170} ${base} V${base - 120} H${x + 170} V${base} Z" ${g}/><path d="M${x - 90} ${base - 120} V${base - 170} H${x + 90} V${base - 120}" ${g}/><path d="M${x - 80} ${base - 170} A80 80 0 0 1 ${x + 80} ${base - 170} Z" ${g}/><line x1="${x}" y1="${base - 250}" x2="${x}" y2="${base - 290}" stroke="var(--gold)" stroke-width="2"/>${[...Array(7)].map((_, i) => `<line x1="${x - 150 + i * 50}" y1="${base - 110}" x2="${x - 150 + i * 50}" y2="${base}" stroke="var(--gold)" stroke-width="1.2" opacity=".6"/>`).join('')}</g>`;
      case 'cathedral':
      case 'minster': {
        const twin = kind === 'minster';
        return `<g><path d="M${x - 200} ${base} V${base - 150} L${x - 100} ${base - 210} H${x + 100} L${x + 200} ${base - 150} V${base} Z" ${g}/>${twin ? `<path d="M${x - 90} ${base - 210} V${base - 360} H${x - 30} V${base - 210}" ${g}/><path d="M${x + 30} ${base - 210} V${base - 360} H${x + 90} V${base - 210}" ${g}/>` : `<path d="M${x - 40} ${base - 210} V${base - 380} H${x + 40} V${base - 210}" ${g}/><path d="M${x - 40} ${base - 380} L${x} ${base - 440} L${x + 40} ${base - 380}" ${g}/>`}<path d="M${x - 20} ${base} V${base - 60} A20 20 0 0 1 ${x + 20} ${base - 60} V${base}" fill="none" stroke="var(--gold)" stroke-width="2"/></g>`;
      }
      case 'spires':
        return `<g>${[-180, -40, 110].map((o, i) => { const h = [260, 330, 230][i]; return `<path d="M${x + o - 26} ${base} V${base - h} L${x + o} ${base - h - 110} L${x + o + 26} ${base - h} V${base} Z" ${g}/>`; }).join('')}<path d="M${x - 240} ${base} V${base - 120} H${x + 200} V${base}" ${g}/></g>`;
      case 'crescent': {
        let cols = '';
        for (let i = 0; i <= 18; i++) { const a = Math.PI * (0.15 + 0.7 * (i / 18)); const cx = x + Math.cos(a) * -420; const cy = base - 40 - Math.sin(a) * 60; cols += `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 110}" stroke="var(--gold)" stroke-width="1.6" opacity=".8"/>`; }
        return `<g><path d="M${x - 420} ${base} Q${x} ${base - 220} ${x + 420} ${base} Z" fill="#14161c"/><path d="M${x - 380} ${base - 100} Q${x} ${base - 260} ${x + 380} ${base - 100}" fill="none" stroke="var(--gold)" stroke-width="2.2"/><path d="M${x - 400} ${base - 220} Q${x} ${base - 380} ${x + 400} ${base - 220}" fill="none" stroke="var(--gold)" stroke-width="2.2"/>${cols}</g>`;
      }
      case 'castle':
        return `<g><path d="M${x - 330} ${base} Q${x - 120} ${base - 230} ${x + 40} ${base - 210} T${x + 360} ${base}" fill="#14161c" stroke="var(--gold)" stroke-width="1.6"/><path d="M${x - 120} ${base - 205} V${base - 300} H${x + 120} V${base - 205}" ${g}/>${[...Array(7)].map((_, i) => `<rect x="${x - 120 + i * 36}" y="${base - 318}" width="18" height="18" fill="#14161c" stroke="var(--gold)" stroke-width="1.6"/>`).join('')}<path d="M${x - 30} ${base - 300} V${base - 380} H${x + 30} V${base - 300}" ${g}/></g>`;
      case 'waterfront':
        return `<g>${[-210, 0, 200].map((o, i) => { const h = [240, 300, 220][i]; return `<path d="M${x + o - 70} ${base} V${base - h} H${x + o + 70} V${base} Z" ${g}/><path d="M${x + o - 30} ${base - h} V${base - h - 60} H${x + o + 30} V${base - h}" ${g}/><circle cx="${x + o}" cy="${base - h - 30}" r="12" fill="none" stroke="var(--gold)" stroke-width="1.6"/>`; }).join('')}</g>`;
      case 'bridge':
        return `<g><path d="M${x - 320} ${base} V${base - 180} H${x - 160} V${base}" ${g}/><path d="M${x + 160} ${base} V${base - 220} H${x + 340} V${base}" ${g}/><path d="M${x - 200} ${base} Q${x} ${base - 150} ${x + 200} ${base}" fill="none" stroke="var(--gold)" stroke-width="3"/><path d="M${x - 200} ${base - 30} Q${x} ${base - 175} ${x + 200} ${base - 30}" fill="none" stroke="var(--gold)" stroke-width="1.4" opacity=".7"/></g>`;
      case 'pier':
        return `<g><line x1="${x - 360}" y1="${base - 40}" x2="${x + 360}" y2="${base - 40}" stroke="var(--gold)" stroke-width="2.4"/>${[...Array(19)].map((_, i) => `<line x1="${x - 360 + i * 40}" y1="${base - 40}" x2="${x - 360 + i * 40}" y2="${base + 30}" stroke="var(--gold)" stroke-width="1.4" opacity=".7"/>`).join('')}<path d="M${x + 180} ${base - 40} V${base - 120} H${x + 320} V${base - 40}" ${g}/><path d="M${x + 180} ${base - 120} Q${x + 250} ${base - 200} ${x + 320} ${base - 120}" ${g}/></g>`;
      case 'street':
      default: {
        let out = '';
        const r = rng(kind.length * 31 + x);
        for (let i = 0; i < 9; i++) {
          const w = 70 + r() * 50, h = 220 + r() * 200, bx = x - 420 + i * 95;
          out += `<path d="M${bx} ${base} V${base - h} H${bx + w} V${base} Z" fill="#15171d" stroke="var(--gold)" stroke-width="1.2" opacity=".95"/>`;
          for (let wy = base - h + 30; wy < base - 40; wy += 44) for (let wx = bx + 14; wx < bx + w - 14; wx += 26) if (r() > 0.45) out += `<rect x="${wx}" y="${wy}" width="10" height="16" fill="var(--gold)" opacity="${(0.25 + r() * 0.55).toFixed(2)}"/>`;
        }
        out += `<line x1="${x - 300}" y1="${base}" x2="${x - 300}" y2="${base - 150}" stroke="var(--gold)" stroke-width="2"/><circle cx="${x - 300}" cy="${base - 158}" r="9" fill="var(--gold)"/>`;
        return `<g>${out}</g>`;
      }
    }
  }

  function sceneSVG(key, opts = {}) {
    const s = SCENES[key] || SCENES.default;
    const r = rng(s.seed);
    const id = 'sc' + key + Math.floor(r() * 1e6);
    const W = 1600, H = 900, base = s.water ? 690 : 760;
    let far = '';
    for (let x = -40; x < W + 40;) { const w = 40 + r() * 90, h = 60 + r() * 190; far += `<rect x="${x.toFixed(0)}" y="${(base - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}"/>`; x += w + r() * 8; }
    let near = '';
    for (let x = -40; x < W + 40;) { const w = 60 + r() * 120, h = 30 + r() * 110; if (x < 420 || x > 1180) near += `<rect x="${x.toFixed(0)}" y="${(base - h).toFixed(0)}" width="${w.toFixed(0)}" height="${(h + 300).toFixed(0)}"/>`; x += w; }
    let stars = '';
    for (let i = 0; i < 40; i++) stars += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * 380).toFixed(0)}" r="${(r() * 1.4 + 0.3).toFixed(1)}" opacity="${(r() * 0.5 + 0.15).toFixed(2)}"/>`;
    const water = s.water ? `<rect x="0" y="${base}" width="${W}" height="${H - base}" fill="url(#${id}w)"/>${[...Array(14)].map((_, i) => { const y = base + 18 + i * 15; const x = 300 + r() * 900; return `<line x1="${x.toFixed(0)}" y1="${y}" x2="${(x + 60 + r() * 260).toFixed(0)}" y2="${y}" stroke="var(--gold)" stroke-width="1.4" opacity="${(0.12 + r() * 0.3).toFixed(2)}"/>`; }).join('')}` : `<rect x="0" y="${base}" width="${W}" height="${H - base}" fill="#0f1115"/>`;
    const route = opts.route === false ? '' : `<path class="scene-route" d="M120 ${H - 40} C 420 ${base + 30}, 560 ${base - 10}, 800 ${base + 40} S 1260 ${base + 70}, 1500 ${H - 70}" fill="none" stroke="var(--gold)" stroke-width="3" stroke-dasharray="2 14" stroke-linecap="round" opacity=".85"/><g fill="var(--gold)"><circle cx="800" cy="${base + 40}" r="7"/><circle cx="800" cy="${base + 40}" r="16" fill="none" stroke="var(--gold)" stroke-width="1.5" opacity=".5"/></g>`;
    return `<svg class="scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1116"/><stop offset=".55" stop-color="${s.tint}"/><stop offset="1" stop-color="${s.glow}" stop-opacity=".55"/></linearGradient>
        <radialGradient id="${id}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${s.glow}" stop-opacity=".75"/><stop offset="1" stop-color="${s.glow}" stop-opacity="0"/></radialGradient>
        <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.glow}" stop-opacity=".22"/><stop offset="1" stop-color="#0d0f13"/></linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#${id}s)"/>
      <g fill="#fff">${stars}</g>
      <circle cx="${1080 + r() * 160}" cy="${base - 260}" r="320" fill="url(#${id}g)"/>
      <g fill="#1b1d24" opacity=".9">${far}</g>
      ${landmark(s.mark, opts.markX || 800, base)}
      <g fill="#0f1115">${near}</g>
      ${water}
      ${route}
    </svg>`;
  }

  /* ---------- Media slots: real image if listed in the manifest, else the scene ---------- */
  function mediaHTML(key, scene, alt, opts = {}) {
    const has = (M.images || []).includes(key);
    if (has) {
      const eager = opts.eager ? ' fetchpriority="high"' : ' loading="lazy"';
      return `<img src="assets/img/${esc(key)}.jpg" alt="${esc(alt || '')}" decoding="async"${eager}>`;
    }
    return sceneSVG(scene || key, opts) + (alt ? `<span class="sr-only">${esc(alt)}</span>` : '');
  }
  function hydrateMedia(root = document) {
    $$('[data-media]', root).forEach((el) => {
      if (el.dataset.hydrated) return;
      el.dataset.hydrated = '1';
      el.insertAdjacentHTML('afterbegin', mediaHTML(el.dataset.media, el.dataset.scene, el.dataset.alt, { route: el.dataset.route !== 'false', eager: el.dataset.eager === 'true', markX: +el.dataset.markX || 0 }));
    });
  }

  /* ---------- Tour card ---------- */
  function tourCard(t, opts = {}) {
    const dest = D.DESTINATIONS.find((d) => d.id === t.destination);
    const soon = t.status !== 'published';
    return `<article class="tour-card${soon ? ' is-soon' : ''}${opts.large ? ' is-large' : ''}">
      <a class="tour-card-link" href="tour.html?t=${t.id}" aria-label="${esc(t.title)}${soon ? ', coming soon' : ', ' + fmt.price(t.price)}">
        <div class="tour-card-media">${mediaHTML(t.id, t.scene, '')}
          <span class="badge ${soon ? 'badge-soon' : 'badge-live'}">${soon ? 'Coming soon' : 'Available'}</span>
          ${soon ? '' : '<span class="play-chip" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Preview</span>'}
        </div>
        <div class="tour-card-body">
          <p class="eyebrow">${esc(dest ? dest.name : '')} · ${esc(t.theme)}</p>
          <h3 class="tour-card-title">${esc(t.title)}</h3>
          <p class="tour-card-strap">${esc(t.strap)}</p>
          <ul class="meta-row" aria-label="Tour details">
            <li>${icon('clock')}${fmt.durationShort(t.durationMin)}</li>
            <li>${icon('pin')}${fmt.stops(t.stopsCount)}</li>
            <li>${icon('route')}${t.distanceKm == null ? 'Distance TBC' : t.distanceKm + ' km'}</li>
          </ul>
          <div class="tour-card-foot"><span class="price">${soon ? 'Coming soon' : fmt.price(t.price)}</span><span class="arrow" aria-hidden="true">${icon('arrow')}</span></div>
        </div>
      </a>
    </article>`;
  }

  /* ---------- Icons ---------- */
  const ICONS = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor" stroke="none"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
    audio: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    map: '<path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
    read: '<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2Z"/><path d="M8 7h6M8 11h6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    chevronL: '<path d="m15 6-6 6 6 6"/>',
    chevronR: '<path d="m9 6 6 6-6 6"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6Z"/>',
    walk: '<circle cx="13" cy="4" r="2"/><path d="m9 21 2-6 3 3v3M7 12l3-4 4 1 2 4M10 8l-1 5"/>',
    star: '<path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    hotel: '<path d="M3 21V5h12v16M15 9h6v12M7 9h4M7 13h4M7 17h4"/>',
    heritage: '<path d="M3 10 12 4l9 6M5 10v9M19 10v9M9 10v9M15 10v9M3 21h18"/>',
    brand: '<path d="M4 4h10l6 6-10 10-6-6Z"/><circle cx="9" cy="9" r="1.5"/>',
    council: '<path d="M3 21h18M5 21V10l7-5 7 5v11M10 21v-5h4v5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
  };
  function icon(name, cls = 'ic') { return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`; }

  /* ---------- Reveal on scroll (staggered entrances, delays retired after) ---------- */
  function initReveal(root = document) {
    const els = $$('[data-reveal]:not(.in)', root);
    if (reduced() || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in', 'done')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        el.classList.add('in');
        io.unobserve(el);
        setTimeout(() => el.classList.add('done'), 1400); // retire stagger delays so hovers never lag
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((e) => io.observe(e));
  }

  /* ---------- Build a route path through numbered pins ---------- */
  function buildRoutes() {
    $$('[data-auto-route]').forEach((box) => {
      const draw = () => {
        const pins = $$('.step-pin, .route-pin', box);
        if (pins.length < 2) return;
        const b = box.getBoundingClientRect();
        const pts = pins.map((p) => { const r = p.getBoundingClientRect(); return [r.left + r.width / 2 - b.left, r.top + r.height / 2 - b.top]; });
        let d = `M${pts[0][0]} ${pts[0][1]}`;
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
          const horiz = Math.abs(x1 - x0) > Math.abs(y1 - y0);
          const bend = horiz ? 38 * (i % 2 ? -1 : 1) : 0;
          const c1 = horiz ? [x0 + (x1 - x0) / 3, y0 + bend] : [x0, y0 + (y1 - y0) / 3];
          const c2 = horiz ? [x0 + (2 * (x1 - x0)) / 3, y1 + bend] : [x1, y0 + (2 * (y1 - y0)) / 3];
          d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
        }
        let svg = $('svg.route-svg', box);
        if (!svg) { box.insertAdjacentHTML('afterbegin', '<svg class="route-svg" aria-hidden="true" focusable="false"><path class="ghost"/><path class="draw"/></svg>'); svg = $('svg.route-svg', box); }
        $$('path', svg).forEach((p) => p.setAttribute('d', d));
        const dp = $('path.draw', svg);
        const L = dp.getTotalLength();
        dp.style.setProperty('--len', L);
        dp.style.strokeDasharray = L;
        dp._off = null;
        dp.style.strokeDashoffset = reduced() ? 0 : L;
      };
      draw();
      let t;
      addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { draw(); dispatchEvent(new Event('scroll')); }, 150); });
      if (document.fonts) document.fonts.ready.then(() => { draw(); dispatchEvent(new Event('scroll')); });
    });
  }

  /* ---------- Self-drawing route lines (the signature element) ---------- */
  function initRouteLines() {
    const paths = $$('.route-draw path.draw');
    if (!paths.length) return;
    paths.forEach((p) => { if (!p.style.getPropertyValue('--len')) { const L = p.getTotalLength(); p.style.setProperty('--len', L); p.style.strokeDasharray = L; p.style.strokeDashoffset = reduced() ? 0 : L; } });
    if (reduced()) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      paths.forEach((p) => {
        const box = p.closest('.route-draw').getBoundingClientRect();
        const vh = innerHeight;
        const prog = Math.min(1, Math.max(0, (vh * 0.85 - box.top) / (box.height + vh * 0.3)));
        const L = +p.style.getPropertyValue('--len');
        if (!L) return;
        const off = Math.round(L * (1 - prog));
        if (p._off !== off) { p._off = off; p.style.strokeDashoffset = off; }
      });
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => { if (e.matches) paths.forEach((p) => (p.style.strokeDashoffset = 0)); else update(); });
  }

  /* ---------- FAQ accordion (native details/summary, animated) ---------- */
  function faqHTML(list) {
    return `<div class="faq">${list.map((f) => `<details class="faq-item"><summary><span>${esc(f.q)}</span><span class="faq-plus" aria-hidden="true"></span></summary><div class="faq-a"><p>${esc(f.a)}</p></div></details>`).join('')}</div>`;
  }

  /* ---------- Modal dialogs: focus moves in, is trapped, and returns on close ---------- */
  let lastFocus = null;
  function openModal(el) {
    lastFocus = document.activeElement;
    el.hidden = false;
    document.body.classList.add('menu-open');
    const focusables = () => $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', el).filter((x) => !x.disabled && x.offsetParent !== null);
    (focusables().find((x) => !x.matches('.modal-close')) || focusables()[0])?.focus();
    el._key = (e) => {
      if (e.key === 'Escape') closeModal(el);
      if (e.key === 'Tab') {
        const f = focusables(); if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    el._click = (e) => { if (e.target.closest('[data-close]')) closeModal(el); };
    document.addEventListener('keydown', el._key);
    el.addEventListener('click', el._click);
  }
  function closeModal(el) {
    el.hidden = true;
    document.body.classList.remove('menu-open');
    document.removeEventListener('keydown', el._key);
    el.removeEventListener('click', el._click);
    el.dispatchEvent(new Event('close'));
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------- Toast ---------- */
  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove('show'), 3600);
  }

  /* ---------- Demo stores (localStorage, safe) ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('tpik:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('tpik:' + k, JSON.stringify(v)); return true; } catch { return false; } }
  };
  const library = {
    all: () => store.get('library', []),
    has: (id) => library.all().includes(id),
    add: (id) => { const l = library.all(); if (!l.includes(id)) { l.push(id); store.set('library', l); } },
    remove: (id) => store.set('library', library.all().filter((x) => x !== id))
  };
  const inbox = {
    all: () => store.get('inbox', []),
    add: (entry) => { const l = inbox.all(); l.unshift({ ...entry, id: Date.now().toString(36), at: new Date().toISOString() }); store.set('inbox', l.slice(0, 50)); }
  };

  /* ---------- Page environment: pause loops on hidden tabs ---------- */
  document.addEventListener('visibilitychange', () => document.body.classList.toggle('paused', document.hidden));

  /* ---------- Boot ---------- */
  function boot() {
    renderHeader();
    renderFooter();
    hydrateMedia();
    $$('[data-faq]').forEach((el) => { el.innerHTML = faqHTML(el.dataset.faq === 'tour' ? D.TOUR_FAQ : D.SITE_FAQ); });
    initReveal();
    buildRoutes();
    initRouteLines();
    requestAnimationFrame(() => document.body.classList.add('ready'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.TPIKUI = { $, $$, esc, fmt, icon, sceneSVG, mediaHTML, hydrateMedia, tourCard, faqHTML, initReveal, initRouteLines, buildRoutes, openModal, closeModal, toast, store, library, inbox, reduced, LOGO, MEDIA: M };
})();
