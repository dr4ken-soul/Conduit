// Public GitHub REST access for the demo connector and evidence tools.
// Anonymous access only; this app never holds a GitHub token.
// Blueprint sections 4.4, 12.3.
import { SourceError, ERROR_CODES } from '../contracts/validate.js';

const API_BASE = 'https://api.github.com';
const SLUG_RE = /^([A-Za-z0-9_.-]{1,100})\/([A-Za-z0-9_.-]{1,100})$/;
const ISSUE_KEY_RE = /\b[A-Z][A-Z0-9_]{0,9}-\d{1,10}\b/g;
export const MAX_PR_PAGES = 2;
export const MAX_PR_PER_PAGE = 100;

export function parseRepositorySlug(value) {
  if (typeof value !== 'string') return null;
  const m = value.trim().match(SLUG_RE);
  if (!m) return null;
  return { owner: m[1], repo: m[2], slug: `${m[1]}/${m[2]}` };
}

export function extractIssueKeys(...texts) {
  const joined = texts
    .filter((t) => typeof t === 'string')
    .join('\n')
    .slice(0, 20000);
  const found = [...new Set(joined.match(ISSUE_KEY_RE) ?? [])];
  return found.slice(0, 10);
}

function retryAfterSeconds(res) {
  const retryAfter = Number(res.headers?.get?.('retry-after'));
  if (Number.isFinite(retryAfter) && retryAfter > 0) return retryAfter;
  const reset = Number(res.headers?.get?.('x-ratelimit-reset'));
  if (Number.isFinite(reset)) {
    const delta = reset - Math.floor(Date.now() / 1000);
    if (delta > 0) return delta;
  }
  return null;
}

async function handleGithubResponse(res) {
  if (res.ok) return res.json();
  const remaining = res.headers?.get?.('x-ratelimit-remaining');
  if (res.status === 429 || (res.status === 403 && remaining === '0')) {
    throw new SourceError(ERROR_CODES.RATE_LIMITED, {
      source: 'github',
      retryAfterSeconds: retryAfterSeconds(res),
      message: 'GitHub is rate limited. Try again later.',
    });
  }
  if (res.status === 404) {
    throw new SourceError(ERROR_CODES.SOURCE_UNAVAILABLE, {
      source: 'github',
      retryable: false,
      message: 'The GitHub repository was not found or is not publicly accessible.',
    });
  }
  if (res.status === 403) {
    throw new SourceError(ERROR_CODES.AUTH_REQUIRED, {
      source: 'github',
      message: 'GitHub refused the request. Public anonymous access may be restricted right now.',
    });
  }
  throw new SourceError(ERROR_CODES.SOURCE_UNAVAILABLE, {
    source: 'github',
    message: 'GitHub is temporarily unavailable.',
  });
}

export function createGithubClient(fetchImpl = globalThis.fetch) {
  const request = async (path) => {
    let res;
    try {
      res = await fetchImpl(`${API_BASE}${path}`, {
        headers: {
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'conduit-forge-connector',
        },
      });
    } catch {
      throw new SourceError(ERROR_CODES.SOURCE_UNAVAILABLE, {
        source: 'github',
        message: 'GitHub could not be reached.',
      });
    }
    return handleGithubResponse(res);
  };

  return {
    async getRepo(slug) {
      const parsed = parseRepositorySlug(slug);
      if (!parsed) {
        throw new SourceError(ERROR_CODES.INVALID_INPUT, {
          source: 'github',
          retryable: false,
          message: 'The repository must be in owner/name form.',
        });
      }
      const repo = await request(`/repos/${parsed.owner}/${parsed.repo}`);
      if (repo.private !== false) {
        throw new SourceError(ERROR_CODES.AUTH_REQUIRED, {
          source: 'github',
          retryable: false,
          message: 'Only public GitHub repositories are supported by this connector.',
        });
      }
      return repo;
    },

    async listPulls(slug, { pages = MAX_PR_PAGES, perPage = MAX_PR_PER_PAGE } = {}) {
      const parsed = parseRepositorySlug(slug);
      if (!parsed) {
        throw new SourceError(ERROR_CODES.INVALID_INPUT, {
          source: 'github',
          retryable: false,
          message: 'The repository must be in owner/name form.',
        });
      }
      const all = [];
      for (let page = 1; page <= Math.min(pages, MAX_PR_PAGES); page += 1) {
        const batch = await request(
          `/repos/${parsed.owner}/${parsed.repo}/pulls?state=all&sort=updated&direction=desc&per_page=${perPage}&page=${page}`,
        );
        if (!Array.isArray(batch)) break;
        all.push(...batch);
        if (batch.length < perPage) break;
      }
      return all;
    },
  };
}
