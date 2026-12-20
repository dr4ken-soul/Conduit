// Shared evidence services behind the panel resolver and the three
// read-only tools. Clients are injected so the same logic runs in
// Forge (asUser clients) and in unit tests (fakes). A source failure
// degrades coverage; it never becomes a fabricated empty success.
// Blueprint sections 3.1-3.4, 4, 12.
import { SourceError, ERROR_CODES, validateIssueKey, validateQuery } from '../contracts/validate.js';
import {
  adfToText,
  collectAdfLinks,
  siteBaseFromSelf,
  isAuthError,
  LINKED_FIELDS,
} from './jira.js';
import { pageIdFromWikiUrl, htmlToText } from './confluence.js';
import { extractIssueKeys } from './github.js';
import {
  jiraIssueToItem,
  jiraLinkRelationships,
  linkedKeysOf,
  confluencePageToItem,
  githubPrToItem,
  githubReferenceRelationship,
  coverageEntry,
  buildResult,
  capText,
  decisionSnippet,
  EVIDENCE_GAP_MESSAGE,
  WARNINGS,
} from './evidence.js';

const MAX_LINKED_FETCH = 24;
const MAX_WIKI_LINK_PAGES = 5;
const MAX_CQL_RESULTS = 10;
const MAX_DOC_BODIES = 10;
const MAX_GITHUB_REPOS = 3;

function statusFromError(err) {
  if (err instanceof SourceError) {
    if (err.code === ERROR_CODES.AUTH_REQUIRED) return 'inaccessible';
    if (err.code === ERROR_CODES.RATE_LIMITED) return 'rate-limited';
    if (err.code === ERROR_CODES.SOURCE_UNAVAILABLE) return 'unavailable';
  }
  return 'error';
}

function warningsFromCoverage(coverage) {
  const warnings = [];
  let partial = false;
  for (const c of coverage) {
    if (c.status === 'rate-limited') {
      warnings.push(WARNINGS.RATE_LIMITED);
      partial = true;
    } else if (c.status === 'unavailable' || c.status === 'error') {
      partial = true;
    }
  }
  if (partial) warnings.push(WARNINGS.PARTIAL_SOURCE);
  return warnings;
}

async function attempt(fn) {
  try {
    return { ok: true, value: await fn() };
  } catch (err) {
    return { ok: false, error: err };
  }
}

// Browsable site origin for the caller's tenant. issue.self can point at the
// Forge product gateway (api.atlassian.com/ex/jira/{cloudId}/...), which is
// not browsable, so fall back to serverInfo.baseUrl in that case.
async function resolveSiteBase(deps, issue) {
  const direct = siteBaseFromSelf(issue?.self);
  if (direct) return direct;
  if (typeof deps?.jira?.getServerInfo !== 'function') return null;
  const r = await attempt(() => deps.jira.getServerInfo());
  if (!r.ok || typeof r.value !== 'string') return null;
  try {
    return new URL(r.value).origin;
  } catch {
    return null;
  }
}

// Per-invocation memo: serverInfo is fetched at most once, and only when a
// gateway-hosted self URL is actually seen.
function siteBaseMemo(deps) {
  let cached = null;
  let done = false;
  return async (issue) => {
    const direct = siteBaseFromSelf(issue?.self);
    if (direct) return direct;
    if (!done) {
      cached = await resolveSiteBase(deps, issue);
      done = true;
    }
    return cached;
  };
}

// Discover Confluence evidence for an issue: pages linked from the
// issue description plus a bounded text search for the issue key.
// Restricted pages are skipped silently (never enumerated).
async function discoverConfluence(deps, { issueKey, rootIssue, siteBase, queryTerms }) {
  if (!deps.confluence) return { items: [], texts: new Map(), status: 'unavailable' };
  const items = [];
  const texts = new Map();
  const seenPageIds = new Set();
  let searchStatus = null;

  const fetchBody = async (pageId) => {
    if (seenPageIds.has(pageId) || texts.size >= MAX_DOC_BODIES) return;
    seenPageIds.add(pageId);
    const r = await attempt(() => deps.confluence.getPage(pageId, { withBody: true }));
    if (!r.ok) return;
    const text = htmlToText(r.value?.body?.storage?.value ?? '');
    texts.set(pageId, text);
    items.push(confluencePageToItem(r.value, { baseOverride: siteBase, excerpt: text }));
  };

  const links = collectAdfLinks(rootIssue?.fields?.description);
  const linkedIds = [...new Set(links.map((h) => pageIdFromWikiUrl(h, siteBase)).filter(Boolean))];
  for (const id of linkedIds.slice(0, MAX_WIKI_LINK_PAGES)) {
    await fetchBody(id);
  }

  const quote = (s) => `"${s.replace(/["\\]/g, '')}"`;
  const cqlParts = [`text ~ ${quote(issueKey)}`];
  if (queryTerms) cqlParts.push(`text ~ ${quote(queryTerms)}`);
  const cql = `type = page AND ${cqlParts.join(' AND ')} ORDER BY lastmodified DESC`;
  const search = await attempt(() => deps.confluence.searchContent(cql, MAX_CQL_RESULTS));
  if (!search.ok) {
    searchStatus = statusFromError(search.error);
  } else {
    searchStatus = search.value.results.length > 0 ? 'ok' : 'empty';
    const base = search.value.links?.base;
    let origin = siteBase;
    if (typeof base === 'string') {
      try {
        origin = new URL(base).origin;
      } catch {
        origin = siteBase;
      }
    }
    for (const page of search.value.results) {
      if (seenPageIds.has(String(page.id))) continue;
      items.push(confluencePageToItem(page, { baseOverride: origin }));
    }
    for (const page of search.value.results) {
      if (texts.size >= MAX_DOC_BODIES) break;
      await fetchBody(String(page.id));
    }
  }

  const status = items.length > 0 ? 'ok' : (searchStatus ?? 'empty');
  return { items, texts, status };
}

