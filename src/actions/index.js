// Rovo Studio actions and external MCP tools share these handlers.
// Each one enforces caller identity from the trusted invocation
// context, validates input, and returns either an evidence result or
// the structured failure contract { code, message, retryable }.
import { createForgeDeps } from '../wiring.js';
import {
  assertObject,
  validateQuery,
  validateIssueKey,
  validateLimit,
  toFailureContract,
} from '../contracts/validate.js';
import {
  requireCallerAccountId,
  accountIdFromActionContext,
  sanitizeForLog,
} from '../security/context.js';
import * as workContext from '../services/workContext.js';

async function guarded(context, fn) {
  try {
    requireCallerAccountId(accountIdFromActionContext(context));
    return await fn();
  } catch (err) {
    console.error('conduit action failure', sanitizeForLog({ code: err?.code ?? 'UPSTREAM_ERROR' }));
    return { error: toFailureContract(err) };
  }
}

export async function searchWorkContext(payload, context) {
  return guarded(context, async () => {
    assertObject(payload, 'Input');
    const query = validateQuery(payload.query);
    const issueKey = payload.issueKey ? validateIssueKey(payload.issueKey) : null;
    const limit = validateLimit(payload.limit);
    return workContext.searchWorkContext(createForgeDeps(), { query, issueKey, limit });
  });
}

export async function getIssueLineage(payload, context) {
  return guarded(context, async () => {
    assertObject(payload, 'Input');
    return workContext.getIssueLineage(createForgeDeps(), payload.issueKey);
  });
}

export async function getDecisionHistory(payload, context) {
  return guarded(context, async () => {
    assertObject(payload, 'Input');
    return workContext.getDecisionHistory(createForgeDeps(), payload.issueKey, {
      queryTerms: payload.queryTerms,
    });
  });
}
