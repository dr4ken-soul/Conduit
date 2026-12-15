// Display helpers and the dev-only preview fixture.
// The fixture is used ONLY when import.meta.env.DEV and ?preview=1 are
// both present (local visual QA). Production builds never render it.

export function isPreviewMode() {
  return Boolean(
    import.meta.env.DEV &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).has('preview'),
  );
}

export function kindLabel(item) {
  if (!item) return '';
  if (item.sourceType === 'jira') return 'Jira issue';
  if (item.sourceType === 'confluence') return 'Confluence document';
  if (item.sourceType === 'github') {
    return item.evidenceKind === 'pull_request' ? 'GitHub pull request' : 'GitHub repository';
  }
  return 'Evidence';
}

export function sourceName(source) {
  if (source === 'jira') return 'Jira';
  if (source === 'confluence') return 'Confluence';
  if (source === 'github') return 'GitHub';
  return source;
}

const STATUS_PHRASE = {
  unavailable: 'unavailable',
  'rate-limited': 'rate limited',
  error: 'could not be checked',
  inaccessible: 'access limited',
};

export function coverageNoticeParts(coverage = []) {
  const parts = [];
  for (const entry of coverage) {
    if (!entry || entry.status === 'ok' || entry.status === 'empty') continue;
    const phrase =
      entry.status === 'unavailable' && entry.note === 'not-configured'
        ? 'not configured'
        : (STATUS_PHRASE[entry.status] ?? entry.status);
    parts.push(`${sourceName(entry.source)}: ${phrase}.`);
  }
  return parts;
}

export function formatDate(iso) {
  if (typeof iso !== 'string') return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

export function relationshipToRoot(item, root, relationships = []) {
  if (!item) return 'Not provided';
  if (!root) return 'Related evidence';
  if (item.id === root.id) return 'Root issue';
  const rel = relationships.find(
    (r) =>
      (r.fromId === item.id && r.toId === root.id) || (r.fromId === root.id && r.toId === item.id),
  );
  if (!rel) return 'Related evidence';
  const type = rel.relationType || 'related';
  if (type === 'references') return 'Mentions the root issue';
  const from = rel.fromId === root.id ? root : item;
  const to = rel.fromId === root.id ? item : root;
  if (type === 'related') return `${from.sourceId} is linked to ${to.sourceId}`;
  return `${from.sourceId} ${type} ${to.sourceId}`;
}

export const PREVIEW_FIXTURE = {
  root: {
    id: 'jira:DEMO-101',
    sourceType: 'jira',
    sourceId: 'DEMO-101',
    title: 'Preview root issue',
    url: 'https://example.atlassian.net/browse/DEMO-101',
    updatedAt: '2026-12-10T10:00:00.000Z',
    evidenceKind: 'issue',
    excerpt: 'Preview fixture excerpt for the root issue description.',
  },
  items: [
    {
      id: 'jira:DEMO-102',
      sourceType: 'jira',
      sourceId: 'DEMO-102',
      title: 'Preview issue the root blocks',
      url: 'https://example.atlassian.net/browse/DEMO-102',
      updatedAt: '2026-12-11T10:00:00.000Z',
      evidenceKind: 'issue',
      excerpt: 'Preview fixture excerpt.',
    },
    {
      id: 'jira:DEMO-100',
      sourceType: 'jira',
      sourceId: 'DEMO-100',
      title: 'Preview issue blocking the root',
      url: 'https://example.atlassian.net/browse/DEMO-100',
      updatedAt: '2026-12-09T10:00:00.000Z',
      evidenceKind: 'issue',
    },
    {
      id: 'confluence:12345',
      sourceType: 'confluence',
      sourceId: '12345',
      title: 'Preview decision document',
      url: 'https://example.atlassian.net/wiki/pages/12345',
      updatedAt: '2026-12-08T10:00:00.000Z',
      evidenceKind: 'document',
      excerpt:
        'Preview fixture excerpt. We decided to keep permissions with the calling user because app-level access would widen exposure.',
    },
    {
      id: 'github:octo-org/demo-repo#7',
      sourceType: 'github',
      sourceId: 'octo-org/demo-repo#7',
      title: 'Preview pull request mentioning DEMO-101',
      url: 'https://github.com/octo-org/demo-repo/pull/7',
      updatedAt: '2026-12-12T10:00:00.000Z',
      owner: 'octo-org',
      evidenceKind: 'pull_request',
      excerpt: 'Preview fixture excerpt.',
    },
  ],
  relationships: [
    {
      id: 'rel:jira:DEMO-101:blocks:outward:jira:DEMO-102',
      fromId: 'jira:DEMO-101',
      toId: 'jira:DEMO-102',
      relationType: 'blocks',
      relationLabel: 'Blocks',
      direction: 'outward',
      sourceItemId: 'jira:DEMO-101',
      sourceUrl: 'https://example.atlassian.net/browse/DEMO-101',
      observedAt: '2026-12-10T10:00:00.000Z',
    },
    {
      id: 'rel:jira:DEMO-101:is blocked by:inward:jira:DEMO-100',
      fromId: 'jira:DEMO-101',
      toId: 'jira:DEMO-100',
      relationType: 'is blocked by',
      relationLabel: 'Is blocked by',
      direction: 'inward',
      sourceItemId: 'jira:DEMO-101',
      sourceUrl: 'https://example.atlassian.net/browse/DEMO-101',
      observedAt: '2026-12-10T10:00:00.000Z',
    },
    {
      id: 'rel:github:octo-org/demo-repo#7:references:outward:jira:DEMO-101',
      fromId: 'github:octo-org/demo-repo#7',
      toId: 'jira:DEMO-101',
      relationType: 'references',
      relationLabel: 'References',
      direction: 'outward',
      sourceItemId: 'github:octo-org/demo-repo#7',
      sourceUrl: 'https://github.com/octo-org/demo-repo/pull/7',
      observedAt: '2026-12-12T10:00:00.000Z',
    },
  ],
  coverage: [
    { source: 'jira', status: 'ok' },
    { source: 'confluence', status: 'ok' },
    { source: 'github', status: 'ok' },
  ],
  warnings: [],
  retrievedAt: '2026-12-15T00:00:00.000Z',
  permissionLimited: false,
};
PREVIEW_FIXTURE.items = [PREVIEW_FIXTURE.root, ...PREVIEW_FIXTURE.items];
