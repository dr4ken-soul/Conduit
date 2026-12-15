// App identity values that can only be known after registration.
// APP_ID is filled from manifest.yml `app.id` after `forge register`
// (build step 10). Until then it stays null and the panel honestly
// shows "MCP URL is not available yet." instead of a fabricated URL.
export const APP_ID = null;

export function mcpUrlFromAppId(appId) {
  if (!appId || typeof appId !== 'string') return null;
  const uuid = appId.split('/').pop();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid)) {
    return null;
  }
  return `https://mcp.atlassian.com/forge/${uuid}`;
}
