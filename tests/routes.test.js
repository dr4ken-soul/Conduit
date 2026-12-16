import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stringRouteBuilder } from '../src/services/routes.js';

test('stringRouteBuilder builds path plus query values', () => {
  const url = stringRouteBuilder(['/rest/api/3/issue/', '?fields='], ['CLSD-1', 'summary,status']);
  assert.equal(url, '/rest/api/3/issue/CLSD-1?fields=summary%2Cstatus');
});

test('stringRouteBuilder builds a query-only route', () => {
  assert.equal(stringRouteBuilder(['/rest/api/3/search/jql']), '/rest/api/3/search/jql');
});

test('stringRouteBuilder encodes query values', () => {
  const url = stringRouteBuilder(
    ['/wiki/rest/api/content/search?cql=', '&limit='],
    ['text ~ "CLSD-1"', '10'],
  );
  assert.ok(url.startsWith('/wiki/rest/api/content/search?cql='));
  assert.ok(url.includes('&limit=10'));
  assert.ok(!url.includes(' '));
});

test('stringRouteBuilder rejects path traversal in path params', () => {
  assert.throws(() => stringRouteBuilder(['/rest/api/3/issue/', '?fields='], ['../admin', 'summary']));
  assert.throws(() => stringRouteBuilder(['/rest/api/3/issue/', '?fields='], ['a/b', 'summary']));
});
