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

function keysOf(v) {
  if (v === null || v === undefined) return String(v);
  if (typeof v !== 'object') return typeof v;
  if (Array.isArray(v)) return 'array';
  return Object.keys(v).sort().join(',');
}

function contextAccountId(context) {
  if (!context || typeof context !== 'object') return null;
  // Forge platform context (rovo actions, triggers): identity lives at
  // context.principal.accountId. (Resolver requests expose it differently.)
  const principal = context.principal?.accountId;
  if (typeof principal === 'string' && principal.trim()) return principal.trim();
  const flat = context.accountId;
  if (typeof flat === 'string' && flat.trim()) return flat.trim();
  const nested = context.context?.accountId;
  if (typeof nested === 'string' && nested.trim()) return nested.trim();
  return null;
}

async function guarded(payload, context, fn) {
  try {
    const id = accountIdFromActionContext(context) ?? contextAccountId(context);
    requireCallerAccountId(id);
    return await fn();
  } catch (err) {
    if (err?.code === 'AUTH_REQUIRED') {
      // TEMP diagnostic: log the shape (keys only, no values) so we can see
      // where the platform hands over the caller identity for MCP invocations.
      console.error('conduit action identity-missing', sanitizeForLog({
        payloadKeys: keysOf(payload),
        payloadContextKeys: keysOf(payload?.context),
        contextKeys: keysOf(context),
        contextContextKeys: keysOf(context?.context),
      }));
    }
    console.error('conduit action failure', sanitizeForLog({ code: err?.code ?? 'UPSTREAM_ERROR' }));
    return { error: toFailureContract(err) };
  }
}

export async function searchWorkContext(payload, context) {
  return guarded(payload, context, async () => {
    assertObject(payload, 'Input');
    const query = validateQuery(payload.query);
    const issueKey = payload.issueKey ? validateIssueKey(payload.issueKey) : null;
    const limit = validateLimit(payload.limit);
    return workContext.searchWorkContext(createForgeDeps(), { query, issueKey, limit });
  });
}

export async function getIssueLineage(payload, context) {
  return guarded(payload, context, async () => {
    assertObject(payload, 'Input');
    return workContext.getIssueLineage(createForgeDeps(), payload.issueKey);
  });
}

export async function getDecisionHistory(payload, context) {
  return guarded(payload, context, async () => {
    assertObject(payload, 'Input');
    return workContext.getDecisionHistory(createForgeDeps(), payload.issueKey, {
      queryTerms: payload.queryTerms,
    });
  });
}