async function collectGithub(deps, { issueKey, query }) {
  const repos = typeof deps.listGithubRepos === 'function' ? await deps.listGithubRepos() : [];
  const configured = (Array.isArray(repos) ? repos : []).slice(0, MAX_GITHUB_REPOS);
  if (!deps.github || configured.length === 0) {
    return { items: [], relationships: [], status: 'unavailable', note: 'not-configured' };
  }
  const items = [];
  const relationships = [];
  let failures = 0;
  let lastStatus = 'empty';
  const q = typeof query === 'string' ? query.toLowerCase() : null;

  for (const slug of configured) {
    const r = await attempt(() => deps.github.listPulls(slug));
    if (!r.ok) {
      failures += 1;
      lastStatus = statusFromError(r.error);
      continue;
    }
    for (const pr of r.value) {
      const keys = extractIssueKeys(pr.title, pr.body, pr.head?.ref);
      const keyMatch = issueKey ? keys.includes(issueKey) : false;
      const textHaystack = `${pr.title ?? ''}\n${pr.body ?? ''}\n${pr.head?.ref ?? ''}`.toLowerCase();
      const queryMatch = q ? textHaystack.includes(q) : false;
      if (!keyMatch && !queryMatch) continue;
      const item = githubPrToItem(pr);
      if (!item) continue;
      items.push(item);
      if (issueKey && keyMatch) {
        relationships.push(githubReferenceRelationship(item, { id: `jira:${issueKey}` }));
      }
    }
  }
  if (failures === configured.length && items.length === 0) {
    return { items, relationships, status: lastStatus };
  }
  return { items, relationships, status: items.length > 0 ? 'ok' : 'empty' };
}

function permissionLimitedLineage(issueKey, now) {
  return {
    root: null,
    items: [],
    relationships: [],
    coverage: [coverageEntry('jira', 'inaccessible')],
    warnings: [],
    retrievedAt: (now ? now() : new Date()).toISOString(),
    permissionLimited: true,
  };
}

export async function getIssueLineage(deps, rawIssueKey) {
  const issueKey = validateIssueKey(rawIssueKey);
  const rootRes = await attempt(() => deps.jira.getIssue(issueKey));
  if (!rootRes.ok) {
    if (isAuthError(rootRes.error)) return permissionLimitedLineage(issueKey, deps.now);
    throw rootRes.error;
  }
  const rootIssue = rootRes.value;
  const baseFor = siteBaseMemo(deps);
  const siteBase = await baseFor(rootIssue);
  const rootItem = jiraIssueToItem(rootIssue, { baseOverride: siteBase });

  const coverage = [coverageEntry('jira', 'ok')];
  const items = [];
  let relationships = jiraLinkRelationships(rootItem, rootIssue);

  const linkedKeys = linkedKeysOf(rootIssue).slice(0, MAX_LINKED_FETCH);
  for (const key of linkedKeys) {
    const r = await attempt(() => deps.jira.getIssue(key, LINKED_FIELDS));
    if (r.ok) items.push(jiraIssueToItem(r.value, { baseOverride: await baseFor(r.value) }));
  }
  const haveIds = new Set([rootItem.id, ...items.map((i) => i.id)]);
  relationships = relationships.filter((rel) => haveIds.has(rel.toId));

  const conf = await discoverConfluence(deps, { issueKey, rootIssue, siteBase });
  coverage.push(coverageEntry('confluence', conf.status));
  items.push(...conf.items);

  const gh = await collectGithub(deps, { issueKey, query: null });
  coverage.push(coverageEntry('github', gh.status, gh.note));
  items.push(...gh.items);
  relationships.push(...gh.relationships);

  return {
    ...buildResult({
      root: rootItem,
      items,
      relationships,
      coverage,
      warnings: warningsFromCoverage(coverage),
      now: deps.now,
    }),
    permissionLimited: false,
  };
}

