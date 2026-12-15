import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  jiraIssueToItem,
  jiraLinkRelationships,
  confluencePageToItem,
  githubPrToItem,
  buildResult,
  decisionSnippet,
  EVIDENCE_GAP_MESSAGE,
} from '../src/services/evidence.js';

const rootIssue = {
  key: 'PROJ-1',
  self: 'https://example.atlassian.net/rest/api/3/issue/10001',
  fields: {
    summary: 'Root issue',
    status: { name: 'In Progress' },
    updated: '2026-12-10T10:00:00.000Z',
    issuetype: { name: 'Task' },
    issuelinks: [
      {
        type: { name: 'Blocks', outward: 'blocks', inward: 'is blocked by' },
        outward: true,
        issue: { key: 'PROJ-2' },
      },
      {
        type: { name: 'Blocks', outward: 'blocks', inward: 'is blocked by' },
        outward: false,
        issue: { key: 'PROJ-3' },
      },
    ],
  },
};

test('jiraIssueToItem builds canonical browse URL from self', () => {
  const item = jiraIssueToItem(rootIssue);
  assert.equal(item.id, 'jira:PROJ-1');
  assert.equal(item.url, 'https://example.atlassian.net/browse/PROJ-1');
  assert.equal(item.title, 'Root issue');
  assert.equal(item.evidenceKind, 'issue');
});

test('relationships preserve direction and original label', () => {
  const rootItem = jiraIssueToItem(rootIssue);
  const rels = jiraLinkRelationships(rootItem, rootIssue);
  assert.equal(rels.length, 2);
  const outward = rels.find((r) => r.toId === 'jira:PROJ-2');
  assert.equal(outward.relationType, 'blocks');
  assert.equal(outward.direction, 'outward');
  assert.equal(outward.relationLabel, 'Blocks');
  const inward = rels.find((r) => r.toId === 'jira:PROJ-3');
  assert.equal(inward.relationType, 'is blocked by');
  assert.equal(inward.direction, 'inward');
});

test('confluencePageToItem joins base and webui path', () => {
  const item = confluencePageToItem(
    {
      id: '555',
      title: 'Decision doc',
      _links: { webui: '/wiki/spaces/P/pages/555/x', base: 'https://example.atlassian.net/wiki' },
      version: { when: '2026-12-01T00:00:00.000Z' },
    },
    {},
  );
  assert.equal(item.url, 'https://example.atlassian.net/wiki/spaces/P/pages/555/x');
  assert.equal(item.evidenceKind, 'document');
});

test('githubPrToItem uses full_name and number', () => {
  const item = githubPrToItem({
    number: 7,
    title: 'Fix it',
    html_url: 'https://github.com/octo/demo/pull/7',
    updated_at: '2026-12-12T00:00:00.000Z',
    user: { login: 'dev' },
    base: { repo: { full_name: 'octo/demo' } },
  });
  assert.equal(item.id, 'github:octo/demo#7');
  assert.equal(item.evidenceKind, 'pull_request');
});

test('buildResult dedupes, drops dangling relationships and caps with TRUNCATED', () => {
  const root = { id: 'jira:A-1', sourceType: 'jira', sourceId: 'A-1', evidenceKind: 'issue' };
  const items = Array.from({ length: 60 }, (_, i) => ({
    id: `jira:A-${i + 2}`,
    sourceType: 'jira',
    sourceId: `A-${i + 2}`,
    evidenceKind: 'issue',
  }));
  const result = buildResult({
    root,
    items: [root, ...items],
    relationships: [
      { id: 'r1', fromId: 'jira:A-1', toId: 'jira:MISSING', relationType: 'blocks' },
      { id: 'r2', fromId: 'jira:A-1', toId: 'jira:A-2', relationType: 'blocks' },
    ],
    now: () => new Date('2026-12-15T00:00:00.000Z'),
  });
  assert.equal(result.items.length, 50);
  assert.ok(result.warnings.includes('TRUNCATED'));
  assert.deepEqual(
    result.relationships.map((r) => r.id),
    ['r2'],
  );
  assert.equal(result.retrievedAt, '2026-12-15T00:00:00.000Z');
});

test('decisionSnippet finds rationale windows and returns null otherwise', () => {
  const found = decisionSnippet('Context. We decided to cache at the edge because latency was high. More text.');
  assert.ok(found.includes('decided'));
  assert.equal(decisionSnippet('Plain status update with no reasoning recorded.'), null);
  assert.equal(decisionSnippet(''), null);
  assert.ok(EVIDENCE_GAP_MESSAGE.includes('No documented decision rationale'));
});
