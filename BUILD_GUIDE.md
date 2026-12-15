# Conduit — Build and submission guide

**Research update:** Read `RESEARCH_AND_CONSTRAINTS.md` for the no-payment boundary, multi-product listing limitation, one-bonus-prize rule, real repository and Rovo skill recommendation. It supersedes earlier conflicting assumptions.

**Approved product decisions:** Read `APPROVED_DECISIONS.md` for the complete Gate 0–8 record; those decisions govern this file. Outstanding details remain explicitly identified there.

**Implementation guide.** Read FRONTEND_SPEC.md, APP_BLUEPRINT.md, CLAUDE.md and HERMES_AWS_FORGE_SETUP.md completely. The user has explicitly approved the specifications. Begin implementation only after the user separately authorizes the build.

## COMPLETE IMPLEMENTATION — explicit command
When instructed to **build completely**, implement everything end-to-end: all agreed features, functions, integrations, configuration, deployment and live integrations, not merely local mocks or partials. Run every possible test, verify, troubleshoot and fix issues. Only credentials/secrets requiring user input and final live testing requiring user participation may remain. Never claim complete while unfinished; if blocked by an external dependency or permission, report exactly what is blocked and needed.

## Execution sequence
1. Recheck current official APIs, Forge/Node requirements, Rovo and TWG availability, contest rules, license/cost/security of each selected dependency; report new constraints and get approval for paid/authenticated services. See setup file for AWS/Telegram security; never forge tunnel.
2. Build approved responsive Custom UI and action services with the specified evidence/permission model. Integrate GitHub public demo repository and actual TWG connector; check connection, writes including partial rejects, changes, deletions, provenance, least privilege. Verify Confluence compatibility and Rovo Studio availability. Direct Graph API only with approved EAP and test-org restrictions.
3. Create labeled demo data with documented linked decisions; test Rovo primary and external MCP independently where client access is authorized. Verify citations, negative permission cases, error handling and absence of fabricated data. Verify credit allowances rather than promising no cost.
4. Build desktop and mobile browser captures from the real deployed app. Use appropriate installed professional capture and design/3D tools after research; document tool versions, install scope, source licenses and settings. Both mockups must show real captures and be legible. Never present mobile emulation as a physical device test. Troubleshoot genuine failures; disclose blockers without silently downgrading the deliverable.
5. Run unit/integration/accessibility/keyboard/reduced-motion/responsive tests; deploy, install, verify with user and provide reproducible setup. Audit secret leaks and screenshot contents. Do not claim completeness while blocked.

## Marketplace submission checklist — verify UI and eligibility at submission time
Marketplace publishing is optional and bonus eligibility must be checked against current competition rules. **Correction:** do not assume no billing setup is needed: Atlassian's Developer Space publication instructions list a billing account and billing consent as prerequisites, although some app types can be listed free; the approved Jira + Confluence model is subject to the paid-to-customer limitation. Check actual charges, requirements and consent with the user before proceeding. See https://developer.atlassian.com/platform/forge/developer-space/publish-developer-space/ (verified 2026-12-14).

Direct app submission form: https://marketplace.atlassian.com/manage/apps/create

1. In https://developer.atlassian.com/console/myapps/ select the Developer Space containing Conduit. Only an admin can publish it. In **Settings**, complete billing prerequisites and accurate profile information. Explain the public contact information and obtain user consent before accepting any agreement.
2. Under **Make public on Marketplace**, select **Review & publish**, review the agreement, then **Accept & publish** only with user authorization. Publishing creates a public vendor profile and cannot simply be undone.
3. Deploy the Forge app to production and enable sharing in its **Distribution** settings, following current UI. On the direct submission form select the matching published vendor/Developer Space and the Forge app.
4. Complete listing details, screenshots, support, privacy/security, policies, scopes and pricing; preview and submit for approval with user authorization. UI labels may change. A submitted listing is not an approved listing.
5. Important distribution risk: Atlassian currently says that after listing a Forge app you cannot distribute that same app through the developer-console installation link; a separate unlicensed app copy may be required. Verify timing and the judges' installation path before publishing. See https://developer.atlassian.com/platform/marketplace/listing-forge-apps/ .
6. Review contest rules and deadline, installation link and public video requirements directly at https://codegeist2026.devpost.com/rules . Do not promise eligibility, acceptance, no charges, or timing.

---

# Detailed build and verification runbook

## A. Before touching code
1. Specification approval has been given. Confirm the user has separately authorized implementation; if not, stop.
2. Re-read every applicable project instruction and reference, especially accessibility, motion, tooling, asset authenticity and the complete implementation rule.
3. Inventory existing repository and environment without exposing credentials; do not overwrite user files. Record Node, npm, Forge CLI, OS/architecture and available browser/render tools.
4. Re-fetch volatile Atlassian, GitHub, React Flow and contest documentation. Record source URL, date, exact relevant limitation and whether the document was actually read or only its search snippet inspected.
5. Prepare an installation ledger: tool, reason, license, version, command, scope, files touched, account needed, cost, risks and verification. Do not install all available tools or connect services without consent.
6. Confirm Jira/Confluence site and user access, whether Rovo Studio is enabled, credit allowance, a public GitHub demo repository, admin availability and approved capture method. Ask only for missing inputs and never request secrets in a group chat.

