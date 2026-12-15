// Input validation, error taxonomy and the shared failure contract.
// Blueprint references: APP_BLUEPRINT sections 2.4, 3.1-3.4, 14.

export const ERROR_CODES = Object.freeze({
  INVALID_INPUT: 'INVALID_INPUT',
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  RATE_LIMITED: 'RATE_LIMITED',
  SOURCE_UNAVAILABLE: 'SOURCE_UNAVAILABLE',
  UPSTREAM_ERROR: 'UPSTREAM_ERROR',
});

const SAFE_MESSAGES = Object.freeze({
  INVALID_INPUT: 'The request input is invalid. Check the issue key format (for example PROJ-123) or the query text and try again.',
  AUTH_REQUIRED: 'Access was denied by the source. The calling user may not have permission for this content, or additional consent is required.',
  RATE_LIMITED: 'A source rate limit was reached. Try again later.',
  SOURCE_UNAVAILABLE: 'A source is temporarily unavailable. Try again later.',
  UPSTREAM_ERROR: 'A source returned an unexpected error.',
});

export class SourceError extends Error {
  constructor(code, { message, retryable, retryAfterSeconds, source } = {}) {
    super(message ?? SAFE_MESSAGES[code] ?? SAFE_MESSAGES.UPSTREAM_ERROR);
    this.name = 'SourceError';
    this.code = code;
    this.retryable =
      retryable ?? (code === ERROR_CODES.RATE_LIMITED || code === ERROR_CODES.SOURCE_UNAVAILABLE);
    this.source = source ?? null;
    if (Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0) {
      this.retryAfterSeconds = Math.ceil(retryAfterSeconds);
    }
  }
}

export function toFailureContract(err) {
  if (err instanceof SourceError) {
    const failure = {
      code: err.code,
      message: err.message,
      retryable: err.retryable,
    };
    if (err.retryAfterSeconds) failure.retryAfterSeconds = err.retryAfterSeconds;
    if (err.source) failure.source = err.source;
    return failure;
  }
  return {
    code: ERROR_CODES.UPSTREAM_ERROR,
    message: SAFE_MESSAGES.UPSTREAM_ERROR,
    retryable: true,
  };
}

const ISSUE_KEY_RE = /^[A-Z][A-Z0-9_]*-[0-9]{1,10}$/;

export function validateIssueKey(value) {
  if (typeof value !== 'string') {
    throw new SourceError(ERROR_CODES.INVALID_INPUT, {
      message: 'An issue key string is required, for example PROJ-123.',
    });
  }
  const key = value.trim().toUpperCase();
  if (key.length < 3 || key.length > 64 || !ISSUE_KEY_RE.test(key)) {
    throw new SourceError(ERROR_CODES.INVALID_INPUT, {
      message: 'The issue key must look like PROJ-123: a project key, a hyphen, and a number.',
    });
  }
  return key;
}

const CONTROL_RE = /[\u0000-\u001F\u007F]/;
const QUERY_MAX = 200;

export function validateQuery(value, { required = true } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw new SourceError(ERROR_CODES.INVALID_INPUT, {
        message: 'A non-empty query string is required.',
      });
    }
    return null;
  }
  if (typeof value !== 'string') {
    throw new SourceError(ERROR_CODES.INVALID_INPUT, {
      message: 'The query must be a string.',
    });
  }
  const query = value.trim().replace(/\s+/g, ' ');
  if (query.length === 0) {
    if (required) {
      throw new SourceError(ERROR_CODES.INVALID_INPUT, {
        message: 'A non-empty query string is required.',
      });
    }
    return null;
  }
  if (query.length > QUERY_MAX || CONTROL_RE.test(query) || /["\\]/.test(query)) {
    throw new SourceError(ERROR_CODES.INVALID_INPUT, {
      message: `The query must be at most ${QUERY_MAX} characters and must not contain quotes, backslashes or control characters.`,
    });
  }
  return query;
}

export function validateLimit(value, { defaultValue = 20, min = 1, max = 50 } = {}) {
  if (value === undefined || value === null || value === '') return defaultValue;
  const n = Number(value);
  if (!Number.isFinite(n)) return defaultValue;
  const int = Math.floor(n);
  return Math.min(max, Math.max(min, int));
}

export function assertObject(value, label = 'Input') {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new SourceError(ERROR_CODES.INVALID_INPUT, {
      message: `${label} must be an object.`,
    });
  }
  return value;
}
