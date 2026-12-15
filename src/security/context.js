// Caller identity handling. Identity always comes from the trusted
// Forge invocation context, never from model- or user-supplied payload
// fields. If no principal is available we fail closed; we never fall
// back to app-level privileges. Blueprint section 2.5.
import { SourceError, ERROR_CODES, validateIssueKey } from '../contracts/validate.js';

function cleanAccountId(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

export function accountIdFromActionContext(context) {
  return cleanAccountId(context?.accountId);
}

export function accountIdFromResolverRequest(req) {
  return cleanAccountId(req?.context?.accountId);
}

export function requireCallerAccountId(accountId) {
  const id = cleanAccountId(accountId);
  if (!id) {
    throw new SourceError(ERROR_CODES.AUTH_REQUIRED, {
      message: 'Caller identity is not available for this invocation. Access was denied.',
    });
  }
  return id;
}

export function extensionIssueKey(req) {
  const ctx = req?.context ?? {};
  const raw =
    ctx.extension?.issue?.key ??
    ctx.issue?.key ??
    ctx.extension?.issueKey ??
    ctx.issueKey;
  return validateIssueKey(raw);
}

const SECRET_KEY_RE = /token|secret|password|authorization|cookie|api[-_]?key/i;

export function redactSecrets(value, depth = 0) {
  if (depth > 6) return '[truncated]';
  if (typeof value === 'string') {
    return value.length > 500 ? `${value.slice(0, 500)}…[truncated]` : value;
  }
  if (Array.isArray(value)) return value.map((v) => redactSecrets(v, depth + 1));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = SECRET_KEY_RE.test(k) ? '[redacted]' : redactSecrets(v, depth + 1);
    }
    return out;
  }
  return value;
}

export function sanitizeForLog(value) {
  try {
    return JSON.stringify(redactSecrets(value));
  } catch {
    return '"[unserializable]"';
  }
}
