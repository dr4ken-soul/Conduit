// Custom UI resolver for the Jira issue panel. Issue identity always
// comes from the panel extension context, never from the page.
import Resolver from '@forge/resolver';
import { createForgeDeps } from '../wiring.js';
import {
  requireCallerAccountId,
  accountIdFromResolverRequest,
  extensionIssueKey,
  sanitizeForLog,
} from '../security/context.js';
import * as workContext from '../services/workContext.js';
import { APP_ID, mcpUrlFromAppId } from '../config.js';

const resolver = new Resolver();

resolver.define('getIssueLineage', async (req) => {
  try {
    requireCallerAccountId(accountIdFromResolverRequest(req));
    const issueKey = extensionIssueKey(req);
    return await workContext.getIssueLineage(createForgeDeps(), issueKey);
  } catch (err) {
    console.error('conduit resolver failure', sanitizeForLog({ code: err?.code ?? 'UPSTREAM_ERROR' }));
    throw err;
  }
});

resolver.define('getMcpInfo', async (req) => {
  requireCallerAccountId(accountIdFromResolverRequest(req));
  const mcpUrl = mcpUrlFromAppId(APP_ID);
  return { mcpUrl, appConfigured: Boolean(mcpUrl) };
});

export const handler = resolver.getDefinitions();
