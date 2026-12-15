// Custom UI resolver for the Jira issue panel. Issue identity always
// comes from the panel extension context, never from the page.
// Named `makeResolver` import: the package's default class export does
// not survive Forge's CJS bundling interop (verified in live logs:
// "out_namespaceObject is not a constructor" at `new Resolver()`).
import { makeResolver } from '@forge/resolver';
import { createForgeDeps } from '../wiring.js';
import {
  requireCallerAccountId,
  accountIdFromResolverRequest,
  extensionIssueKey,
  sanitizeForLog,
} from '../security/context.js';
import * as workContext from '../services/workContext.js';
import { APP_ID, mcpUrlFromAppId } from '../config.js';

export const handler = makeResolver({
  async getIssueLineage(req) {
    try {
      requireCallerAccountId(accountIdFromResolverRequest(req));
      const issueKey = extensionIssueKey(req);
      return await workContext.getIssueLineage(createForgeDeps(), issueKey);
    } catch (err) {
      console.error('conduit resolver failure', sanitizeForLog({ code: err?.code ?? 'UPSTREAM_ERROR' }));
      throw err;
    }
  },

  async getMcpInfo(req) {
    requireCallerAccountId(accountIdFromResolverRequest(req));
    const mcpUrl = mcpUrlFromAppId(APP_ID);
    return { mcpUrl, appConfigured: Boolean(mcpUrl) };
  },
});
