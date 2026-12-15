// Shared HTTP status -> SourceError mapping for Atlassian API clients.
// Messages here are generic by design: upstream response bodies are
// never echoed, and 401/403/404 collapse into one non-enumerating
// AUTH_REQUIRED so restricted content cannot be probed by existence.
import { SourceError, ERROR_CODES } from '../contracts/validate.js';

function retryAfterSecondsFrom(res) {
  const retryAfter = Number(res.headers?.get?.('retry-after'));
  if (Number.isFinite(retryAfter) && retryAfter > 0) return retryAfter;
  return null;
}

export async function ensureOk(res, source) {
  if (res.ok) return;
  if (res.status === 401 || res.status === 403 || res.status === 404) {
    throw new SourceError(ERROR_CODES.AUTH_REQUIRED, { source });
  }
  if (res.status === 429) {
    throw new SourceError(ERROR_CODES.RATE_LIMITED, {
      source,
      retryAfterSeconds: retryAfterSecondsFrom(res),
    });
  }
  if (res.status >= 500) {
    throw new SourceError(ERROR_CODES.SOURCE_UNAVAILABLE, { source });
  }
  throw new SourceError(ERROR_CODES.UPSTREAM_ERROR, { source, retryable: false });
}
