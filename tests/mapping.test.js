import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  repoToObject,
  prToObject,
  diffDeletions,
  chunk,
  repositoryObjectId,
  pullRequestObjectId,
} from '../src/graph-connector/mapping.js';

const repo = {
  full_name: 'octo/demo',
  name: 'demo',
  html_url: 'https://github.com/octo/demo',
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-12-01T00:00:00.000Z',
  description: 'demo repo',
  private: false,
};

function prFixture(overrides = {}) {
  return {
    number: 7,
    title: 'Fix PROJ-1 regression',
    body: 'Addresses PROJ-1 and PROJ-2',
    html_url: 'https://github.com/octo/demo/pull/7',
    created_at: '2026-12-11T00:00:00.000Z',
    updated_at: '2026-12-12T00:00:00.000Z',
    state: 'open',
    draft: false,
    merged_at: null,
    comments: 3,
    user: { login: 'dev' },
    head: { ref: 'fix/proj-1' },
    base: { ref: 'main', repo: { full_name: 'octo/demo' } },
    requested_reviewers: [{ login: 'rev1' }],
    ...overrides,
  };
}

test('repo object carries required fields and workspace permissions', () => {
  const obj = repoToObject(repo);
  assert.equal(obj.id, repositoryObjectId(repo));
  assert.equal(obj.schemaVersion, '2.0');
  assert.ok(obj.updateSequenceNumber >= 1);
  assert.equal(obj['atlassian:repository'].name, 'demo');
  assert.deepEqual(obj.permissions, [
    { accessControls: [{ principals: [{ type: 'ATLASSIAN_WORKSPACE' }] }] },
  ]);
});

test('pr object maps status, container, reviewers and associations', () => {
  const obj = prToObject(prFixture());
  assert.equal(obj.id, pullRequestObjectId(prFixture()));
  assert.equal(obj.containerKey.type, 'atlassian:repository');
  assert.equal(obj.containerKey.value.repositoryId, 'github:octo/demo');
  const ext = obj['atlassian:pull-request'];
  assert.equal(ext.displayId, '#7');
  assert.equal(ext.status, 'open');
  assert.equal(ext.sourceBranch, 'fix/proj-1');
  assert.equal(ext.destinationBranch, 'main');
  assert.equal(ext.commentCount, 3);
  assert.deepEqual(ext.reviewers, [{ externalId: 'rev1' }]);
  assert.deepEqual(obj.associations, {
    lastUpdatedAt: prFixture().updated_at,
    set: [{ associationType: 'issueIdOrKeys', values: ['PROJ-1', 'PROJ-2'] }],
  });
});

test('pr status mapping covers draft, merged and declined', () => {
  assert.equal(prToObject(prFixture({ draft: true }))['atlassian:pull-request'].status, 'draft');
  assert.equal(
    prToObject(prFixture({ state: 'closed', merged_at: '2026-12-12T01:00:00.000Z' }))[
      'atlassian:pull-request'
    ].status,
    'merged',
  );
  assert.equal(
    prToObject(prFixture({ state: 'closed', merged_at: null }))['atlassian:pull-request'].status,
    'declined',
  );
});

test('pr without issue keys has no associations field', () => {
  const obj = prToObject(prFixture({ title: 'Tidy docs', body: 'no keys here', head: { ref: 'docs' } }));
  assert.equal(obj.associations, undefined);
});

test('diffDeletions and chunk behave at bulk boundaries', () => {
  assert.deepEqual(diffDeletions(['a', 'b', 'c'], ['b']), ['a', 'c']);
  assert.deepEqual(diffDeletions([], ['x']), []);
  const parts = chunk(Array.from({ length: 250 }, (_, i) => i), 100);
  assert.deepEqual(
    parts.map((p) => p.length),
    [100, 100, 50],
  );
});
