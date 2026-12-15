import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ensureOk } from '../src/services/http.js';
import { ERROR_CODES } from '../src/contracts/validate.js';

test('ensureOk accepts 200 when ok flag is absent (Forge runtime shape)', async () => {
  await ensureOk({ status: 200 }, 'jira');
  await ensureOk({ status: 204 }, 'jira');
});

test('ensureOk respects explicit ok flag', async () => {
  await ensureOk({ status: 200, ok: true }, 'jira');
});

test('ensureOk maps 401/403/404 to AUTH_REQUIRED', async () => {
  for (const status of [401, 403, 404]) {
    await assert.rejects(
      () => ensureOk({ status, ok: false }, 'jira'),
      (err) => err.code === ERROR_CODES.AUTH_REQUIRED,
    );
  }
});

test('ensureOk maps 429 and 5xx distinctly', async () => {
  await assert.rejects(
    () => ensureOk({ status: 429, ok: false, headers: { get: () => '30' } }, 'jira'),
    (err) => err.code === ERROR_CODES.RATE_LIMITED && err.retryAfterSeconds === 30,
  );
  await assert.rejects(
    () => ensureOk({ status: 503, ok: false }, 'jira'),
    (err) => err.code === ERROR_CODES.SOURCE_UNAVAILABLE,
  );
});
