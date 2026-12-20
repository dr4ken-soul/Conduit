// Evidence normalization and result assembly.
// Blueprint sections 2.2-2.4: every item is source-identified, every
// relationship is asserted only from a real source record, and a
// source failure is never converted into an empty success.
import { adfToText, siteBaseFromSelf } from './jira.js';

export const EXCERPT_MAX = 1000;
export const ITEMS_CAP = 50;

export const WARNINGS = Object.freeze({
  PARTIAL_SOURCE: 'PARTIAL_SOURCE',
  RATE_LIMITED: 'RATE_LIMITED',
  TRUNCATED: 'TRUNCATED',
});

export function capText(text, max = EXCERPT_MAX) {
  if (typeof text !== 'string') return undefined;
  const cleaned = text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (!cleaned) return undefined;
  return cleaned.length > max ? `${cleaned.slice(0, max)}…` : cleaned;
}

function cleanTitle(value) {
  if (typeof value !== 'string') return undefined;
  const t = value.trim().replace(/\s+/g, ' ');
  return t ? t.slice(0, 300) : undefined;
}

function compact(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null));
}

export function jiraIssueToItem(issue, { baseOverride } = {}) {
  const fields = issue?.fields ?? {};
  const base = baseOverride ?? siteBaseFromSelf(issue?.self);
  const excerpt = capText(adfToText(fields.description));
  return compact({
    id: `jira:${issue.key}`,
    sourceType: 'jira',
    sourceId: issue.key,
    title: cleanTitle(fields.summary),
    url: base ? `${base}/browse/${issue.key}` : undefined,
    updatedAt: typeof fields.updated === 'string' ? fields.updated : undefined,
    owner: typeof fields.assignee?.displayName === 'string' ? fields.assignee.displayName : undefined,
    excerpt,
    evidenceKind: 'issue',
  });
}

export function linkedKeysOf(issue) {
  const links = issue?.fields?.issuelinks;
  if (!Array.isArray(links)) return [];
  return links.map((l) => l?.issue?.key).filter((k) => typeof k === 'string' && k.length > 0);
}

export function jiraLinkRelationships(rootItem, issue) {
  const links = issue?.fields?.issuelinks;
  if (!Array.isArray(links)) return [];
  const updatedAt = typeof issue?.fields?.updated === 'string' ? issue.fields.updated : undefined;
  return links.flatMap((link) => {
    const linkedKey = link?.issue?.key;
    if (typeof linkedKey !== 'string' || !linkedKey) return [];
    const outward = link.outward !== false;
    const rawType = outward ? link.type?.outward : link.type?.inward;
    const relationType =
      typeof rawType === 'string' && rawType.trim() ? rawType.trim().toLowerCase() : 'related';
    const toId = `jira:${linkedKey}`;
    return [
      compact({
        id: `rel:${rootItem.id}:${relationType}:${outward ? 'outward' : 'inward'}:${toId}`,
        fromId: rootItem.id,
        toId,
        relationType,
        relationLabel: typeof link.type?.name === 'string' ? link.type.name : undefined,
        direction: outward ? 'outward' : 'inward',
        sourceItemId: rootItem.id,
        sourceUrl: rootItem.url,
        observedAt: updatedAt,
      }),
    ];
  });
}

export function confluencePageToItem(page, { baseOverride, excerpt } = {}) {
  const links = page?._links ?? {};
  let base = null;
  if (typeof links.base === 'string') {
    try {
      base = new URL(links.base).origin;
    } catch {
      base = null;
    }
  }
  base = base ?? baseOverride ?? null;
  const webui = typeof links.webui === 'string' && links.webui.startsWith('/') ? links.webui : null;
  return compact({
    id: `confluence:${page.id}`,
    sourceType: 'confluence',
    sourceId: String(page.id),
    title: cleanTitle(page.title),
    url: base && webui ? `${base}${webui}` : undefined,
    updatedAt: typeof page.version?.when === 'string' ? page.version.when : undefined,
    excerpt: capText(excerpt),
    evidenceKind: 'document',
  });
}

export function githubPrToItem(pr) {
  const fullName = pr?.base?.repo?.full_name ?? pr?.head?.repo?.full_name;
  if (!fullName || typeof pr?.number !== 'number') return null;
  return compact({
    id: `github:${fullName}#${pr.number}`,
    sourceType: 'github',
    sourceId: `${fullName}#${pr.number}`,
    title: cleanTitle(pr.title),
    url: typeof pr.html_url === 'string' ? pr.html_url : undefined,
    updatedAt: typeof pr.updated_at === 'string' ? pr.updated_at : undefined,
    owner: typeof pr.user?.login === 'string' ? pr.user.login : undefined,
    excerpt: capText(typeof pr.body === 'string' ? pr.body : undefined),
    evidenceKind: 'pull_request',
  });
}

export function githubReferenceRelationship(prItem, jiraItem) {
  return compact({
    id: `rel:${prItem.id}:references:outward:${jiraItem.id}`,
    fromId: prItem.id,
    toId: jiraItem.id,
    relationType: 'references',
    relationLabel: 'References',
    direction: 'outward',
    sourceItemId: prItem.id,
    sourceUrl: prItem.url,
    observedAt: prItem.updatedAt,
  });
}

export function coverageEntry(source, status, note) {
  return compact({ source, status, note });
}

export function buildResult({ root, items = [], relationships = [], coverage = [], warnings = [], now } = {}) {
  const seen = new Set();
  const deduped = [];
  for (const item of [root, ...items]) {
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    deduped.push(item);
  }
  const truncated = deduped.length > ITEMS_CAP;
  const cappedItems = truncated ? deduped.slice(0, ITEMS_CAP) : deduped;
  const ids = new Set(cappedItems.map((i) => i.id));

  const relSeen = new Set();
  const rels = [];
  for (const rel of relationships) {
    if (!rel || relSeen.has(rel.id)) continue;
    if (!ids.has(rel.fromId) || !ids.has(rel.toId)) continue;
    relSeen.add(rel.id);
    rels.push(rel);
  }

  const warnSet = new Set(warnings);
  if (truncated) warnSet.add(WARNINGS.TRUNCATED);

  return {
    root: root ?? null,
    items: cappedItems,
    relationships: rels,
    coverage,
    warnings: [...warnSet],
    retrievedAt: (now ? now() : new Date()).toISOString(),
  };
}

const DECISION_MARKER_RE = /\b(decided|decision|rationale|because|chosen|chose|alternatives?)\b/i;

export function decisionSnippet(text) {
  if (typeof text !== 'string') return null;
  const flat = text.replace(/\s+/g, ' ').trim();
  if (!flat) return null;
  const m = flat.match(DECISION_MARKER_RE);
  if (!m || m.index === undefined) return null;
  const start = Math.max(0, m.index - 90);
  const end = Math.min(flat.length, m.index + 200);
  const window = flat.slice(start, end).trim();
  return `${start > 0 ? '…' : ''}${window}${end < flat.length ? '…' : ''}`;
}

export const EVIDENCE_GAP_MESSAGE =
  'No documented decision rationale was found in the accessible sources.';