export async function searchWorkContext(deps, { query: rawQuery, issueKey: rawKey, limit = 20 }) {
  const query = validateQuery(rawQuery);
  const issueKey = rawKey ? validateIssueKey(rawKey) : null;
  const coverage = [];

  let rootItem = null;
  if (issueKey) {
    const r = await attempt(() => deps.jira.getIssue(issueKey));
    if (r.ok) rootItem = jiraIssueToItem(r.value, { baseOverride: await siteBaseMemo(deps)(r.value) });
  }

  const jqlBase = `summary ~ "${query}" OR description ~ "${query}"`;
  const jql = issueKey ? `key = ${issueKey} OR ${jqlBase}` : jqlBase;
  const items = [];
  const search = await attempt(() => deps.jira.searchIssues(jql, { maxResults: limit }));
  if (search.ok) {
    coverage.push(coverageEntry('jira', search.value.issues.length > 0 ? 'ok' : 'empty'));
    const baseFor = siteBaseMemo(deps);
    for (const issue of search.value.issues) items.push(jiraIssueToItem(issue, { baseOverride: await baseFor(issue) }));
  } else {
    coverage.push(coverageEntry('jira', statusFromError(search.error)));
  }

  if (!deps.confluence) {
    coverage.push(coverageEntry('confluence', 'unavailable'));
  } else {
    const quote = (s) => `"${s.replace(/["\\]/g, '')}"`;
    const cql = `type = page AND text ~ ${quote(query)}${issueKey ? ` OR text ~ ${quote(issueKey)}` : ''} ORDER BY lastmodified DESC`;
    const confSearch = await attempt(() => deps.confluence.searchContent(cql, Math.min(limit, 25)));
    if (confSearch.ok) {
      coverage.push(coverageEntry('confluence', confSearch.value.results.length > 0 ? 'ok' : 'empty'));
      for (const page of confSearch.value.results) {
        items.push(confluencePageToItem(page, {}));
      }
    } else {
      coverage.push(coverageEntry('confluence', statusFromError(confSearch.error)));
    }
  }

  const gh = await collectGithub(deps, { issueKey, query });
  coverage.push(coverageEntry('github', gh.status, gh.note));
  items.push(...gh.items);

  const warnings = warningsFromCoverage(coverage);
  const result = buildResult({
    root: rootItem,
    items,
    relationships: gh.relationships,
    coverage,
    warnings,
    now: deps.now,
  });
  if (result.items.length > limit) {
    const sliced = result.items.slice(0, Math.max(limit, rootItem ? 1 : 0));
    if (!result.warnings.includes(WARNINGS.TRUNCATED)) result.warnings.push(WARNINGS.TRUNCATED);
    result.items = sliced;
    const ids = new Set(sliced.map((i) => i.id));
    result.relationships = result.relationships.filter((r) => ids.has(r.fromId) && ids.has(r.toId));
  }
  return { ...result, permissionLimited: false };
}

export async function getDecisionHistory(deps, rawIssueKey, { queryTerms: rawTerms } = {}) {
  const issueKey = validateIssueKey(rawIssueKey);
  const queryTerms = validateQuery(rawTerms, { required: false });
  const retrievedAt = (deps.now ? deps.now() : new Date()).toISOString();

  const rootRes = await attempt(() => deps.jira.getIssue(issueKey));
  if (!rootRes.ok) {
    if (isAuthError(rootRes.error)) {
      return {
        issueKey,
        root: null,
        statements: [],
        evidenceGap: null,
        coverage: [coverageEntry('jira', 'inaccessible')],
        warnings: [],
        retrievedAt,
        permissionLimited: true,
      };
    }
    throw rootRes.error;
  }
  const rootIssue = rootRes.value;
  const baseFor = siteBaseMemo(deps);
  const siteBase = await baseFor(rootIssue);
  const rootItem = jiraIssueToItem(rootIssue, { baseOverride: siteBase });
  const coverage = [coverageEntry('jira', 'ok')];
  const statements = [];

  const descriptionText = adfToText(rootIssue.fields?.description);
  const rootSnippet = decisionSnippet(descriptionText);
  if (rootSnippet) {
    statements.push({
      text: rootSnippet,
      kind: 'documented',
      sourceItemId: rootItem.id,
      ...(rootItem.url ? { sourceUrl: rootItem.url } : {}),
    });
  }

  const conf = await discoverConfluence(deps, { issueKey, rootIssue, siteBase, queryTerms });
  coverage.push(coverageEntry('confluence', conf.status));
  for (const item of conf.items) {
    const pageId = item.sourceId;
    const text = conf.texts.get(pageId);
    if (!text) continue;
    if (queryTerms && !text.toLowerCase().includes(queryTerms.toLowerCase())) continue;
    const snippet = decisionSnippet(text);
    if (snippet) {
      statements.push({
        text: snippet,
        kind: 'documented',
        sourceItemId: item.id,
        ...(item.url ? { sourceUrl: item.url } : {}),
      });
    }
  }

  const gh = await collectGithub(deps, { issueKey, query: queryTerms });
  coverage.push(coverageEntry('github', gh.status, gh.note));

  return {
    issueKey,
    root: rootItem,
    statements,
    evidenceGap: statements.length > 0 ? null : EVIDENCE_GAP_MESSAGE,
    coverage,
    warnings: warningsFromCoverage(coverage),
    retrievedAt,
    permissionLimited: false,
  };
}

export { capText };
