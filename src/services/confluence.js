// Confluence REST access through an injected asUser-scoped request
// function. Confluence is an evidence source only; there is no
// Confluence macro surface in v1. Blueprint sections 3, 11.2, 12.2.
import { ensureOk } from './http.js';
import { stringRouteBuilder } from './routes.js';

export function createConfluenceClient(requestConfluence, buildRoute = stringRouteBuilder) {
  return {
    async searchContent(cql, limit = 10) {
      const res = await requestConfluence(
        buildRoute(
          ['/wiki/rest/api/content/search?cql=', '&limit=', '&expand=version'],
          [cql, String(limit)],
        ),
        { headers: { Accept: 'application/json' } },
      );
      await ensureOk(res, 'confluence');
      const data = await res.json();
      return {
        results: Array.isArray(data.results) ? data.results : [],
        links: data._links ?? {},
      };
    },

    async getPage(id, { withBody = false } = {}) {
      const expand = withBody ? 'body.storage,version' : 'version';
      const res = await requestConfluence(
        buildRoute(['/wiki/rest/api/content/', '?expand='], [String(id), expand]),
        { headers: { Accept: 'application/json' } },
      );
      await ensureOk(res, 'confluence');
      return res.json();
    },
  };
}

export function pageWebuiPath(page) {
  const webui = page?._links?.webui;
  return typeof webui === 'string' && webui.startsWith('/') ? webui : null;
}

export function confluenceBaseFromLinks(links) {
  const base = links?.base;
  if (typeof base !== 'string') return null;
  try {
    return new URL(base).origin;
  } catch {
    return null;
  }
}

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

export function htmlToText(html) {
  if (typeof html !== 'string') return '';
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, ent) => {
      if (ent.startsWith('#x') || ent.startsWith('#X')) {
        const code = parseInt(ent.slice(2), 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : m;
      }
      if (ent.startsWith('#')) {
        const code = parseInt(ent.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : m;
      }
      return NAMED_ENTITIES[ent.toLowerCase()] ?? m;
    })
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Extract a Confluence page id from a same-site wiki URL, or return null.
// Only /wiki/pages/<id> and /spaces/<key>/pages/<id> shapes are accepted.
export function pageIdFromWikiUrl(rawUrl, siteBase) {
  if (typeof rawUrl !== 'string' || !siteBase) return null;
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.origin !== siteBase) return null;
  const m = url.pathname.match(/\/wiki\/pages\/(\d+)/) ?? url.pathname.match(/\/spaces\/[^/]+\/pages\/(\d+)/);
  return m ? m[1] : null;
}
