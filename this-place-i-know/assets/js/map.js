/* Illustrative route map (schematic, NOT to scale and NOT geographic).
 * Positions are generated so the demo has a map to interact with. Replace
 * with a real map (for example MapLibre or Leaflet with surveyed stop
 * coordinates) once routes are verified. */
(function () {
  function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  function points(tour, W, H) {
    const n = Math.max(tour.stops.length, 2);
    const r = rng(tour.id.length * 977 + n);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      // a snaking path that fills the frame
      const x = W * (0.14 + 0.72 * (0.5 + 0.5 * Math.sin(t * Math.PI * 1.6 - 0.9))) + (r() - 0.5) * W * 0.06;
      const y = H * (0.14 + 0.72 * t) + (r() - 0.5) * H * 0.04;
      pts.push([x, y]);
    }
    return pts;
  }
  function pathD(pts) {
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const my = (y0 + y1) / 2;
      d += ` C${x0.toFixed(1)} ${my.toFixed(1)}, ${x1.toFixed(1)} ${my.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    }
    return d;
  }
  function streets(W, H, seed) {
    const r = rng(seed);
    let s = '';
    for (let i = 0; i < 9; i++) { const y = (i + 0.5) * (H / 9) + (r() - 0.5) * 30; s += `<path d="M-20 ${y.toFixed(0)} Q ${W / 2} ${(y + (r() - 0.5) * 80).toFixed(0)} ${W + 20} ${(y + (r() - 0.5) * 40).toFixed(0)}" stroke="#2a2e37" stroke-width="${(6 + r() * 10).toFixed(0)}" fill="none"/>`; }
    for (let i = 0; i < 7; i++) { const x = (i + 0.5) * (W / 7) + (r() - 0.5) * 30; s += `<path d="M${x.toFixed(0)} -20 Q ${(x + (r() - 0.5) * 80).toFixed(0)} ${H / 2} ${(x + (r() - 0.5) * 40).toFixed(0)} ${H + 20}" stroke="#2a2e37" stroke-width="${(5 + r() * 8).toFixed(0)}" fill="none"/>`; }
    // a park block
    s += `<rect x="${(W * 0.62).toFixed(0)}" y="${(H * 0.08).toFixed(0)}" width="${(W * 0.22).toFixed(0)}" height="${(H * 0.14).toFixed(0)}" rx="14" fill="#1f2a24"/>`;
    return s;
  }
  function routeMapSVG(tour, opts = {}) {
    const W = opts.w || 800, H = opts.h || 860;
    const pts = points(tour, W, H);
    const cur = opts.current || 0;
    const d = pathD(pts);
    const pins = tour.stops.map((s, i) => {
      const [x, y] = pts[i];
      const on = i + 1 === cur, done = opts.done && opts.done.includes(i + 1);
      return `<g class="pin" data-stop="${i + 1}" ${opts.interactive ? `role="button" tabindex="0" aria-label="Stop ${i + 1}, ${s.name.replace(/"/g, '')}"` : ''}>
        ${on ? `<circle cx="${x}" cy="${y}" r="34" fill="var(--gold)" opacity=".18"/>` : ''}
        <circle cx="${x}" cy="${y}" r="${on ? 24 : 20}" fill="${on ? 'var(--gold)' : done ? '#3a3326' : '#111318'}" stroke="var(--gold)" stroke-width="3"/>
        <text x="${x}" y="${y + 6}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="17" font-weight="600" fill="${on ? '#111318' : 'var(--gold)'}">${i + 1}</text>
      </g>`;
    }).join('');
    const walked = cur > 1 ? pathD(pts.slice(0, cur)) : '';
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" ${opts.interactive ? 'role="group" aria-label="Illustrative route map with numbered stops"' : 'aria-hidden="true"'} focusable="false">
      <rect width="${W}" height="${H}" fill="#191c22"/>
      ${streets(W, H, tour.id.length * 31)}
      <path d="${d}" fill="none" stroke="var(--gold)" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round" opacity=".7"/>
      ${walked ? `<path d="${walked}" fill="none" stroke="var(--gold)" stroke-width="5" stroke-linecap="round"/>` : ''}
      ${pins}
    </svg>`;
  }
  window.TPIKMap = { routeMapSVG };
})();
