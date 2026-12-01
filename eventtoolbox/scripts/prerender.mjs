/**
 * Prerender public routes to static HTML with unique meta tags, then write
 * sitemap.xml, robots.txt, the workspace shell and 404 page.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const { render, publicRoutes, privateStaticRoutes } = await import(pathToFileURL(join(root, 'dist-ssr', 'entry-server.js')).href);
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const site = (process.env.VITE_SITE_URL || 'https://eventtoolbox.example').replace(/\/$/, '');

function page(head, title, body) {
  return template
    .replace(/<title>.*?<\/title>/, `<title>${title.replace(/</g, '&lt;')}</title>`)
    .replace('<!--head-->', head)
    .replace('<!--app-->', body);
}

const routes = [...publicRoutes(), ...privateStaticRoutes()];
let count = 0;
for (const url of routes) {
  const { html, head, title } = await render(url);
  if (html.includes('Loading tool…') || html.includes('role="status">Loading…')) console.warn(`  ! ${url} rendered a loading state`);
  // /tools/x -> tools/x.html so Cloudflare Pages serves the clean URL without a trailing-slash redirect.
  const file = url === '/' ? join(dist, 'index.html') : join(dist, url + '.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page(head, title, html));
  count++;
}

// Empty client shell for the workspace (served via _redirects) and 404 page.
const shellHead = '<meta name="robots" content="noindex, nofollow">';
mkdirSync(join(dist, '_shell'), { recursive: true });
writeFileSync(join(dist, '_shell', 'index.html'), page(shellHead, 'My Dashboard | EventToolbox', ''));
writeFileSync(join(dist, '404.html'), page(shellHead, 'Page not found | EventToolbox', ''));

const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${publicRoutes()
  .map((u) => `  <url><loc>${site}${u === '/' ? '/' : u}</loc><lastmod>${today}</lastmod><priority>${u === '/' ? '1.0' : u.startsWith('/tools/') ? '0.9' : '0.6'}</priority></url>`)
  .join('\n')}\n</urlset>\n`;
writeFileSync(join(dist, 'sitemap.xml'), sitemap);
writeFileSync(join(dist, 'robots.txt'), readFileSync(join(dist, 'robots.txt'), 'utf8').replace('__SITE_URL__', site));
rmSync(join(root, 'dist-ssr'), { recursive: true, force: true });
console.log(`Prerendered ${count} routes, sitemap with ${publicRoutes().length} URLs.`);
