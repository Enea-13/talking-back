import { inject, pageview } from '@vercel/analytics';
import { entryById, thoughtById } from './data';
import { parse, type Route } from './router';

// Page view counts for the web app only, with Vercel Web Analytics: no cookies, and nothing that
// says who the visitor is. The store apps never start it, so they still make no requests of their
// own; docs/privacy.md and the App Store and Play privacy answers depend on that.

/** The path a page is counted under, and its pattern. A search counts as /search, without its words. */
function page(route: Route) {
  switch (route.name) {
    case 'thought':
      // Only real ids: a hand-made link could carry any text in the id.
      return { route: '/t/[id]', path: `/t/${thoughtById.has(route.id) ? route.id : 'unknown'}` };
    case 'entry':
      return { route: '/e/[id]', path: `/e/${entryById.has(route.id) ? route.id : 'unknown'}` };
    case 'home':
      return route.q ? { route: '/search', path: '/search' } : { route: '/', path: '/' };
    default:
      return { route: `/${route.name}`, path: `/${route.name}` };
  }
}

/** Count this page and each one after it. In development the debug script logs views and sends nothing. */
export function startAnalytics() {
  inject({
    mode: import.meta.env.DEV ? 'development' : 'production',
    // The script only notices pushState, and our routes live in the hash: count them here instead.
    disableAutoTrack: true,
    // It reports the page's address with the hash still on (#/search/<what was typed>); keep only the path.
    beforeSend: (event) => {
      const url = new URL(event.url);
      url.hash = url.search = '';
      return { ...event, url: url.href };
    },
  });
  const count = () => pageview(page(parse(location.hash)));
  count();
  // Typing a search replaces the URL without a hashchange, so a search is counted once, not per letter.
  addEventListener('hashchange', count);
}
