// Jira REST access through an injected asUser-scoped request function.
// The Forge wiring (actions/resolvers) supplies api.asUser().requestJira,
// so every call runs with the invoking user's permissions.
// Blueprint sections 3.2, 12.1.
import { SourceError, ERROR_CODES } from '../contracts/validate.js';
import { ensureOk } from './http.js';
import { stringRouteBuilder } from './routes.js';

export const ISSUE_FIELDS = ['summary', 'status', 'issuelinks', 'updated', 'issuetype', 'description'];
export const SEARCH_FIELDS = ['summary', 'status', 'updated', 'issuetype'];
export const LINKED_FIELDS = ['summary', 'status', 'updated', 'issuetype'];

export function createJiraClient(requestJira, buildRoute = stringRouteBuilder) {
  return {
    async getIssue(issueKey, fields = ISSUE_FIELDS) {
      const res = await requestJira(
        buildRoute(['/rest/api/3/issue/', '?fields='], [issueKey, fields.join(',')]),
        {
          headers: { Accept: 'application/json' },
        },
      );
      await ensureOk(res, 'jira');
      return res.json();
    },

    // The site's browsable base URL. Needed when issue.self points at the
    // Forge product gateway (api.atlassian.com/ex/jira/{cloudId}/...) instead
    // of the tenant host, so browse links never use the API origin.
    async getServerInfo() {
      const res = await requestJira(buildRoute(['/rest/api/3/serverInfo']), {
        headers: { Accept: 'application/json' },
      });
      await ensureOk(res, 'jira');
      const data = await res.json();
      return typeof data?.baseUrl === 'string' ? data.baseUrl : null;
    },

    async searchIssues(jql, { maxResults = 50, nextPageToken } = {}) {
      const body = { jql, maxResults, fields: SEARCH_FIELDS };
      if (nextPageToken) body.nextPageToken = nextPageToken;
      const res = await requestJira(buildRoute(['/rest/api/3/search/jql']), {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      await ensureOk(res, 'jira');
      const data = await res.json();
      return {
        issues: Array.isArray(data.issues) ? data.issues : [],
        isLast: data.isLast !== false,
        nextPageToken: data.nextPageToken ?? null,
      };
    },
  };
}

// Atlassian Document Format -> plain text (bounded by callers).
export function adfToText(node) {
  if (!node || typeof node !== 'object') return '';
  if (node.type === 'text' && typeof node.text === 'string') return node.text;
  const children = Array.isArray(node.content) ? node.content : [];
  const parts = children.map(adfToText);
  if (node.type === 'paragraph' || node.type === 'heading') return `${parts.join('')}\n`;
  return parts.join('');
}

export function collectAdfLinks(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  const href = node.attrs?.link?.href;
  if (typeof href === 'string' && href.length > 0) out.push(href);
  const children = Array.isArray(node.content) ? node.content : [];
  for (const child of children) collectAdfLinks(child, out);
  return out;
}

// The Forge product gateway (api.atlassian.com) is where requestJira calls
// land, but it is not a browsable site: /browse/{key} there is a dead link.
// Callers must fall back to serverInfo.baseUrl for that case.
export function isGatewayOrigin(origin) {
  if (typeof origin !== 'string') return false;
  try {
    return new URL(origin).hostname === 'api.atlassian.com';
  } catch {
    return false;
  }
}

export function siteBaseFromSelf(selfUrl) {
  if (typeof selfUrl !== 'string') return null;
  try {
    const origin = new URL(selfUrl).origin;
    return isGatewayOrigin(origin) ? null : origin;
  } catch {
    return null;
  }
}

export function isAuthError(err) {
  return err instanceof SourceError && err.code === ERROR_CODES.AUTH_REQUIRED;
}

export { SourceError, ERROR_CODES };
