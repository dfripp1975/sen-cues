/* Tour detail template: tour.html?t=<id> */
(function () {
  const { $, esc, fmt, icon, mediaHTML, tourCard, library, openModal, closeModal, toast, MEDIA } = window.TPIKUI;
  const { TOURS, DESTINATIONS, INCLUDED } = window.TPIK;
  const root = $('#tour-root');
  const id = new URLSearchParams(location.search).get('t');
  const t = TOURS.find((x) => x.id === id);

  if (!t) {
    document.title = 'Tour not found | This Place I Know';
    root.innerHTML = `<section class="page-hero"><div class="bg">${mediaHTML('x', 'default', '', { route: false })}</div><div class="wrap"><p class="crumbs"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="explore.html">Explore</a></p><h1>That tour is <em>not on our map</em></h1><p class="lede">The link may be out of date. Have a look at what is available now.</p><div class="btn-row"><a class="btn btn-gold" href="explore.html">Explore experiences</a></div></div></section>`;
    return;
  }

  const dest = DESTINATIONS.find((d) => d.id === t.destination);
  const soon = t.status !== 'published';
  const owned = library.has(t.id);
  document.title = `${t.title}${soon ? ' (Coming soon)' : ''} | Self-guided ${dest.name} tour | This Place I Know`;
  document.querySelector('meta[name=description]').setAttribute('content', `${t.strap} ${soon ? 'Coming soon.' : `Self-guided video and audio walking tour in ${t.area}, ${fmt.price(t.price)}.`}`);

  const facts = [
    [icon('pin'), esc(t.area)],
    [icon('clock'), fmt.duration(t.durationMin)],
    [icon('route'), fmt.stops(t.stopsCount)],
    [icon('walk'), t.distanceKm == null ? 'Distance not yet verified' : t.distanceKm + ' km']
  ];
  const related = TOURS.filter((x) => x.id !== t.id).sort((a, b) => (a.destination === t.destination ? -1 : 0) - (b.destination === t.destination ? -1 : 0) || (a.status === 'published' ? -1 : 1)).slice(0, 3);
  const buyLabel = owned ? 'Open your tour' : soon ? 'Notify me when it opens' : `Buy tour · ${fmt.price(t.price)}`;

  root.innerHTML = `
  <section class="tour-hero" aria-labelledby="tour-title">
    <div class="bg">${mediaHTML(t.id, t.scene, '', { eager: true })}</div>
    <div class="wrap tour-hero-grid">
      <div data-reveal>
        <p class="crumbs"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="explore.html">Explore</a><span aria-hidden="true">/</span><a href="destination.html?d=${dest.id}">${esc(dest.name)}</a></p>
        <p class="eyebrow">${esc(t.theme)}${soon ? ' · Coming soon' : ''}</p>
        <h1 id="tour-title">${esc(t.title)}</h1>
        <p class="lede" style="color:#DDE0E5">${esc(t.strap)}</p>
        <ul class="tour-facts" aria-label="Tour facts">${facts.map(([i, s]) => `<li>${i}${s}</li>`).join('')}</ul>
      </div>
      ${soon ? '' : `<div data-reveal><button class="preview-btn" type="button" id="open-preview"><span class="play">${icon('play')}</span><span><strong>Watch the preview</strong><span>A first look at stop 1</span></span></button></div>`}
    </div>
  </section>

  <section class="sec sec-paper">
    <div class="wrap tour-body">
      <div>
        <div class="block" data-reveal>
          <p class="eyebrow">Overview</p>
          <h2>About this <em>experience</em></h2>
          <p class="lede">${esc(t.overview)}</p>
        </div>

        <div class="block" data-reveal>
          <h2>What you will <em>discover</em></h2>
          <ul class="discover-list">${t.discover.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul>
        </div>

        ${t.stops.length ? `
        <div class="block">
          <div data-reveal><h2>The <em>route</em>, stop by stop</h2>
          <p class="muted">${t.stopsCount ? `${t.stopsCount} stops.` : 'Draft route, stops still to be confirmed.'} Stop narration on this page is a draft until the script has been researched and fact-checked.</p></div>
          <ol class="itinerary" data-reveal>${t.stops.map((s) => `
            <li class="stop"><span class="stop-n" aria-hidden="true">${String(s.n).padStart(2, '0')}</span>
              <div class="stop-card"><h3><span class="sr-only">Stop ${s.n}: </span>${esc(s.name)}</h3><p>${esc(s.look)}</p>
              <div class="tags"><span class="mini-tag">${icon('video')}Film</span><span class="mini-tag">${icon('audio')}Audio story</span><span class="mini-tag">${icon('star')}Challenge</span></div></div>
            </li>`).join('')}</ol>
        </div>` : ''}

        <div class="block" data-reveal>
          <h2>Map and <em>starting point</em></h2>
          <div class="map-card">
            <div class="map-art">${t.stops.length ? window.TPIKMap.routeMapSVG(t, { w: 1000, h: 625, current: 1 }) : mediaHTML('map-' + t.id, t.scene, '', { route: true })}<span class="label pending-tag" style="background:rgba(17,19,24,.8);color:var(--gold);border-color:rgba(212,171,93,.5)">Illustrative map, not to scale</span></div>
            <dl class="map-info">
              <div><dt>Start</dt><dd>${esc(t.start.name)}</dd></div>
              <div><dt>Walking distance</dt><dd>${t.distanceKm == null ? 'Not yet verified' : t.distanceKm + ' km'}</dd></div>
              <div><dt>Time to allow</dt><dd>${fmt.duration(t.durationMin)}</dd></div>
            </dl>
          </div>
          <p class="muted small" style="margin-top:12px">${esc(t.start.note)} ${t.start.mapQuery && !soon ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.start.mapQuery)}" target="_blank" rel="noopener">Open the area in Google Maps<span class="sr-only"> (opens in a new tab)</span></a>.` : ''}</p>
        </div>

        <div class="block" data-reveal>
          <h2>Accessibility and <em>route information</em></h2>
          <div class="notice">${icon('info')}<span><strong>${/pending|To be published/i.test(t.accessibility) ? 'Route survey pending. ' : ''}</strong>${esc(t.accessibility.replace(/^Route survey pending\.\s*/, ''))}</span></div>
          <ul class="discover-list" style="margin-top:14px">
            <li>${icon('read')}Read-along transcript at every stop</li>
            <li>${icon('video')}Captions on every film</li>
            <li>${icon('audio')}Audio you can pause, rewind and slow down</li>
            <li>${icon('clock')}Pause the tour and come back to it later</li>
          </ul>
        </div>

        <div class="block" data-reveal>
          <h2>Video and <em>audio</em> features</h2>
          <div class="feature-grid">
            <div class="feature">${icon('video')}<div><h3>Watch mode</h3><p>A short film at each stop, shot on location, with captions.</p></div></div>
            <div class="feature">${icon('audio')}<div><h3>Listen mode</h3><p>Narrated audio stories for walking between stops.</p></div></div>
            <div class="feature">${icon('map')}<div><h3>Map mode</h3><p>Numbered stops and directions to the next location.</p></div></div>
            <div class="feature">${icon('read')}<div><h3>Read mode</h3><p>The full story as text, at the size you prefer.</p></div></div>
          </div>
        </div>

        <div class="block" data-reveal>
          <h2>What is <em>included</em></h2>
          <ul class="discover-list">${INCLUDED.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul>
        </div>

        <div class="block" data-reveal>
          <h2>Frequently asked <em>questions</em></h2>
          <div data-faq="tour"></div>
        </div>
      </div>

      <aside class="buy-card" aria-label="Buy this tour" id="buy-card">
        <p class="eyebrow">${soon ? 'Coming soon' : owned ? 'In your library' : 'Self-guided experience'}</p>
        <p class="price-big">${soon ? 'Soon' : fmt.price(t.price)}</p>
        <p class="muted small" style="margin:0">${soon ? 'Not on sale yet.' : 'One-off price. Played in your mobile browser.'}</p>
        <ul>
          <li>${icon('clock')}${fmt.duration(t.durationMin)}</li>
          <li>${icon('route')}${fmt.stops(t.stopsCount)}</li>
          <li>${icon('walk')}${fmt.distance(t.distanceKm)}</li>
          <li>${icon('video')}Video, audio, map and text</li>
        </ul>
        ${soon
          ? `<form class="news-form" data-demo-form="interest" data-context="${esc(t.title)}" style="margin:0" novalidate><label for="tour-int" class="sr-only">Email address</label><input id="tour-int" type="email" name="email" placeholder="Your email" required style="border-color:var(--line-light-strong)"><button class="btn btn-gold" type="submit">Notify me</button></form><p class="form-note" data-form-status style="color:var(--ink-2)">Preview only: saved in this browser.</p>`
          : owned
            ? `<a class="btn btn-gold" href="player.html?t=${t.id}">Open your tour</a>`
            : `<button class="btn btn-gold" type="button" data-buy>${buyLabel}</button><a class="btn btn-ghost" href="player.html?t=${t.id}&preview=1">Try stop 1 free</a>`}
        <p class="muted small" style="margin:16px 0 0">${icon('lock', 'ic')} Payments are not live in this preview.</p>
      </aside>
    </div>
  </section>

  <section class="sec sec-white" aria-labelledby="rel-title">
    <div class="wrap">
      <div class="sec-head" data-reveal><div><p class="eyebrow">Related experiences</p><h2 id="rel-title">You might <em>also like</em></h2></div><a class="link-arrow" href="explore.html">Explore all ${icon('arrow')}</a></div>
      <div class="card-grid" data-reveal>${related.map((r) => tourCard(r)).join('')}</div>
    </div>
  </section>

  ${soon || owned ? '' : `<div class="buy-bar" id="buy-bar" aria-hidden="true"><div><span class="price">${fmt.price(t.price)}</span><br><span class="small" style="color:var(--mute-dark)">${esc(t.title)}</span></div><button class="btn btn-gold" type="button" data-buy tabindex="-1">Buy tour</button></div>`}`;

  // Buy flow (demo)
  const buyModal = $('#buy-modal');
  document.addEventListener('click', (e) => { if (e.target.closest('[data-buy]')) openModal(buyModal); });
  $('#demo-add').addEventListener('click', () => {
    library.add(t.id);
    closeModal(buyModal);
    toast('Added to your demo library. Opening the player.');
    setTimeout(() => (location.href = `player.html?t=${t.id}`), 900);
  });

  // Mobile sticky buy bar appears after the buy card scrolls away
  const bar = $('#buy-bar');
  if (bar) {
    new IntersectionObserver(([en]) => {
      const show = !en.isIntersecting && en.boundingClientRect.top < 0;
      bar.classList.toggle('show', show);
      bar.setAttribute('aria-hidden', String(!show));
      bar.querySelector('button').tabIndex = show ? 0 : -1;
    }).observe($('#buy-card'));
  }

  // Preview modal: plays stop 1 film if uploaded, otherwise an honest placeholder
  const pv = $('#open-preview');
  if (pv) pv.addEventListener('click', () => {
    const key = `${t.id}-1`;
    const has = (MEDIA.stopVideos || []).includes(key);
    $('#preview-body').innerHTML = has
      ? `<video controls playsinline preload="metadata" style="width:100%;aspect-ratio:16/9;background:#000" aria-label="Preview film for stop 1"><source src="assets/video/${key}.mp4" type="video/mp4"></video>`
      : `<div style="position:relative;aspect-ratio:16/9">${mediaHTML(t.id, t.scene, '')}<div class="video-overlay"><div><p class="eyebrow" style="color:var(--gold)">Preview</p><h2 id="preview-title" class="display" style="font-size:clamp(28px,4vw,44px);margin-bottom:10px">${esc(t.title)}</h2><p>The preview film has not been uploaded to this demo yet. You can still try stop 1 in the tour player.</p><div class="btn-row" style="justify-content:center;margin-top:16px"><a class="btn btn-gold" href="player.html?t=${t.id}&preview=1">Try stop 1 free</a></div></div></div></div>`;
    if (has) $('#preview-body').insertAdjacentHTML('afterbegin', `<h2 id="preview-title" class="sr-only">${esc(t.title)} preview</h2>`);
    openModal($('#preview-modal'));
  });
  $('#preview-modal').addEventListener('close', () => { const v = $('#preview-body video'); if (v) v.pause(); });
})();
