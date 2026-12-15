# GitHub Teamwork Graph connector — admin guide

The Conduit app includes an optional Teamwork Graph connector that mirrors one **public** GitHub repository into Teamwork Graph as an `atlassian:repository` object plus `atlassian:pull-request` objects for its pull requests. Rovo experiences on the site can then retrieve that data through Teamwork Graph (subject to the site's Rovo configuration).

## Before you connect

- The Conduit Forge app must already be installed on the site.
- **Visibility warning:** ingested repository and pull request records are visible to **everyone in the Atlassian workspace**. The connector declares that it does not replicate source permissions. Only connect repositories you are authorized to share workspace-wide.
- No GitHub token is requested, stored or used. Conduit reads the public GitHub REST API anonymously. Private repositories are rejected during validation.

## Connect a repository

1. Open the site's **Teamwork Graph connectors** administration (Site settings).
2. Choose **Connect source** and select the GitHub connector provided by Conduit. The connector appears under the Conduit branding.
3. Enter the repository in `owner/name` form, for example `octocat/hello-world`.
4. Save. Conduit validates the repository immediately:
   - an unknown or non-public repository is rejected with the reason shown in the form;
   - a GitHub rate limit surfaces as a "try again later" validation error.
5. On success, Conduit schedules a recurring sync every 30 minutes. The first sync runs on the platform schedule.

## What gets synced

Each run performs a full mirror (not an incremental delta):

- the repository object (name, description, URL, timestamps, fork parent when present);
- up to **200 most recently updated pull requests** (all states: open, draft, merged, declined), including title, URL, branches, author, reviewers, comment count and body excerpt;
- pull request → Jira issue associations extracted from bounded issue-key mentions in the title, body and branch name (textual mentions only);
- deletions: graph objects for pull requests that fall out of the GitHub result set are removed, so the graph mirrors GitHub exactly.

If GitHub removes or renames the repository, the next sync reports `ENTITY_NOT_FOUND` and the task fails visibly rather than silently keeping stale data. Partial validation rejections from Teamwork Graph fail the run with a count in the task status; nothing is marked synced that was rejected.

## Troubleshooting

- **"Only public GitHub repositories are supported"** — the repository is private. Make it public or choose another repository.
- **"not found or is not publicly accessible"** — check the `owner/name` spelling; renamed repositories need the new name re-entered (re-saving the connection updates the schedule).
- **Rate limited** — anonymous GitHub API limits are per-IP. Wait and let the next scheduled run retry; the task status shows `RATE_LIMITED`.
- **No Rovo results after syncing** — ingestion is not retrieval. Confirm Rovo is enabled for the site and allow indexing time; connector data retrieval in Rovo experiences depends on site configuration and is verified by a live test, not by sync success alone.
- **Disconnecting** — deleting the connector in Teamwork Graph administration removes Conduit's registry entry and stops future syncs; the platform removes the ingested graph data.
