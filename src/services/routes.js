// Route building for product REST calls.
//
// Forge's product request methods (`asUser().requestJira`) only accept a
// `Route` object created with the `route` export from '@forge/api'.
// Service modules stay dependency-free (and unit-testable) by receiving a
// builder function; the Forge runtime injects the real one, tests and the
// local harness use the string builder below.
//
// A route is a template split into literal fragments plus the values that
// fill the gaps. Once a fragment contains '?' or '#', following values are
// query parameters and get URL-encoded; earlier values are path segments
// and are rejected if they try to escape the path.

export function splitRoute(template) {
  if (!Array.isArray(template)) throw new TypeError('route template must be an array');
  return template;
}

function isQueryFragment(fragment) {
  return fragment.includes('?') || fragment.includes('#');
}

// String-based builder used by unit tests and the local harness.
export function stringRouteBuilder(template, params = []) {
  const parts = splitRoute(template);
  let mode = 'path';
  let result = '';
  for (let i = 0; i < parts.length; i += 1) {
    const fragment = parts[i];
    if (isQueryFragment(fragment)) mode = 'query';
    result += fragment;
    if (i >= params.length) break;
    const value = params[i];
    if (mode === 'query') {
      result += encodeURIComponent(String(value));
    } else {
      const str = String(value);
      if (str.includes('/') || str.includes('\\') || str.includes('..')) {
        throw new Error('Disallowing path manipulation attempt in route parameter.');
      }
      result += str;
    }
  }
  return result;
}
