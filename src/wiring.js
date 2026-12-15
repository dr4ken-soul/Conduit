// Forge runtime wiring shared by the resolver and the Rovo/MCP actions.
// This module imports @forge/api and must not be imported by unit tests;
// tests inject fakes into the services instead.
import api from '@forge/api';
import { createJiraClient } from './services/jira.js';
import { createConfluenceClient } from './services/confluence.js';
import { createGithubClient } from './services/github.js';
import { readRegistry, configuredRepositories } from './graph-connector/registry.js';

export async function listConfiguredGithubRepos() {
  const reg = await readRegistry();
  return configuredRepositories(reg);
}

export function createForgeDeps() {
  return {
    jira: createJiraClient((path, opts) => api.asUser().requestJira(path, opts)),
    confluence: createConfluenceClient((path, opts) => api.asUser().requestConfluence(path, opts)),
    github: createGithubClient(),
    listGithubRepos: listConfiguredGithubRepos,
    now: () => new Date(),
  };
}
