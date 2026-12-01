// Generates public/icon-180.png, icon-512.png and og-image.png from the SVG brand mark.
// Run with: node scripts/generate-images.cjs  (needs Playwright + Chromium)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const pub = path.join(__dirname, '..', 'public');
const icon = fs.readFileSync(path.join(pub, 'brand', 'eventtoolbox-icon-dark.svg'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const size of [180, 512]) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<body style="margin:0;background:#101E30;display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px">${icon.replace('<svg ', `<svg width="${size * 0.72}" height="${size * 0.72}" `)}</body>`);
    await p.screenshot({ path: path.join(pub, `icon-${size}.png`) });
  }
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.setContent(`<body style="margin:0;width:1200px;height:630px;background:radial-gradient(circle at 85% 15%,rgba(45,212,191,.25),transparent 45%),#101E30;font-family:Inter,Segoe UI,Arial,sans-serif;color:#fff;display:flex;flex-direction:column;justify-content:center;padding:0 90px;box-sizing:border-box">
    <div style="display:flex;align-items:center;gap:22px">${icon.replace('<svg ', '<svg width="96" height="96" ')}<span style="font-size:60px;font-weight:800;letter-spacing:-1px">Event<span style="color:#2DD4BF">Toolbox</span></span></div>
    <div style="font-size:58px;font-weight:800;margin-top:48px;letter-spacing:-1px;line-height:1.1">Every Tool. Every Event.</div>
    <div style="font-size:30px;color:#CBD5E1;margin-top:20px">Calculators, planners and document generators for event organisers.</div></body>`);
  await p.screenshot({ path: path.join(pub, 'og-image.png') });
  await b.close();
})();