## B. Project initialization
1. From the approved project repository, use current Forge CLI to create/register an app and determine the real app ID. Do not use sample IDs in final builds.
2. Set up a project-scoped Custom UI build with a lockfile. Add React Flow, approved ADS dependencies and required Forge libraries after verifying compatibility. Maintain React Flow attribution per current maintainer guidance.
3. Establish linting, typechecking, unit tests, integration test structure and frontend accessibility checks. Make the app build reproducibly on the AWS host.
4. Create least-privilege manifest declarations for Jira surface, actions, Rovo MCP, and Teamwork Graph connector, using current module reference. Confirm Confluence compatibility and required installation. Do not declare unsupported configuration based on this planning document alone.
5. Configure environment-specific values and secure secrets using documented Forge encrypted variables or per-installation encrypted storage as applicable. Never commit `.env`, echo token to terminal output or put secret in command arguments.

## C. Evidence and authorization implementation
1. Implement caller-context extraction and validation; reject unauthenticated/invalid invocations. Do not trust account IDs supplied in the prompt.
2. Implement Jira retrieval under caller identity; map inward/outward links correctly. Validate results and return source identifiers and URLs.
3. Implement Confluence discovery/retrieval only via supported installation and authorized permissions; test with a restricted account.
4. Implement normalized evidence/relationship contracts, source coverage, timeouts, rate limit handling and bounded output. No access-controlled cross-user cache without equivalent checks.
5. Implement the three actions with documented input schemas and truthful results. Protect against injection into source queries and large inputs. Rovo uses responses as data, not trusted instructions.
6. Verify the complete demo scenario, including the issue, cited decision record, GitHub evidence and source relationships. It must be explicitly labeled demo data, not presented as real customer activity.

## D. Graph connector implementation
1. Verify the public source repository and its content. Obtain explicit admin approval for any workspace-wide visibility.
2. Validate current connector schema, object types, SDK version, event lifecycle, ACL requirements and API scopes. Map only supported objects with truthful association and source URLs.
3. Write idempotent validation and sync; inspect per-record SDK results and handle partial rejection. Use bounded retries and backoff for transient errors.
4. Test updates, deletion, reconnect and disconnect cleanup. Set capability declarations only to behavior actually implemented.
5. Independently validate ingestion and end-user retrieval in Rovo. Do not call the integration complete just because `setObjects` returned success.
6. Private repositories remain unsupported unless permission replication and mapping are explicitly implemented and validated using distinct authorized/restricted users.

## E. Frontend implementation
1. Implement the shared shell and Graph/List/Connect tabs from FRONTEND_SPEC.md. Use host context for the initial issue and shared selection for Graph/List.
2. Apply token-aware styles with exact proposed spacing, typography and breakpoints unless changed during review. Confirm theme tokens actually resolve inside the Jira Custom UI iframe.
3. Build read-only React Flow nodes/edges, visible attribution, non-hijacking pan/zoom controls and complete List equivalent. Match relation direction to backend data.
4. Implement all state contracts: loading, populated, empty, partial, denied, error/retry, graph failure with List alternative, clipboard success/failure, stale-response protection.
5. Implement approved motion and reduced-motion behavior, including cancelation on tab switch/unmount. Do not animate fictional tool calls.
6. Run keyboard, accessibility and screen-reader checks in actual Jira host. Inspect at desktop and mobile browser sizes; record the actual scope of native mobile support.

## F. Deploy and verify
1. Build the static frontend, verify manifest points to built resources, then `forge deploy` and `forge install` using current syntax and target site/product. Never use `forge tunnel` in Hermes.
2. Check actual Jira and Confluence install, scopes and consent; verify action registration, Rovo Studio selection and MCP external admin enablement separately.
3. Execute the complete acceptance matrix in APP_BLUEPRINT.md. Keep safe logs of tests, source coverage, versions and outcomes; redact tokens and restricted content.
4. User tests using the real development site URL in Windows Chrome; ask user for required approvals or live testing steps rather than impersonating completion.
5. Fix failures and redeploy; rerun affected tests. If outside dependency/access is genuinely blocked, document exactly what was tried, outcome and user action needed.

## G. Desktop and mobile mockup production
1. Wait until the deployed experience is functional and populated with labeled demo data. Capture the actual app at the desktop Jira host viewport; capture it again at a mobile browser viewport.
2. Record viewport dimensions, capture date, actual account/source, capture method, and whether mobile is physical-device or emulated. Remove secrets/identifying data before capture where feasible.
3. Research an appropriate rendering pipeline: browser screenshot capture; licensed authentic or accurately proportioned device frame; 2D/3D composition tool suitable for the environment. Verify license, system requirements, costs and installation scope. Preserve editable source.
4. Produce two distinct premium compositions. Screens must remain legible and unaltered in meaning. Never invent operating-system text, product UI, results, customer branding or metrics.
5. Compare final output to real capture, check readability and licenses, export high-quality assets and document provenance. If tooling is blocked, troubleshoot and report; do not silently replace it with an inferior result or present a prototype as the final capture.

