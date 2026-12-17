import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRepositorySlug } from '../src/services/github.js';

test('parseRepositorySlug accepts owner/name', () => {
  const parsed = parseRepositorySlug('dr4ken-soul/Conduit');
  assert.equal(parsed.slug, 'dr4ken-soul/Conduit');
  assert.equal(parsed.owner, 'dr4ken-soul');
  assert.equal(parsed.repo, 'Conduit');
});

test('parseRepositorySlug rejects malformed values', () => {
  for (const bad of ['', 'no-slash', 'a/b/c', 'owner/', '/repo', 'owner/re po']) {
    assert.equal(parseRepositorySlug(bad), null);
  }
});
