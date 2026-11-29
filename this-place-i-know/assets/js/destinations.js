/* Destinations index + destination landing template (destination.html?d=<id>). */
(function () {
  const { $, esc, mediaHTML, tourCard, icon } = window.TPIKUI;
  const { DESTINATIONS, TOURS } = window.TPIK;

  function tile(d) {
    const soon = d.status !== 'published';
    const n = TOURS.filter((t) => t.destination === d.id && t.status === 'published').length;
    return `<a class="dest-tile${soon ? ' is-soon' : ''}" href="destination.html?d=${d.id}"><div class="media">${mediaHTML('dest-' + d.id, d.scene, '', { route: false })}</div>${soon ? '<span class="badge badge-soon">Coming soon</span>' : '<span class="badge badge-live">Available</span>'}<div class="inner"><h3>${esc(d.name)}</h3><p>${soon ? esc(d.teaser) : n + ' tour' + (n === 1 ? '' : 's') + ' · ' + esc(d.region)}</p></div></a>`;
  }

  // Index page
  if ($('#dest-live')) {
    $('#dest-live').innerHTML = DESTINATIONS.filter((d) => d.status === 'published').map(tile).join('');
    $('#dest-soon').innerHTML = DESTINATIONS.filter((d) => d.status !== 'published').map(tile).join('');
    return;
  }

  // Landing template
  const root = $('#dest-root');
  const id = new URLSearchParams(location.search).get('d');
  const d = DESTINATIONS.find((x) => x.id === id);
  if (!d) {
    document.title = 'Destination not found | This Place I Know';
    root.innerHTML = `<section class="page-hero compact"><div class="bg">${mediaHTML('x', 'default', '', { route: false })}</div><div class="wrap"><p class="crumbs"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="destinations.html">Destinations</a></p><h1>We could not find <em>that place</em></h1><p class="lede">It may not be on our map yet.</p><div class="btn-row"><a class="btn btn-gold" href="destinations.html">See all destinations</a></div></div></section>`;
    return;
  }
  const soon = d.status !== 'published';
  const tours = TOURS.filter((t) => t.destination === d.id || (d.id === 'london' && t.destination === 'greenwich'));
  document.title = `${d.name} self-guided walking tours | This Place I Know`;
  document.querySelector('meta[name=description]').setAttribute('content', soon ? `Self-guided video and audio walks in ${d.name} are coming soon. Register your interest.` : `Self-guided video and audio walking tours in ${d.name}. ${d.intro}`);

  root.innerHTML = `
    <section class="page-hero">
      <div class="bg">${mediaHTML('dest-' + d.id, d.scene, '', { route: true, eager: true })}</div>
      <div class="wrap" data-reveal>
        <p class="crumbs"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="destinations.html">Destinations</a><span aria-hidden="true">/</span>${esc(d.name)}</p>
        ${soon ? '<span class="badge badge-soon badge-inline" style="margin-bottom:18px">Coming soon</span>' : ''}
        <h1>${esc(d.name)}</h1>
        <p class="lede">${esc(d.intro)}</p>
        ${soon ? '' : `<div class="btn-row"><a class="btn btn-gold" href="#tours">See ${esc(d.name)} tours</a><a class="btn btn-ghost" href="how-it-works.html">How it works</a></div>`}
      </div>
    </section>
    ${tours.length ? `
    <section class="sec sec-paper" id="tours" aria-labelledby="tours-title">
      <div class="wrap">
        <div class="sec-head" data-reveal><div><p class="eyebrow">${soon ? 'In development' : 'Experiences'}</p><h2 id="tours-title">${soon ? 'What we are <em>making</em>' : `Walks in <em>${esc(d.name)}</em>`}</h2></div></div>
        <div class="card-grid" data-reveal>${tours.map((t) => tourCard(t)).join('')}</div>
      </div>
    </section>` : ''}
    ${soon ? `
    <section class="sec sec-white" aria-labelledby="interest-title">
      <div class="wrap-narrow" style="text-align:center" data-reveal>
        <p class="eyebrow">Register your interest</p>
        <h2 id="interest-title">Tell me when <em>${esc(d.name)}</em> opens.</h2>
        <p class="lede" style="margin-inline:auto">We will send one email when the first ${esc(d.name)} experience is ready. Nothing else.</p>
        <form class="news-form" data-demo-form="interest" data-context="${esc(d.name)}" style="margin-inline:auto" novalidate>
          <label for="int-email" class="sr-only">Email address</label>
          <input id="int-email" name="email" type="email" placeholder="Your email address" autocomplete="email" required style="border-color:var(--line-light-strong)">
          <button class="btn btn-gold" type="submit">Notify me</button>
        </form>
        <p class="form-note" data-form-status style="color:var(--ink-2)">Preview only: saved in this browser. A mailing list is not connected yet.</p>
      </div>
    </section>` : `
    <section class="sec sec-white" aria-labelledby="plan-title">
      <div class="wrap split" data-reveal>
        <div><p class="eyebrow">Planning your visit</p><h2 id="plan-title">Before you <em>set off</em>.</h2></div>
        <div>
          <ul class="discover-list" style="grid-template-columns:1fr">
            <li>${icon('audio')}Bring headphones so you can hear the audio stories on busy streets.</li>
            <li>${icon('shield')}Only watch videos while you are standing still somewhere safe.</li>
            <li>${icon('info')}Opening times of shops, venues and sites change. Check them before you go.</li>
          </ul>
        </div>
      </div>
    </section>`}
    <section class="sec-tight sec-paper"><div class="wrap"><div class="btn-row" style="justify-content:space-between"><a class="link-arrow" href="destinations.html">${icon('chevronL')} All destinations</a><a class="link-arrow" href="explore.html">Explore all experiences ${icon('arrow')}</a></div></div></section>`;
})();
