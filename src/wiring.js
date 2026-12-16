// Forge runtime wiring shared by the resolver and the Rovo/MCP actions.
// This module imports @forge/api and must not be imported by unit tests;
// tests inject fakes into the services instead.
import { asUser, route, fetch as forgeFetch } from '@forge/api';
import { createJiraClient } from './services/jira.js';
import { createConfluenceClient } from './services/confluence.js';
import { createGithubClient } from './services/github.js';
import { readRegistry, configuredRepositories } from './graph-connector/registry.js';

// Forge's product request methods (`asUser().requestJira`) only accept a
// `Route` object created with the `route` export from '@forge/api'.
// The route() tagged template needs a literal template array, so we rebuild
// the template array here and let route() do the escaping/validation.
function forgeRouteBuilder(template, params = []) {
  const tpl = Object.assign([...template], { raw: [...template] });
  return route(tpl, ...params);
}

export async function listConfiguredGithubRepos() {
  const reg = await readRegistry();
  return configuredRepositories(reg);
}

export function createForgeDeps() {
  return {
    jira: createJiraClient(
      (path, opts) => asUser().requestJira(path, opts),
      forgeRouteBuilder,
    ),
    confluence: createConfluenceClient(
      (path, opts) => asUser().requestConfluence(path, opts),
      forgeRouteBuilder,
    ),
    github: createGithubClient((url, init) => forgeFetch(url, init)),
    listGithubRepos: listConfiguredGithubRepos,
    now: () => new Date(),
  };
}
