// App identity values that can only be known after registration.
// APP_ID matches manifest.yml `app.id` (set by `forge register`).
export const APP_ID = 'ari:cloud:ecosystem::app/d005e8aa-51c5-469a-945a-3b5a772bb2e1';

export function mcpUrlFromAppId(appId) {
  if (!appId || typeof appId !== 'string') return null;
  const uuid = appId.split('/').pop();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid)) {
    return null;
  }
  return `https://mcp.atlassian.com/forge/${uuid}`;
}
