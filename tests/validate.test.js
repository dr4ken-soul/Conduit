import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateIssueKey,
  validateQuery,
  validateLimit,
  SourceError,
  ERROR_CODES,
  toFailureContract,
} from '../src/contracts/validate.js';

test('validateIssueKey accepts and normalizes valid keys', () => {
  assert.equal(validateIssueKey('PROJ-123'), 'PROJ-123');
  assert.equal(validateIssueKey(' proj-42 '), 'PROJ-42');
  assert.equal(validateIssueKey('A1_B-1'), 'A1_B-1');
});

test('validateIssueKey rejects malformed keys', () => {
  for (const bad of ['', 'PROJ', '123-4', 'PROJ-', '-1', 'PROJ-ABC', 'PR OJ-1', 42, null]) {
    assert.throws(
      () => validateIssueKey(bad),
      (e) => e instanceof SourceError && e.code === ERROR_CODES.INVALID_INPUT,
      `expected INVALID_INPUT for ${String(bad)}`,
    );
  }
});

test('validateQuery trims, collapses space and rejects unsafe input', () => {
  assert.equal(validateQuery('  hello   world '), 'hello world');
  assert.throws(() => validateQuery(''), (e) => e.code === 'INVALID_INPUT');
  assert.throws(() => validateQuery('has "quotes"'), (e) => e.code === 'INVALID_INPUT');
  assert.throws(() => validateQuery('back\\slash'), (e) => e.code === 'INVALID_INPUT');
  assert.throws(() => validateQuery('x'.repeat(201)), (e) => e.code === 'INVALID_INPUT');
  assert.equal(validateQuery(undefined, { required: false }), null);
  assert.equal(validateQuery('   ', { required: false }), null);
});

test('validateLimit defaults and clamps', () => {
  assert.equal(validateLimit(undefined), 20);
  assert.equal(validateLimit(null), 20);
  assert.equal(validateLimit('nope'), 20);
  assert.equal(validateLimit(0), 1);
  assert.equal(validateLimit(999), 50);
  assert.equal(validateLimit(7.9), 7);
});

test('failure contract hides internals and carries retryability', () => {
  const limited = new SourceError(ERROR_CODES.RATE_LIMITED, { retryAfterSeconds: 12.2, source: 'github' });
  const f = toFailureContract(limited);
  assert.equal(f.code, 'RATE_LIMITED');
  assert.equal(f.retryable, true);
  assert.equal(f.retryAfterSeconds, 13);
  assert.equal(f.source, 'github');
  const unknown = toFailureContract(new Error('secret upstream detail'));
  assert.equal(unknown.code, 'UPSTREAM_ERROR');
  assert.ok(!unknown.message.includes('secret'));
});
