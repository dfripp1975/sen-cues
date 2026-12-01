/** Build-time server rendering for prerendered public pages (see scripts/prerender.mjs). */
import { renderToPipeableStream } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { Writable } from 'node:stream';
import { AppRoutes, Providers } from './App';
import { headTags, metaFor, publicRoutes, privateStaticRoutes } from './seo/meta';

export { publicRoutes, privateStaticRoutes };

export function render(url: string): Promise<{ html: string; head: string; title: string }> {
  return new Promise((resolve, reject) => {
    let html = '';
    const sink = new Writable({
      write(chunk, _enc, cb) {
        html += chunk.toString();
        cb();
      },
    });
    sink.on('finish', () => {
      const m = metaFor(url);
      resolve({ html, head: headTags(m), title: m.title });
    });
    const stream = renderToPipeableStream(
      <StaticRouter location={url}>
        <Providers>
          <AppRoutes />
        </Providers>
      </StaticRouter>,
      {
        onAllReady() {
          stream.pipe(sink);
        },
        onShellError: reject,
        onError(e) {
          console.error('SSR error', url, e);
        },
      },
    );
  });
}
