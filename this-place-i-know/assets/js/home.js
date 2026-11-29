/* Homepage: featured tours, destinations rail, mode tabs and the hero.
 * The hero follows the scroll-scrub standard: Blob fetch, eased time,
 * gated seeks, delta-gated DOM writes, five static-hero gates decided live.
 * It only arms when TPIK_MEDIA.heroVideo is set; otherwise the designed
 * static hero is the experience. */
(function () {
  const { $, $$, tourCard, icon, mediaHTML, esc } = window.TPIKUI;
  const { TOURS, DESTINATIONS } = window.TPIK;

  /* Featured: one large + two stacked */
  const feat = TOURS.filter((t) => t.featured);
  $('#featured').innerHTML = tourCard(feat[0], { large: true }) + `<div class="stack">${feat.slice(1, 3).map((t) => tourCard(t)).join('')}</div>`;

  /* Destinations rail */
  $('#dest-rail').innerHTML = DESTINATIONS.map((d) => destTile(d)).join('');
  function destTile(d) {
    const soon = d.status !== 'published';
    return `<a class="dest-tile${soon ? ' is-soon' : ''}" href="destination.html?d=${d.id}"><div class="media">${mediaHTML('dest-' + d.id, d.scene, '', { route: false })}</div>${soon ? '<span class="badge badge-soon">Coming soon</span>' : '<span class="badge badge-live">Available</span>'}<div class="inner"><h3>${esc(d.name)}</h3><p>${esc(d.region)}</p></div></a>`;
  }

  /* Mode tabs (roving tabindex, arrow keys) */
  const tabs = $$('#mode-tabs [role=tab]');
  function select(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      const p = document.getElementById(t.getAttribute('aria-controls'));
      p.classList.toggle('on', on);
      p.inert = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); select(tabs[(i + 1) % tabs.length], true); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); select(tabs[(i - 1 + tabs.length) % tabs.length], true); }
    });
  });
  $('#mode-wave').innerHTML = [...Array(48)].map((_, i) => `<i style="--h:${(30 + Math.abs(Math.sin(i * 0.7) * 60) + (i % 3) * 5).toFixed(0)};--d:${(i * 0.07).toFixed(2)}"></i>`).join('');

  /* ---------------- Hero ---------------- */
  const hero = $('#hero');
  const stage = $('.hero-stage', hero);
  const video = $('#hero-video');
  const ring = $('.ring', stage);
  const bands = $$('[data-band]', hero).map((el) => { const [a, b] = el.dataset.band.split(',').map(Number); return { el, a, b, op: -1 }; });
  const HV = (window.TPIK_MEDIA || {}).heroVideo;

  const GATES = [
    '(max-width: 720px)',
    '(orientation: portrait) and (max-width: 1024px)',
    '(orientation: portrait) and (pointer: coarse)',
    '(orientation: landscape) and (pointer: coarse) and (max-height: 560px)',
    '(prefers-reduced-motion: reduce)'
  ];
  const MQLS = GATES.map((q) => matchMedia(q));

  // Static default: headline band fully visible.
  function pinStatic() { bands.forEach((b) => { b.el.style.opacity = ''; b.el.style.visibility = ''; b.op = -1; }); }

  if (!HV) { ring.remove(); return; }

  let scrubOn = false, inited = false, failed = false;
  let target = 0, shown = 0, rafId = null, lastTick = 0, heroOnScreen = true;
  let seekBusy = false, pendingTime = null;

  const smooth = (p, e0, e1) => { const t = Math.min(1, Math.max(0, (p - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  function heroProgress() {
    const r = hero.getBoundingClientRect();
    const range = hero.offsetHeight - innerHeight;
    return range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 0;
  }
  function updateCaptions(p) {
    bands.forEach((b, i) => {
      const f = Math.min(0.03, (b.b - b.a) / 3);
      const inE = i === 0 ? 1 : smooth(p, b.a, b.a + f);
      const outE = i === bands.length - 1 ? 0 : smooth(p, b.b - f, b.b);
      const op = Math.round(inE * (1 - outE) * 100) / 100;
      if (op !== b.op) { b.op = op; b.el.style.opacity = op; b.el.style.visibility = op === 0 ? 'hidden' : 'visible'; }
    });
  }
  function requestSeek(t) {
    if (!video.duration || failed) return;
    if (seekBusy) { pendingTime = t; return; }
    seekBusy = true;
    video.currentTime = t;
  }
  video.addEventListener('seeked', () => { seekBusy = false; if (pendingTime !== null) { const t = pendingTime; pendingTime = null; requestSeek(t); } });
  video.addEventListener('error', () => { seekBusy = false; pendingTime = null; failVideo(); });

  function tick(now) {
    const dt = Math.min(100, now - (lastTick || now));
    lastTick = now;
    shown += (target - shown) * (1 - Math.pow(1 - 0.16, dt / 16.667));
    if (Math.abs(target - shown) < 0.0005) { shown = target; rafId = null; lastTick = 0; }
    else rafId = requestAnimationFrame(tick);
    if (video.duration) requestSeek(shown * (video.duration - 0.05));
    updateCaptions(shown);
  }
  function onScroll() {
    if (!scrubOn) return;
    target = heroProgress();
    if (rafId === null && heroOnScreen) rafId = requestAnimationFrame(tick);
  }
  new IntersectionObserver((en) => { heroOnScreen = en[0].isIntersecting; if (heroOnScreen) onScroll(); }).observe(hero);

  function initHeroOnce() {
    if (inited) return; inited = true;
    const still = $('.still', stage);
    const posterImg = new Image();
    let started = false;
    const start = () => { if (started) return; started = true; loadBlob().catch(failVideo); };
    if (HV.poster) {
      posterImg.onload = () => { still.innerHTML = `<img src="${esc(HV.poster)}" alt="">`; start(); };
      posterImg.onerror = start;
      posterImg.src = HV.poster;
    } else start();
    setTimeout(start, 4000);
  }
  async function loadBlob() {
    const ctrl = new AbortController();
    let watchdog = setTimeout(() => ctrl.abort(), 20000);
    const res = await fetch(HV.src, { priority: 'low', signal: ctrl.signal });
    if (!res.ok || !res.body) throw new Error('video ' + res.status);
    const total = Number(res.headers.get('Content-Length')) || HV.bytes || 8e6;
    const reader = res.body.getReader();
    const chunks = []; let got = 0, last = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      clearTimeout(watchdog); watchdog = setTimeout(() => ctrl.abort(), 20000);
      chunks.push(value); got += value.length;
      const frac = Math.min(1, got / total), now = performance.now();
      if (now - last > 100 || frac === 1) { last = now; ring.style.setProperty('--ld', Math.round(126 * (1 - frac))); }
    }
    clearTimeout(watchdog);
    ring.style.setProperty('--ld', 0);
    video.src = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
    video.load();
    video.addEventListener('canplay', () => { requestSeek(heroProgress() * video.duration); stage.classList.add('video-ready'); }, { once: true });
  }
  function failVideo() {
    if (failed) return; failed = true;
    stage.classList.add('video-failed');
    // Footage never arrived: collapse to the designed static hero.
    disableScrub(); hero.classList.remove('scrub-on'); pinStatic();
  }
  function enableScrub() {
    if (scrubOn || failed) return; scrubOn = true;
    hero.classList.add('scrub-on');
    initHeroOnce();
    addEventListener('scroll', onScroll, { passive: true });
    bands.forEach((b) => (b.op = -1));
    updateCaptions(heroProgress());
    onScroll();
  }
  function disableScrub() {
    if (!scrubOn) return; scrubOn = false;
    removeEventListener('scroll', onScroll);
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    hero.classList.remove('scrub-on');
    pinStatic();
  }
  function applyHeroMode() { if (MQLS.some((m) => m.matches)) disableScrub(); else enableScrub(); }
  MQLS.forEach((m) => m.addEventListener('change', applyHeroMode));
  applyHeroMode();
})();
