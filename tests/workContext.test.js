import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SourceError, ERROR_CODES } from '../src/contracts/validate.js';
import {
  getIssueLineage,
  searchWorkContext,
  getDecisionHistory,
} from '../src/services/workContext.js';

const NOW = () => new Date('2026-12-15T00:00:00.000Z');

function rootIssueFixture() {
  return {
    key: 'PROJ-1',
    self: 'https://example.atlassian.net/rest/api/3/issue/10001',
    fields: {
      summary: 'Root issue',
      updated: '2026-12-10T10:00:00.000Z',
      description: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text', text: 'See the decision record: ' },
              {
                type: 'text',
                text: 'design doc',
                marks: [{ type: 'link', attrs: { href: 'https://example.atlassian.net/wiki/pages/555/Decision' } }],
              },
            ],
          },
        ],
      },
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
}

function linkedFixture(key) {
  return {
    key,
    self: `https://example.atlassian.net/rest/api/3/issue/${key}`,
    fields: { summary: `${key} summary`, updated: '2026-12-10T10:00:00.000Z' },
  };
}

function makeDeps(overrides = {}) {
  const captured = { jqls: [] };
  const deps = {
    now: NOW,
    jira: {
      getIssue: async (key) => {
        if (key === 'PROJ-1') return rootIssueFixture();
        if (key === 'PROJ-2') return linkedFixture(key);
        if (key === 'PROJ-3') throw new SourceError(ERROR_CODES.AUTH_REQUIRED, { source: 'jira' });
        throw new SourceError(ERROR_CODES.AUTH_REQUIRED, { source: 'jira' });
      },
      searchIssues: async (jql) => {
        captured.jqls.push(jql);
        return { issues: [rootIssueFixture(), linkedFixture('PROJ-2')], isLast: true };
      },
    },
    confluence: {
      searchContent: async () => ({
        results: [
          {
            id: '555',
            title: 'Decision doc',
            _links: {
              webui: '/wiki/spaces/P/pages/555/Decision',
              base: 'https://example.atlassian.net/wiki',
            },
            version: { when: '2026-12-01T00:00:00.000Z' },
          },
        ],
        links: { base: 'https://example.atlassian.net/wiki' },
      }),
      getPage: async (id) => ({
        id,
        title: 'Decision doc',
        _links: {
          webui: '/wiki/spaces/P/pages/555/Decision',
          base: 'https://example.atlassian.net/wiki',
        },
        version: { when: '2026-12-01T00:00:00.000Z' },
        body: {
          storage: {
            value: '<p>We decided to keep permissions with the calling user because app-level access widened exposure.</p>',
          },
        },
      }),
    },
    github: {
      listPulls: async () => [
        {
          number: 7,
          title: 'Fix PROJ-1 regression',
          body: 'Addresses PROJ-1',
          html_url: 'https://github.com/octo/demo/pull/7',
          created_at: '2026-12-11T00:00:00.000Z',
          updated_at: '2026-12-12T00:00:00.000Z',
          user: { login: 'dev' },
          head: { ref: 'fix/proj-1' },
          base: { ref: 'main', repo: { full_name: 'octo/demo' } },
          comments: 1,
        },
        {
          number: 8,
          title: 'Bump dependencies',
          body: '',
          html_url: 'https://github.com/octo/demo/pull/8',
          created_at: '2026-12-11T00:00:00.000Z',
          updated_at: '2026-12-12T00:00:00.000Z',
          user: { login: 'dev' },
          head: { ref: 'chore/deps' },
          base: { ref: 'main', repo: { full_name: 'octo/demo' } },
          comments: 0,
        },
      ],
    },
    listGithubRepos: async () => ['octo/demo'],
    ...overrides,
  };
  return { deps, captured };
}

test('lineage assembles permitted Jira, Confluence and GitHub evidence', async () => {
  const { deps } = makeDeps();
  const result = await getIssueLineage(deps, 'PROJ-1');
  assert.equal(result.root.id, 'jira:PROJ-1');
  assert.equal(result.permissionLimited, false);
  const ids = result.items.map((i) => i.id);
  assert.ok(ids.includes('jira:PROJ-2'));
  assert.ok(!ids.includes('jira:PROJ-3'), 'inaccessible linked issue must be excluded');
  assert.ok(ids.includes('confluence:555'));
  assert.ok(ids.includes('github:octo/demo#7'));
  assert.ok(!ids.includes('github:octo/demo#8'), 'unrelated PR must be excluded');
  const relTypes = result.relationships.map((r) => `${r.fromId}->${r.toId}:${r.relationType}`);
  assert.ok(relTypes.some((r) => r.includes('jira:PROJ-1->jira:PROJ-2:blocks')));
  assert.ok(!relTypes.some((r) => r.includes('PROJ-3')), 'dangling relationship must be dropped');
  const gh = result.coverage.find((c) => c.source === 'github');
  assert.equal(gh.status, 'ok');
});

test('lineage root access denial returns permission-limited without enumeration', async () => {
  const { deps } = makeDeps({
    jira: {
      getIssue: async () => {
        throw new SourceError(ERROR_CODES.AUTH_REQUIRED, { source: 'jira' });
      },
      searchIssues: async () => ({ issues: [] }),
    },
  });
  const result = await getIssueLineage(deps, 'PROJ-9');
  assert.equal(result.permissionLimited, true);
  assert.equal(result.root, null);
  assert.equal(result.items.length, 0);
  assert.equal(result.coverage[0].status, 'inaccessible');
});

