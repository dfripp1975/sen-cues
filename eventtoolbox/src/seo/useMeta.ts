import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { metaFor } from './meta';

/** Keep <title>, description, canonical and robots in sync on client navigation. */
export function useRouteMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const m = metaFor(pathname);
    document.title = m.title;
    const set = (sel: string, attr: string, val: string, create: () => HTMLElement) => {
      let el = document.head.querySelector(sel) as HTMLElement | null;
      if (!el) {
        el = create();
        document.head.appendChild(el);
      }
      el.setAttribute(attr, val);
    };
    set('meta[name="description"]', 'content', m.description, () => Object.assign(document.createElement('meta'), { name: 'description' }));
    set('link[rel="canonical"]', 'href', m.canonical, () => Object.assign(document.createElement('link'), { rel: 'canonical' }));
    set('meta[name="robots"]', 'content', m.noindex ? 'noindex, nofollow' : 'index, follow', () => Object.assign(document.createElement('meta'), { name: 'robots' }));
    set('meta[property="og:title"]', 'content', m.title, () => {
      const e = document.createElement('meta');
      e.setAttribute('property', 'og:title');
      return e;
    });
  }, [pathname]);
}
