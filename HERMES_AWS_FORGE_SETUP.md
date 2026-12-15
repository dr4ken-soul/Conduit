# Hermes on AWS — Forge setup

**Research update:** Read `RESEARCH_AND_CONSTRAINTS.md` for the no-payment boundary, multi-product listing limitation, one-bonus-prize rule, real repository and Rovo skill recommendation. It supersedes earlier conflicting assumptions.

**Approved product decisions:** Read `APPROVED_DECISIONS.md` for the complete Gate 0–8 record; those decisions govern this file. Outstanding details remain explicitly identified there.

The user has approved the specifications. Proceed with implementation only after separate explicit build authorization. Hermes runs on AWS; Telegram is the control channel. The user views and tests the deployed site in Chrome on a Windows PC. No `forge tunnel` through Hermes: build, `forge deploy`, then `forge install` or the appropriate documented upgrade command.

1. Verify supported Node LTS and Forge CLI requirements at https://developer.atlassian.com/platform/forge/getting-started/ . At review time docs report Node 22.23.4+ or 24.22.1+. Install a supported release in the AWS user's environment; install CLI globally for that user, without root or sudo, with `npm install -g @forge/cli`; check Node and `forge --version`.
2. Provision the free 90-day development site only after confirming current contest offer and flow at https://codegeist2026.devpost.com/resources and current Forge docs. Follow current CLI prompts (`forge site provision` if available); do not assume plan, Rovo entitlements or credit allowance.
3. Atlassian API token is a password. User creates a suitably scoped token via https://id.atlassian.com/manage-profile/security/api-tokens ; only provide it to Hermes through private 1-on-1 chat, never the Psycho HQ group or this assistant. Prefer a direct secure secret-entry channel where available; private Telegram chat itself is not a substitute for assessing security. Never log or commit token. Follow current `forge login` interactive or documented secret-stdin workflow. Never include secrets in shell command arguments.
4. Create/register the Forge project with current CLI; install only project-required libraries, build Custom UI, configure manifest and egress, deploy, and install to required products/sites. Confirm admin approvals, permissions, Rovo, Confluence compatibility and Graph connector access. Deploy before install. If blocked, explain exact missing permissions or action. Communicate site URL through Telegram, not secrets.
5. Prepare labeled demo Jira/Confluence/GitHub scenario with real source citations, deploy and test using real site and a permission-restricted user. Ask the user to perform browser-only or account-owner steps. Capture actual app for both desktop and mobile mockups, label emulation truthfully; do not fabricate.
6. The user-supplied logo is `assets/conduit-logo.png` in `https://github.com/dr4ken-soul/Conduit`; it contains the symbol and wordmark, so extract only the existing symbol for symbol-only placements. Explain any additional account connection, costs, scopes and data exposure before seeking consent.

Read CLAUDE.md COMPLETE IMPLEMENTATION rule and follow it exactly. Do not claim a partial deployment is complete. Credentials and user-dependent live tests are the only permissible remaining steps; external blockers must be reported.

## Operating boundaries

### Before setup
- The user has approved both specifications. Confirm they separately authorized implementation; these setup instructions do not grant that permission by themselves.
- Confirm AWS machine can run a supported Node release and access npm, Atlassian services, GitHub API and the required system packages. Do not change shared/global configuration without permission.
- Check the current Codegeist resources and Forge documentation because CLI flags, Node support, product availability and free allowances may change.
- User-provided values still pending: development site/account, access approvals, public demo GitHub repository and any final testing requiring user participation. Do not invent values or ask the user to paste credentials into this conversation.

### Node and Forge CLI
1. Inspect installed Node and npm versions and machine architecture.
2. If missing or unsupported, use an appropriate supported Node version manager or installation method for that host. Confirm the version again. As documented at review, Node 22.23.4+ or 24.22.1+ are supported, but verify current requirements rather than assuming a fixed major forever.
3. Install Forge CLI for the AWS user without root or sudo with `npm install -g @forge/cli`; verify `forge --version` and report the actual version. This is a global user-environment change, not a project dependency.
4. If installation fails, record the actual error and safely diagnose permissions, network and version support. Do not put access tokens into diagnostic output.

