# Conduit

Conduit is a Forge app that traces Jira work to the evidence behind it. It ships three surfaces over one permission-checked evidence core:

- **Jira issue panel** (Custom UI + React Flow): a Graph / List / Connect panel on the issue view showing linked issues with direction preserved, related Confluence documents, and GitHub pull requests that mention the issue. Every node opens its real source.
- **Rovo Studio actions + agent**: three read-only actions (`search-work-context`, `get-issue-lineage`, `get-decision-history`) and the Conduit Evidence Analyst agent/skill, which answer only from cited evidence and label interpretation as interpretation.
- **External MCP tools**: the same three tools exposed over MCP at `https://mcp.atlassian.com/forge/<app-id>` for external AI clients (OAuth 2.1 consent, streamable HTTP).

Plus an optional **GitHub Teamwork Graph connector** that mirrors a public repository and its pull requests into Teamwork Graph so Rovo experiences can retrieve them.

## How evidence works

Every tool call runs with the invoking user's Atlassian permissions (`api.asUser()`). There is no app-level fallback: if the caller cannot see an issue or page, it does not appear, and restricted items are never enumerated by existence. Each returned item carries its canonical source URL; each relationship is asserted only from a real source record (Jira link types with direction, Confluence page links, GitHub issue-key mentions). Source failures degrade into coverage metadata (`ok`, `empty`, `unavailable`, `inaccessible`, `rate-limited`) and controlled warnings — never into fabricated empty success. `get-decision-history` returns only statements a source explicitly supports, each with its citation, or the explicit gap: "No documented decision rationale was found in the accessible sources."

## Repository layout

```
manifest.yml                  Forge app definition (all modules)
src/
  contracts/validate.js       input validation + failure contract
  security/context.js         caller identity (fail-closed) + log redaction
  services/
    jira.js                   Jira REST (issue, JQL search, ADF helpers)
    confluence.js             Confluence REST (search, page bodies)
    github.js                 public GitHub REST (anonymous, rate-limit aware)
    evidence.js               normalization to EvidenceItem/Relationship
    workContext.js            the three evidence services
    http.js                   non-enumerating error mapping
  actions/index.js            Rovo/MCP action handlers
  resolvers/index.js          panel resolver (issue key from extension context)
  graph-connector/            Teamwork Graph connector + pure mapping + KVS registry
  wiring.js                   Forge-runtime client wiring
  config.js                   registered app id + MCP URL derivation
skills/conduit-evidence-analyst/SKILL.md
static/conduit/               Custom UI (React + Vite + React Flow)
assets/conduit-logo.png       supplied source logo (unmodified)
tests/                        node:test suites (validation, evidence, services, mapping)
docs/connector.md             GitHub connector admin guide
```

## Local development

```bash
# Node 22.23.4+ or 24.22.1+ (the Forge CLI supports Node 22.x/24.x)
npm install
npm run build:ui      # build the panel into static/conduit/build
npm test              # unit tests (no network, no Forge runtime needed)

# Local visual QA with a clearly labeled preview fixture (dev only):
npx vite --config static/conduit/vite.config.js --port 5173 --host 127.0.0.1
# open http://127.0.0.1:5173/?preview=1
```

The preview fixture exists only in development builds (`import.meta.env.DEV` + `?preview=1`) and renders a persistent "Preview fixture — not live data" banner. Production code always calls the resolver.

## Deploy (no tunnel)

```bash
forge register            # once: creates the app id -> put it in manifest.yml app.id and src/config.js APP_ID
forge lint
forge deploy
forge install --environment production --site <your-site>
```

`forge tunnel` is not used. Authentication uses an Atlassian API token with Forge scopes, created by the account owner at https://id.atlassian.com/manage-profile/security/api-tokens and provided only through a private channel (see `.env.example`). Never commit tokens; `.env` is gitignored.

After deploy, enable the MCP endpoint for the site (admin: app settings -> external MCP access), then the panel's Connect tab shows the copyable endpoint URL.

## Installation link (sharing the app)

The Forge installation link is generated in the Developer Console, on the app's **Distribution** page:

- Developer Console app page: https://developer.atlassian.com/console/myapps/d005e8aa-51c5-469a-945a-3b5a772bb2e1
- Distribution page: https://developer.atlassian.com/console/myapps/d005e8aa-51c5-469a-945a-3b5a772bb2e1/distribution
- Install entry point for this app id: https://developer.atlassian.com/console/install/d005e8aa-51c5-469a-945a-3b5a772bb2e1

To get the shareable link:

1. Open the Distribution page while logged in as the app owner (it requires a browser login; the CLI cannot read or set it).
2. Under **Distribution controls**, select **Edit**.
3. Choose **Sharing** (anyone with the link) or **Sharing within organization** (only app-owner org members), fill in the app details and save.
4. Select the Atlassian products to install onto (Jira and Confluence for Conduit; selecting both means the installing site must run both).
5. Copy the generated installation link from the page.

Notes:

- The installing user must be a site admin.
- Apps with a Marketplace license in the manifest or a Marketplace listing submission cannot be shared via installation link. Conduit has no `licensing` entry and is not listed, so the link is available.
- Setting the distribution status to **Sharing** does not publish the app; it only makes the installation link usable.
- The app is installed on the development site `one-atlas-ixua.atlassian.net` in the `production` environment (installation id `79f4e4d3-b986-4448-91c3-dd9300c6ff69`).

## GitHub connector

See [docs/connector.md](docs/connector.md). Summary: an admin enters one public `owner/name` repository; Conduit validates it anonymously, then every 30 minutes mirrors the repository and up to 200 most recent pull requests (all states) into Teamwork Graph, deleting graph objects that GitHub no longer returns. No GitHub token is ever requested or stored. **Those ingested records are visible to everyone in the Atlassian workspace** — only connect repositories you are authorized to share that widely.

## Verified boundaries

- **Rovo retrieval is built in, after connection + indexing.** Atlassian's Teamwork Graph docs list `Repository` and `Pull request` among the object types indexed in Rovo Search and Chat, and connector data becomes accessible in Search, Rovo Chat and Rovo Agents once integrated. In practice: a workspace admin connects the connector, the first sync runs, and indexing finishes (allow a few minutes) — before that, ingested objects simply are not indexed yet, which is expected behaviour, not a failure.
- Pull requests associate to issues by explicit issue-key mention — a real textual link, labelled as such in the evidence model. It shows the PR references the issue; it is not dressed up as proof of causation or approval.
- The connector declares `mirror` sync: a full mirror every 30 minutes, capped at the 200 most recent PRs per repository. Older PRs outside the window are removed from the graph to keep the mirror exact — declared behaviour, so the graph never silently drifts from GitHub.
- Confluence evidence follows the caller's permissions: it appears where Confluence is installed and the calling user has access. That is the permission model working as designed, not missing data.
- The panel's graph is keyboard-operable (tabs, nodes, list) — see the accessibility notes in `FRONTEND_SPEC.md`.

## Specifications

Behavior is governed by the approved specs in this repo: `APPROVED_DECISIONS.md` (_locked decisions), `APP_BLUEPRINT.md` (architecture and contracts), `FRONTEND_SPEC.md` (panel UI), plus `CLAUDE.md`, `BUILD_GUIDE.md`, `HERMES_AWS_FORGE_SETUP.md` and `RESEARCH_AND_CONSTRAINTS.md`.

## Demo linkage

This pull request references `CLSD-1` so Conduit can demonstrate linking a
GitHub pull request to a Jira issue by textual key mention. The association
is a textual link, not proof of causality or approval.