test('GitHub rate limit degrades coverage instead of failing the result', async () => {
  const { deps } = makeDeps();
  deps.github = {
    listPulls: async () => {
      throw new SourceError(ERROR_CODES.RATE_LIMITED, { source: 'github', retryAfterSeconds: 60 });
    },
  };
  const result = await getIssueLineage(deps, 'PROJ-1');
  assert.ok(result.items.length > 0);
  const gh = result.coverage.find((c) => c.source === 'github');
  assert.equal(gh.status, 'rate-limited');
  assert.ok(result.warnings.includes('RATE_LIMITED'));
  assert.ok(result.warnings.includes('PARTIAL_SOURCE'));
});

test('search anchors the issue and builds safe JQL', async () => {
  const { deps, captured } = makeDeps();
  const result = await searchWorkContext(deps, { query: 'regression', issueKey: 'PROJ-1', limit: 20 });
  assert.equal(result.root.id, 'jira:PROJ-1');
  assert.ok(result.items[0].id === 'jira:PROJ-1');
  assert.ok(captured.jqls[0].includes('key = PROJ-1'));
  assert.ok(captured.jqls[0].includes('summary ~ "regression"'));
});

test('search rejects unsafe query text', async () => {
  const { deps } = makeDeps();
  await assert.rejects(
    () => searchWorkContext(deps, { query: 'bad " quote', limit: 5 }),
    (e) => e.code === 'INVALID_INPUT',
  );
});

test('decision history returns documented statements with citations', async () => {
  const { deps } = makeDeps();
  const history = await getDecisionHistory(deps, 'PROJ-1');
  assert.equal(history.permissionLimited, false);
  assert.ok(history.statements.length >= 1);
  const stmt = history.statements.find((s) => s.sourceItemId === 'confluence:555');
  assert.ok(stmt, 'expected a statement from the decision doc');
  assert.equal(stmt.kind, 'documented');
  assert.ok(stmt.sourceUrl.includes('/wiki/'));
  assert.ok(stmt.text.includes('decided'));
  assert.equal(history.evidenceGap, null);
});

test('decision history reports an explicit gap when nothing is documented', async () => {
  const { deps } = makeDeps();
  const originalGetIssue = deps.jira.getIssue;
  deps.jira.getIssue = async (key) => {
    const issue = await originalGetIssue(key);
    if (key === 'PROJ-1') {
      return {
        ...issue,
        fields: {
          ...issue.fields,
          description: {
            type: 'doc',
            content: [
              { type: 'paragraph', content: [{ type: 'text', text: 'Routine status notes only.' }] },
            ],
          },
        },
      };
    }
    return issue;
  };
  deps.confluence.getPage = async (id) => ({
    id,
    title: 'Notes',
    _links: { webui: '/wiki/spaces/P/pages/555/Notes', base: 'https://example.atlassian.net/wiki' },
    version: { when: '2026-12-01T00:00:00.000Z' },
    body: { storage: { value: '<p>Weekly sync notes. No decisions recorded.</p>' } },
  });
  const history = await getDecisionHistory(deps, 'PROJ-1');
  assert.equal(history.statements.length, 0);
  assert.equal(
    history.evidenceGap,
    'No documented decision rationale was found in the accessible sources.',
  );
});

test('gateway-hosted self resolves browse URLs from serverInfo, fetched once', async () => {
  const gatewaySelf = 'https://api.atlassian.com/ex/jira/cloud-123/rest/api/3/issue/10001';
  let serverInfoCalls = 0;
  const { deps } = makeDeps({
    jira: {
      getIssue: async (key) => {
        if (key === 'PROJ-1') {
          return {
            ...rootIssueFixture(),
            self: gatewaySelf,
            fields: {
              ...rootIssueFixture().fields,
              issuelinks: [
                {
                  type: { name: 'Blocks', outward: 'blocks', inward: 'is blocked by' },
                  outward: true,
                  issue: { key: 'PROJ-2' },
                },
              ],
            },
          };
        }
        if (key === 'PROJ-2') return { ...linkedFixture(key), self: gatewaySelf };
        throw new SourceError(ERROR_CODES.AUTH_REQUIRED, { source: 'jira' });
      },
      searchIssues: async () => ({ issues: [], isLast: true }),
      getServerInfo: async () => {
        serverInfoCalls += 1;
        return 'https://one-atlas-ixua.atlassian.net';
      },
    },
  });
  const result = await getIssueLineage(deps, 'PROJ-1');
  assert.equal(result.root.url, 'https://one-atlas-ixua.atlassian.net/browse/PROJ-1');
  const linked = result.items.find((i) => i.id === 'jira:PROJ-2');
  assert.equal(linked.url, 'https://one-atlas-ixua.atlassian.net/browse/PROJ-2');
  assert.equal(serverInfoCalls, 1, 'serverInfo must be fetched at most once per invocation');
  assert.ok(!result.root.url.includes('api.atlassian.com'));
});

test('serverInfo failure leaves url undefined rather than a gateway link', async () => {
  const { deps } = makeDeps({
    jira: {
      getIssue: async () => ({
        ...rootIssueFixture(),
        self: 'https://api.atlassian.com/ex/jira/cloud-123/rest/api/3/issue/10001',
      }),
      searchIssues: async () => ({ issues: [], isLast: true }),
      getServerInfo: async () => {
        throw new SourceError(ERROR_CODES.RATE_LIMITED, { source: 'jira' });
      },
    },
  });
  const result = await getIssueLineage(deps, 'PROJ-1');
  assert.equal(result.root.url, undefined);
  assert.equal(result.permissionLimited, false);
});