### Account and secret handling
1. Verify the Atlassian account is authorized to create and deploy the app and administer the target site; explain any account/permission requirements to the user.
2. User creates a scoped Forge CLI API token at `https://id.atlassian.com/manage-profile/security/api-tokens` using the current Atlassian flow. It is not an AI credit key.
3. The user must never send the token to this assistant or a group such as Psycho HQ. If a direct secure input is available, prefer it. User-directed private 1-on-1 Hermes chat is a separate channel; note that channel access and retention still carry risk.
4. Use the current interactive `forge login` flow or documented secret-stdin option. Do not paste a token as a shell argument, into source, logs or screenshots. If an agent cannot handle secret input without exposing it, stop and ask the user to use a safer channel.
5. For deployed application secrets, a local AWS `.env` is not automatically a deployed Forge secret. Use documented Forge encrypted environment variables or installation-specific secret storage as appropriate; variables are environment-specific and require redeploy. Do not implement Groq runtime unless the user later changes scope.

### Provision and initialize
1. Review current contest resources for the 90-day development-site offer and actual entitlement. If provisioning via the CLI is supported, run its current documented provisioning flow and capture the non-secret site URL.
2. Check which Jira, Confluence and Rovo features are actually enabled. Confirm limits and any Rovo credit allowance before promising a free demo.
3. Initialize or register the app from an approved repository using the current Forge CLI. Record real app ID, environment name and target site. Never insert a made-up ID into final code.
4. Install project dependencies at project scope with a lockfile. Verify package license, compatibility and cost. Do not install unrelated MCP servers or agent skills.
5. Configure source/product access, app compatibility, manifest modules and external permissions based on current verified documentation. Seek consent before connecting authenticated GitHub accounts.

### Build, deploy, install and share
1. Build the Custom UI first, point the Forge manifest to the correct generated resource, then run `forge deploy` for the selected environment.
2. Run the appropriate current `forge install` command or upgrade path for each supported product/site. Product installation, Confluence access and admin consent must be tested; Jira install does not automatically prove Confluence access.
3. Enable Rovo tools and external MCP exposure through the actual supported admin UI; verify the endpoint and OAuth flow independently. Do not claim a connection based on a copy-button click.
4. In Telegram, send the user the development-site URL and exact non-secret browser steps to open the issue panel. User tests on Windows Chrome, not inside Telegram.
5. Build changes locally, then redeploy and re-test. Do not use `forge tunnel` through Hermes; it can hang on this setup.

### Test and capture
- Validate issue navigation, graph/list parity, citations, source permission isolation, error/retry states, Rovo actions and MCP access.
- Confirm the GitHub connector actually ingests permitted data into Teamwork Graph; verify per-object rejections and separately verify the planned retrieval path.
- Use actual deployed app captures at desktop and mobile browser viewport sizes for the approved mockups. Record whether each was captured on a physical device or with emulation; never mislabel the method.
- Protect credentials and private customer data in browser sessions, screenshots, rendered assets and logs. Prefer labeled demo records.
- If real-browser authentication, capture, Rovo entitlement, GitHub access, or EAP membership is unavailable, report the blocker and required user action. Never represent a prototype as the requested final mockup.

### Marketplace / judging handoff
- Follow the verified direct submission flow and current caveats in BUILD_GUIDE.md. Publishing a Developer Space currently requires billing setup/consent and exposes profile information; user must approve those actions.
- Check distribution consequences before publishing: the installation link required for judges may be affected by listing state. Test the actual judge installation path.
- Do not accept agreements, create paid resources or submit the listing without explicit user authorization.