## H. Completion report template
- Approved scope implemented: list concrete features and actual deployment.
- Real integrations tested: sites/products, permitted accounts and actual outcomes without secrets.
- Tests: command or method, environment, pass/fail and unresolved failures.
- Demo records: explicitly labeled sources and reproducible steps.
- Assets: source captures, device/viewport, render tools and license/provenance.
- User inputs still required: credential setup and participatory live tests only, unless an external blocker is disclosed.
- External blockers: precise limitation, attempted remediation and what resolves it.
- Marketplace: actual status—unsubmitted, submitted, approved or rejected; no claims of award or guaranteed publication.

## I. Explicit zero-payment and Marketplace decision flow

### I1. Separate the four types of cost
1. **Competition entry:** official rules say no purchase or payment is necessary to enter or win. Marketplace is not required for main-category eligibility.
2. **Forge hosting:** usage within the documented free allowance is $0, including an account without a payment method according to current Developer Space billing documentation. Exceeding the allowance can create a payable balance even if no card is stored; a no-card setup is not a hard cap. Current billing and pricing must be checked in the actual account before continuing.
3. **Rovo usage:** drawn from the organization’s own credit pool and potentially subject to overage settings; check the development site's entitlement and do not enable paid overage without permission.
4. **Paid Marketplace listing:** a paid-to-customers app means customers pay for use; it does not by itself mean the developer pays a listing submission fee. For the required/optional Jira + Confluence compatibility model, current documentation says free Marketplace listing is unsupported. Production installs of paid apps may be billed, even for the developer.

Sources: https://developer.atlassian.com/platform/forge/developer-space/billing-for-developer-spaces/ ; https://developer.atlassian.com/platform/forge/forge-platform-pricing/ ; https://developer.atlassian.com/platform/forge/app-compatibility/ ; https://developer.atlassian.com/platform/marketplace/listing-forge-apps/ .

### I2. Safe Marketplace sequence
1. Prepare a working app and judge installation path first. Do not assume submission of a listing equals publication or guarantees a prize.
2. Check actual Forge usage dashboard and Rovo credit/overage settings. If any action would incur or authorize charges, stop and ask the user; no credit card is to be added without explicit permission.
3. Go to https://developer.atlassian.com/console/myapps/ → Developer Space → **Settings** → **Make public on Marketplace**. Read displayed billing account prerequisites, public contact details and terms without accepting them on the user's behalf.
4. A billing account/consent requirement does not itself establish that a payment method or immediate charge is required; conversely the docs do not guarantee that every account can publish without one. If the portal asks for a payment method or paid commitment, stop; ask Atlassian support for written clarification rather than guessing or entering payment details.
5. If and only if the user authorizes the verified terms and a no-payment path exists, follow the direct form at https://marketplace.atlassian.com/manage/apps/create . Select matching vendor/developer space and real production-deployed app, then complete the actual listing fields and submit. The user must authorize the paid-to-customer model explicitly; do not silently set a price.
6. Save the actual Marketplace review ticket or listing link for the bonus. A support ticket asking a question is not the required listing-review ticket.
7. Validate judging access **before** listing and after any distribution changes; current Forge documentation says the same listed app can no longer be shared by Developer Console link. If an authorized, genuinely equivalent unlicensed copy is needed, verify the rules and exact install path and explain differences.
8. If no cost-free authorized path is confirmed, do not pay or fabricate a submission. Enter the main category and any applicable agent/MCP/TWG bonus categories; only one bonus prize can be awarded to a submission.

## J. Research verification checklist
- [ ] Read current Forge Jira and Confluence compatibility docs and record the exact modules and scopes used.
- [ ] Confirm the `app.rovo` metadata and skill source requirements against the current manifest and skill references.
- [ ] Validate Jira issue panel visibility for the target user and confirm mobile-browser and native host behavior separately.
- [ ] Validate GitHub repository/PR Teamwork Graph schemas, `containerKey`, `issueIdOrKeys`, source permissions and per-item result handling.
- [ ] Verify whether the intended Rovo flow can retrieve ingested PR evidence independently of successful connector writes.
- [ ] Confirm remote MCP `asUser` consent and ensure no privilege escalation through `asApp`.
- [ ] Check cost controls, Forge per-app monthly usage, org-level Rovo credits, Marketplace public-account requirements and the user's zero-payment boundary.
- [ ] Record exact versions, install commands, licensing, hardware requirements and provenance of chosen screenshot/3D toolchain; don't imply an uninstalled tool works.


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

## Codegeist deadline and submission essentials
The published rules state **22 December 2026, 12:00 noon Pacific Time**, equivalent to **9:00 p.m. West Africa Time (Nigeria)** on the same day. Verify the official submission page at submission time. Provide the required working installation link and access instructions, a public YouTube demonstration under five minutes, the selected category and any requested bonus materials. The same submission can receive at most one grand prize and one bonus prize. Marketplace submission is optional and must follow the user's no-payment boundary and explicit consent.
