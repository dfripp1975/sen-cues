/* Interactive tour player (mobile-first demo).
 * What works for real in this demo:
 *   - Stop navigation, progress bar, stop list, progress saved per tour (localStorage)
 *   - Watch / Listen / Map / Read modes (remembered)
 *   - Listen: the stop story is read aloud by the browser's speech engine (Web Speech API),
 *     with live sentence highlighting in the transcript and a captions line
 *   - Watch: plays assets/video/<tour>-<n>.mp4 if listed in media-manifest.js; otherwise a
 *     clearly labelled placeholder playback that steps through captions
 *   - Discovery challenges you can tick off
 * What is NOT implemented (and is not pretended): GPS/location, real access control,
 * purchased media protection. Access here is a demo library in this browser. */
(function () {
  const { $, $$, esc, icon, mediaHTML, library, store, openModal, closeModal, toast, MEDIA } = window.TPIKUI;
  const { TOURS } = window.TPIK;
  const shell = $('#player');
  const qs = new URLSearchParams(location.search);
  const t = TOURS.find((x) => x.id === qs.get('t'));
  const preview = qs.get('preview') === '1';

  function lockedView(title, body, actions) {
    shell.innerHTML = `<header class="p-top"><a class="exit" href="${t ? 'tour.html?t=' + t.id : 'explore.html'}">${icon('chevronL')}Back</a><div class="p-title"><strong>${esc(t ? t.title : 'Tour player')}</strong></div><span style="width:60px"></span></header>
      <main class="p-main locked" id="p-main" tabindex="-1">${icon('lock')}<h1 class="display" style="font-size:40px">${title}</h1><p class="muted">${body}</p><div class="btn-row" style="justify-content:center">${actions}</div></main>`;
  }
  if (!t) { lockedView('Tour not found', 'This link does not match a tour. It may be out of date.', '<a class="btn btn-gold" href="explore.html">Explore experiences</a>'); return; }
  if (t.status !== 'published' || !t.stops.length) { lockedView('Coming soon', 'This experience is still in development, so the player is not available yet.', `<a class="btn btn-gold" href="tour.html?t=${t.id}">Register interest</a>`); return; }
  const owned = library.has(t.id);
  if (!owned && !preview) { lockedView('This tour is locked', 'In this preview, add the tour to your demo library from the tour page, or try stop 1 for free.', `<a class="btn btn-gold" href="tour.html?t=${t.id}">Go to tour page</a><a class="btn btn-ghost" href="player.html?t=${t.id}&preview=1">Try stop 1</a>`); return; }

  document.title = `${t.title} | Tour player | This Place I Know`;
  const N = t.stops.length;
  const maxStop = owned ? N : 1;
  const pkey = 'progress:' + t.id;
  const prog = Object.assign({ current: 1, visited: [1], found: [] }, store.get(pkey, {}));
  let cur = Math.min(Math.max(+qs.get('stop') || prog.current || 1, 1), maxStop);
  let mode = store.get('mode', 'watch');
  let safetyHidden = false;
  let textScale = store.get('textScale', 1);
  const save = () => store.set(pkey, prog);

  const MODES = [['watch', 'Watch', 'video'], ['listen', 'Listen', 'audio'], ['map', 'Map', 'map'], ['read', 'Read', 'read']];
  const sentences = (s) => (s.match(/[^.!?]+[.!?]+/g) || [s]).map((x) => x.trim());

  /* ---------- Audio narration (Web Speech API) ---------- */
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  const audio = { playing: false, idx: 0, rate: 1, timer: null, startedAt: 0 };
  function stopAudio() {
    audio.playing = false;
    if (synth) synth.cancel();
    clearTimeout(audio.timer);
    renderAudioState();
  }
  function speakFrom(i) {
    const lines = sentences(t.stops[cur - 1].story);
    if (i >= lines.length) { audio.idx = 0; stopAudio(); setCaption(''); toast('End of this stop’s story.'); return; }
    audio.idx = i; audio.playing = true; renderAudioState();
    setCaption(lines[i]); highlight(i);
    if (synth) {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(lines[i]);
      u.lang = 'en-GB'; u.rate = audio.rate;
      const v = synth.getVoices().find((x) => /en-GB/i.test(x.lang));
      if (v) u.voice = v;
      u.onend = () => { if (audio.playing) speakFrom(audio.idx + 1); };
      u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') fallbackStep(); };
      synth.speak(u);
    } else fallbackStep();
  }
  function fallbackStep() {
    // No speech engine: step through sentences on a reading-pace timer so the UI still demonstrates.
    clearTimeout(audio.timer);
    const lines = sentences(t.stops[cur - 1].story);
    audio.timer = setTimeout(() => { if (audio.playing) speakFrom(audio.idx + 1); }, Math.max(2200, lines[audio.idx].length * 55) / audio.rate);
  }
  function setCaption(s) { $$('[data-captions]').forEach((c) => (c.textContent = s)); }
  function highlight(i) {
    $$('.transcript .s').forEach((el, n) => el.classList.toggle('now', n === i));
    const now = $('.transcript .s.now');
    if (now) { const box = now.closest('.transcript'); box.scrollTo({ top: now.offsetTop - box.offsetTop - 40, behavior: 'smooth' }); }
  }
  function renderAudioState() {
    const btn = $('#a-play');
    if (!btn) return;
    btn.innerHTML = icon(audio.playing ? 'pause' : 'play');
    btn.setAttribute('aria-label', audio.playing ? 'Pause audio story' : 'Play audio story');
    const lines = sentences(t.stops[cur - 1].story);
    const frac = audio.playing || audio.idx ? audio.idx / lines.length : 0;
    $$('#a-wave i').forEach((b, n, all) => b.classList.toggle('on', n / all.length <= frac + 0.001));
    $('#a-wave').classList.toggle('playing', audio.playing);
    $('#a-pos').textContent = `Part ${Math.min(audio.idx + 1, lines.length)} of ${lines.length}`;
  }

  /* ---------- Video (real file if uploaded, otherwise labelled placeholder playback) ---------- */
  let vidTimer = null;
  function stopVideo() { clearInterval(vidTimer); vidTimer = null; const v = $('#stop-video'); if (v) v.pause(); }
  function startVideo() {
    const key = `${t.id}-${cur}`;
    const lines = sentences(t.stops[cur - 1].story);
    const box = $('.video-box');
    if ((MEDIA.stopVideos || []).includes(key)) {
      box.innerHTML = `<video id="stop-video" controls autoplay playsinline src="assets/video/${key}.mp4" aria-label="Film for stop ${cur}"></video>`;
      const v = $('#stop-video');
      v.addEventListener('timeupdate', () => { if (!v.duration) return; setCaption(lines[Math.min(lines.length - 1, Math.floor((v.currentTime / v.duration) * lines.length))]); });
      v.addEventListener('error', () => { box.innerHTML = videoIdle('The film could not be loaded. Check your connection and try again.'); bindVideo(); });
      return;
    }
    // Placeholder playback: captions advance on a timer over the illustrated scene.
    $('.video-overlay', box).hidden = true;
    box.insertAdjacentHTML('beforeend', `<div class="demo-play" style="position:absolute;left:10px;top:10px"><span class="pending-tag" style="background:rgba(17,19,24,.8)">Placeholder playback</span></div><button class="round" type="button" id="v-stop" style="position:absolute;right:10px;bottom:10px;background:rgba(17,19,24,.7)" aria-label="Stop placeholder playback">${icon('pause')}</button>`);
    let i = 0; setCaption(lines[0]);
    vidTimer = setInterval(() => { i++; if (i >= lines.length) { stopVideo(); renderStop(); return; } setCaption(lines[i]); }, 3200);
    $('#v-stop').addEventListener('click', () => { stopVideo(); renderStop(); });
  }
  function videoIdle(msg) {
    const has = (MEDIA.stopVideos || []).includes(`${t.id}-${cur}`);
    return `${mediaHTML(`${t.id}-stop-${cur}`, t.scene, `Illustration for stop ${cur}`, { route: false })}<div class="video-overlay"><div><button class="play-big" type="button" id="v-play" aria-label="Play film for stop ${cur}">${icon('play')}</button><p>${msg || (has ? 'Play the film for this stop.' : 'The film for this stop is not uploaded in this demo. Play shows placeholder visuals with captions.')}</p></div></div>`;
  }
  function bindVideo() { const b = $('#v-play'); if (b) b.addEventListener('click', startVideo); }

  /* ---------- Render ---------- */
  function renderShell() {
    shell.innerHTML = `
      <header class="p-top">
        <a class="exit" href="tour.html?t=${t.id}">${icon('chevronL')}Exit</a>
        <div class="p-title"><strong>${esc(t.title)}</strong><span id="p-count"></span></div>
        <button class="stop-list-btn" type="button" id="open-stops" aria-haspopup="dialog">All stops</button>
      </header>
      <div class="p-progress">
        <div class="p-progress-bar" id="p-bar" role="group" aria-label="Tour progress"></div>
        <div class="p-progress-meta"><span id="p-done"></span><span>${preview && !owned ? 'Free preview: stop 1' : 'Progress saved on this device'}</span></div>
      </div>
      <main class="p-main" id="p-main" tabindex="-1"></main>
      <nav class="p-nav" aria-label="Stop navigation">
        <button class="btn btn-ghost" type="button" id="prev">${icon('chevronL')}Previous</button>
        <button class="btn btn-gold" type="button" id="next">Next stop${icon('chevronR')}</button>
      </nav>`;
    $('#prev').addEventListener('click', () => go(cur - 1));
    $('#next').addEventListener('click', () => {
      if (cur < maxStop) go(cur + 1);
      else if (cur === N) finish();
      else location.href = `tour.html?t=${t.id}`; // preview ends
    });
    $('#open-stops').addEventListener('click', () => { renderSheet(); openModal($('#stops-modal')); });
  }

  function renderBar() {
    $('#p-bar').innerHTML = t.stops.map((s, i) => {
      const n = i + 1, ok = n <= maxStop;
      return `<button type="button" data-go="${n}" class="${prog.visited.includes(n) ? 'done' : ''}" ${n === cur ? 'aria-current="step"' : ''} ${ok ? '' : 'disabled'} aria-label="Stop ${n}: ${esc(s.name)}${ok ? '' : ' (locked)'}"></button>`;
    }).join('');
    $$('#p-bar [data-go]').forEach((b) => b.addEventListener('click', () => go(+b.dataset.go)));
    $('#p-count').textContent = `Stop ${cur} of ${N}`;
    $('#p-done').textContent = `${prog.visited.length} of ${N} visited`;
    $('#prev').disabled = cur === 1;
    $('#next').innerHTML = cur < maxStop ? `Next stop${icon('chevronR')}` : cur === N ? `Finish tour${icon('check')}` : `Buy the full tour${icon('chevronR')}`;
  }

  function renderSheet() {
    $('#stop-sheet').innerHTML = t.stops.map((s, i) => {
      const n = i + 1, ok = n <= maxStop;
      return `<li><button type="button" data-sheet="${n}" ${n === cur ? 'aria-current="step"' : ''} ${ok ? '' : 'disabled'}><span class="n">${n}</span><span>${esc(s.name)}${ok ? '' : ' <span class="muted small">(locked)</span>'}</span>${prog.visited.includes(n) ? `<span class="done-mark" aria-label="visited">${icon('check')}</span>` : ''}</button></li>`;
    }).join('');
    $$('#stop-sheet [data-sheet]').forEach((b) => b.addEventListener('click', () => { closeModal($('#stops-modal')); go(+b.dataset.sheet); }));
  }

  function renderStop() {
    const s = t.stops[cur - 1];
    const lines = sentences(s.story);
    const found = prog.found.includes(cur);
    const nextS = t.stops[cur];
    const panel = {
      watch: `<div class="video-box">${videoIdle()}</div><div class="captions" data-captions aria-live="polite" aria-label="Captions"></div>`,
      listen: `<div class="audio-card">
          <div class="audio-art"><div class="thumb">${mediaHTML(`${t.id}-stop-${cur}`, t.scene, '', { route: false })}</div><div><strong>Stop ${cur}: ${esc(s.name)}</strong><span>Audio story</span></div></div>
          <div class="audio-wave" id="a-wave" aria-hidden="true">${[...Array(44)].map((_, i) => `<i style="--h:${(25 + Math.abs(Math.sin(i * 0.9 + cur)) * 70).toFixed(0)};--d:${(i * 0.05).toFixed(2)}"></i>`).join('')}</div>
          <div class="audio-time"><span id="a-pos">Part 1 of ${lines.length}</span><span>${synth ? 'Device voice' : 'Text only'}</span></div>
          <div class="audio-controls">
            <button class="round" type="button" id="a-back" aria-label="Previous part">${icon('chevronL')}</button>
            <button class="round primary" type="button" id="a-play" aria-label="Play audio story">${icon('play')}</button>
            <button class="round" type="button" id="a-fwd" aria-label="Next part">${icon('chevronR')}</button>
            <button class="round speed" type="button" id="a-rate" aria-label="Playback speed ${audio.rate} times">${audio.rate}×</button>
          </div>
          <p class="audio-note">${synth ? 'Demo narration uses your device’s built-in voice. Released tours use professionally recorded audio.' : 'Your browser cannot read text aloud, so parts advance at reading pace. Follow along below.'}</p>
        </div>
        <div class="captions" data-captions aria-live="polite" aria-label="Captions"></div>
        <h2 class="sr-only">Transcript</h2>
        <div class="transcript" tabindex="0" aria-label="Transcript">${lines.map((l) => `<span class="s">${esc(l)}</span> `).join('')}</div>`,
      map: `<div class="p-map">${window.TPIKMap.routeMapSVG(t, { w: 800, h: 860, current: cur, done: prog.visited, interactive: true })}<span class="tag pending-tag" style="background:rgba(17,19,24,.85)">Illustrative, not to scale</span></div>
        <p class="muted small" style="margin:10px 0 0">Tap a numbered stop to jump to it. This demo never asks for your location.</p>`,
      read: `<div class="read-panel" style="font-size:${(18 * textScale).toFixed(1)}px">
          <div class="text-size" role="group" aria-label="Text size"><button class="chip" type="button" id="t-down" style="color:var(--white);border-color:var(--line-dark-strong)" aria-label="Smaller text">A−</button><button class="chip" type="button" id="t-up" style="color:var(--white);border-color:var(--line-dark-strong)" aria-label="Larger text">A+</button></div>
          <p class="look">${esc(s.look)}</p>
          ${lines.map((l) => `<p>${esc(l)}</p>`).join('')}
        </div>`
    }[mode];

    $('#p-main').innerHTML = `
      <div class="stop-head"><span class="stop-n" aria-hidden="true">${String(cur).padStart(2, '0')}</span><div><h1 class="display">${esc(s.name)}</h1><p>${esc(s.look)}</p></div></div>
      ${safetyHidden && mode !== 'watch' ? '' : `<div class="safety" role="note">${icon('shield')}<span><strong>Stay safe.</strong> Only watch videos while you are standing still. Use Listen mode when walking, and keep an eye on traffic.</span>${mode === 'watch' ? '' : '<button type="button" id="safety-x">Hide</button>'}</div>`}
      <div class="mode-switch" role="tablist" aria-label="How to experience this stop">
        ${MODES.map(([k, label, ic]) => `<button type="button" role="tab" id="m-${k}" aria-selected="${k === mode}" aria-controls="m-panel" tabindex="${k === mode ? 0 : -1}" data-mode="${k}">${icon(ic)}${label}</button>`).join('')}
      </div>
      <section class="p-panel" id="m-panel" role="tabpanel" aria-labelledby="m-${mode}">${panel}</section>
      <section class="directions" aria-labelledby="dir-h">
        <h2 id="dir-h">${icon('walk')}${nextS ? `Next: ${esc(nextS.name)}` : 'Final stop'}</h2>
        <p>${esc(s.directions)}</p>
        ${nextS ? `<a class="btn btn-ghost btn-sm" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(nextS.name + ', ' + t.area)}&travelmode=walking" target="_blank" rel="noopener">Directions in Google Maps<span class="sr-only"> (opens in a new tab)</span></a>` : ''}
      </section>
      <section class="challenge${found ? ' found' : ''}" aria-labelledby="ch-h">
        <h2 id="ch-h">Optional discovery challenge</h2>
        <p>${esc(s.challenge)}</p>
        <label class="check"><input type="checkbox" id="ch-box" ${found ? 'checked' : ''}> I found it</label>
      </section>`;

    // Wire up
    $$('[data-mode]').forEach((b, i, all) => {
      b.addEventListener('click', () => setMode(b.dataset.mode));
      b.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); const nb = all[(i + d + all.length) % all.length]; setMode(nb.dataset.mode); $(`#m-${nb.dataset.mode}`).focus(); }
      });
    });
    const sx = $('#safety-x'); if (sx) sx.addEventListener('click', () => { safetyHidden = true; renderStop(); });
    $('#ch-box').addEventListener('change', (e) => {
      prog.found = e.target.checked ? [...new Set([...prog.found, cur])] : prog.found.filter((x) => x !== cur);
      save(); e.target.closest('.challenge').classList.toggle('found', e.target.checked);
      if (e.target.checked) toast('Nice find. Challenge complete.');
    });
    if (mode === 'watch') bindVideo();
    if (mode === 'listen') {
      $('#a-play').addEventListener('click', () => (audio.playing ? stopAudio() : speakFrom(audio.idx)));
      $('#a-back').addEventListener('click', () => { const i = Math.max(0, audio.idx - 1); audio.playing ? speakFrom(i) : ((audio.idx = i), highlight(i), renderAudioState()); });
      $('#a-fwd').addEventListener('click', () => { const i = Math.min(lines.length - 1, audio.idx + 1); audio.playing ? speakFrom(i) : ((audio.idx = i), highlight(i), renderAudioState()); });
      $('#a-rate').addEventListener('click', (e) => {
        audio.rate = audio.rate === 1 ? 1.25 : audio.rate === 1.25 ? 0.8 : 1;
        e.currentTarget.textContent = audio.rate + '×';
        e.currentTarget.setAttribute('aria-label', `Playback speed ${audio.rate} times`);
        if (audio.playing) speakFrom(audio.idx);
      });
      highlight(audio.idx); renderAudioState();
    }
    if (mode === 'map') {
      $$('.p-map .pin').forEach((p) => {
        const n = +p.dataset.stop;
        const act = () => { if (n <= maxStop) go(n); else toast('That stop is part of the full tour.'); };
        p.addEventListener('click', act);
        p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
      });
    }
    if (mode === 'read') {
      $('#t-up').addEventListener('click', () => { textScale = Math.min(1.5, textScale + 0.1); store.set('textScale', textScale); renderStop(); $('#t-up').focus(); });
      $('#t-down').addEventListener('click', () => { textScale = Math.max(0.85, textScale - 0.1); store.set('textScale', textScale); renderStop(); $('#t-down').focus(); });
    }
  }

  function setMode(m) { if (m === mode) return; stopAudio(); stopVideo(); setCaption(''); mode = m; store.set('mode', m); renderStop(); }
  function go(n) {
    if (n < 1 || n > maxStop) return;
    stopAudio(); stopVideo(); audio.idx = 0;
    cur = n; prog.current = n;
    if (!prog.visited.includes(n)) prog.visited.push(n);
    save();
    history.replaceState(null, '', `player.html?t=${t.id}${preview && !owned ? '&preview=1' : ''}&stop=${n}`);
    renderBar(); renderStop();
    $('#p-main').focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: window.TPIKUI.reduced() ? 'auto' : 'smooth' });
  }
  function finish() {
    stopAudio(); stopVideo();
    $('#p-main').innerHTML = `<div class="finish"><span class="stop-n" style="margin:0 auto 20px;box-shadow:none">${icon('check')}</span><h1 class="display">You made it.</h1><p class="muted">You visited ${prog.visited.length} of ${N} stops and completed ${prog.found.length} discovery challenge${prog.found.length === 1 ? '' : 's'}.</p><div class="btn-row" style="justify-content:center"><a class="btn btn-gold" href="explore.html">Find your next walk</a><button class="btn btn-ghost" type="button" id="restart">Start again</button></div></div>`;
    $('#restart').addEventListener('click', () => { prog.visited = [1]; prog.found = []; save(); go(1); });
    $('#next').disabled = true;
    $('#p-main').focus();
  }

  renderShell();
  if (!prog.visited.includes(cur)) { prog.visited.push(cur); save(); }
  renderBar();
  renderStop();
  addEventListener('pagehide', stopAudio);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopVideo(); });
})();