## Current no-payment decision tree
1. **Developer Space:** creating or using an account can involve billing consent or a prompt for payment details. Do not click agreement/consent or enter a payment method for the user without explicit informed permission.
2. **Forge usage:** Atlassian's current billing guidance states that, while usage is within the free threshold, payment is not required and apps can continue without a payment method. Check the actual billing dashboard and the current documentation; this is not a guarantee of unlimited use.
3. **Overage:** if usage exceeds allowance, a payable amount can arise even without a card. A missing card does not prevent debt. Avoid initiating billable overages and stop if the budget boundary is uncertain.
4. **Rovo:** check available credits and overage settings in the user's org; no paid overage activation without authorization.
5. **Marketplace:** the actual Developer Space publishing prerequisites and paid-to-customer multi-product listing must be explained to the user; no submission, billing consent or listing agreement on their behalf without explicit approval. Marketplace is optional for the main entry. For the direct form, see BUILD_GUIDE.md.
6. **Source documents:** `https://developer.atlassian.com/platform/forge/developer-space/billing-for-developer-spaces/`, `https://developer.atlassian.com/platform/forge/forge-platform-pricing/`, and `https://developer.atlassian.com/platform/forge/app-compatibility/`. Recheck rather than promising this policy cannot change.


## Symbol-only identity and favicon
The existing black symbol extracted from the user-supplied logo is the entire visual logo and favicon: no adjacent brand wordmark or project-name text as part of the logo. Preserve the transparent master asset; use it directly on sufficiently light surfaces and place it on a white/light neutral tile when needed for dark-theme contrast. Generate the favicon from the supplied symbol on an opaque light background for variable browser tab colors; verify small-size legibility. Do not create or substitute the mark. For the approved Jira issue-panel surface, the browser tab favicon belongs to the outer Jira page, not the embedded Custom UI. The Forge issue-panel module requires a title and Jira displays it above the panel and in its menu. Configure the supplied symbol as the module icon; do not claim that this changes the Jira tab favicon. Forge supports changeWindowTitle for certain other Jira page modules, but its documented list does not include issue panels. Product names may still occur in functional copy, accessible names and required host metadata. See FRONTEND_SPEC.md §M for exact behavior and accessibility.


## Supplied logo — exact location and handling
- Repository: `https://github.com/dr4ken-soul/Conduit` (branch `main`).
- Directory: `https://github.com/dr4ken-soul/Conduit/tree/main/assets`.
- Existing logo file: `assets/conduit-logo.png`; direct file: `https://github.com/dr4ken-soul/Conduit/blob/main/assets/conduit-logo.png`; raw image: `https://raw.githubusercontent.com/dr4ken-soul/Conduit/main/assets/conduit-logo.png`. Use the repository copy during implementation; do not invent a new identity.
- Inspection: transparent PNG, 2172 × 724 pixels; it contains the black symbol on the left and a Conduit wordmark on the right. Because the user requested symbol-only branding, extract/crop the existing symbol without changing its shape or including any of the wordmark. Retain the original file unmodified; verify the crop visually and preserve transparent padding.
- The checked `assets` directory contained only `.img` and `conduit-logo.png`; **no separate favicon file was visible**. Do not claim a separate file was found. If the user supplies a favicon later, use its actual path; otherwise derive a symbol-only icon from the provided logo for supported application-icon or independent-page uses, preserving the mark.
- Forge Jira issue-panel icon: bundle the symbol-only asset as a Forge resource and refer to it using documented `icon: resource:<resource-key>;<relative-path>`. This changes the issue-panel app icon, not Jira's outer browser-tab favicon. Test real Jira light/dark surfaces and use a suitable light backing where needed.
- The user intends to add these handoff files to this repository. Do not change remote content or build application code until the user separately authorizes implementation and grants any required access.

### Additional CLI verification
At the documentation check, the official Rovo MCP tutorial specifies Forge CLI 13.3.0 or later and Rovo activation. Install the currently supported CLI after the user authorizes the build, and verify its actual version rather than assuming 13.3.0 will remain the minimum: https://developer.atlassian.com/platform/forge/build-a-hello-world-rovo-mcp/ . Do not run `forge` or install it using root/sudo; choose a normal user-owned Node/npm setup.
