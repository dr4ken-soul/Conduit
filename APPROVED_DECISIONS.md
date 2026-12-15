# Conduit — Approved decisions and outstanding items

**Research update:** Read `RESEARCH_AND_CONSTRAINTS.md` for the no-payment boundary, multi-product listing limitation, one-bonus-prize rule, real repository and Rovo skill recommendation. It supersedes earlier conflicting assumptions.

This file records the user's decisions from Gates 0–8. These are not replaced by the later specification review. Read alongside FRONTEND_SPEC.md, APP_BLUEPRINT.md, CLAUDE.md, BUILD_GUIDE.md and HERMES_AWS_FORGE_SETUP.md. Where a later decision changed an earlier proposal, the later decision below governs. Do not treat proposed implementation specifics as user-approved facts.

## Gate 0 — Identity and design dials: approved
- Name: **Conduit**, replacing the proposed GraphBridge.
- Identity: an assay-style, evidence-centered workbench, not a marketing hero or generic AI wrapper. A lineage graph leads; provenance and operational setup support the task.
- Dials: DESIGN_VARIANCE **4**, MOTION_INTENSITY **6**, VISUAL_DENSITY **8**.
- Hermes/AWS instructions live in a separate `HERMES_AWS_FORGE_SETUP.md`, referenced by core handoffs. Marketplace guidance belongs in `BUILD_GUIDE.md`.
- Branding: the user supplied `assets/conduit-logo.png` in their GitHub repository. It contains the black symbol and wordmark; use only the symbol per the user’s instruction. Do not invent or substitute it.

## Gate 1 — Product, audience, task and success: approved
- Audience: external agent builders seeking trustworthy Atlassian work context.
- Main task: use Conduit tools through an agent and ask a work-context question; MCP remains a supported external integration.
- Main conversational demonstration: **Rovo Studio**. External MCP remains an independently demonstrated supported path, subject to actual client access and admin/OAuth setup.
- Success: correct answer grounded in accessible evidence, with real Jira/Confluence or other verified source citations.
- **No Groq runtime requirement and no need to add Groq for coding**; Hermes already has coding models. Do not use `@forge/llm`.
- Correction: Rovo access and credits on the actual site must be verified; free or unlimited use is not guaranteed.

## Gate 2 — Platform, surfaces and devices: approved
- Platform: Forge embedded web app inside Atlassian Cloud.
- V1 surfaces: Jira issue panel, Rovo, MCP. A Confluence macro/page surface is deferred; Confluence remains an evidence source as approved in Gate 8.
- Desktop and mobile browser experiences have **equal priority**, not mobile as an afterthought.
- Native Jira mobile-app support is a platform verification question, not something already proven. User chose mobile browser plus investigation of native support.

## Gate 3 — Information architecture and copy: approved
- Panel tabs: **Graph | List | Connect**.
- Three tools: `searchWorkContext`, `getIssueLineage`, `getDecisionHistory`.
- Voice: plain, technical and citation-focused.
- One selected evidence item should drive Graph and List detail locally. Later Gate 8 decision replaces the earlier unverified proposal of automatic cross-client synchronization: Rovo and external MCP use an explicitly supplied issue ID.

## Gate 4 — Interaction and UX: approved
- Graph: pan/zoom and a fully useful List alternative.
- Connect: copy MCP URL plus admin setup guidance. Actual external connection status is not shown unless a reliable source can be verified.
- Errors: inline explanation and Retry; preserve input/selection when practical.
- Accessibility: keyboard and touch access, no essential hover-only or gesture-only behavior; reduced motion respected.

## Gate 5 — Composition and signature: approved
- Tabbed evidence workbench; graph is the visual lead.
- Signature: live, source-backed lineage graph and provenance, with a consistent explicit issue ID across surfaces—not a claim of unverified automatic live synchronization.
- The Graph tab leads while List and Connect remain first-class usable tabs; no left-copy/right-art marketing hero or fake UI.

## Gate 6 — Visual system and motion: approved
- Atlassian Design System native direction, semantic theme-aware tokens and system typography.
- Motion direction approved: tab and selection transitions, staged initial entrance and real-event status motion; respect reduced-motion preferences. Exact implementation values are in FRONTEND_SPEC.md.
- React Flow is approved. The user explicitly accepted its SVG-based connecting edges after clarification; a complete List alternative remains required.

## Gate 7 — Assets and mockups: approved; logo supplied
- No decorative imagery; real data is the focus.
- User supplied `assets/conduit-logo.png`; it contains the symbol and wordmark, so extract only the existing symbol for symbol-only placements. Separate favicon file was not found in the repository directory listing.
- Two premium presentation mockups: desktop and mobile, **both must use actual live captures of the deployed app**. Do not deliver a prototype screen as the final mockup.
- Capture method must be disclosed. Browser emulation is not a physical device test or proof of native Jira app support.
- Research and install appropriate professional tools and licensed frames where justified; do not quietly downgrade. Troubleshoot and disclose real blockers; do not retry endlessly or falsely claim completion.

## Gate 8 — Technical direction: approved
- Sources: Jira **and Confluence**, with real product compatibility, access and permissions verified.
- Data: permitted real data plus clearly labeled complete demo data.
- Evidence: thoroughly search authorized sources, cite the available facts, label interpretation and report genuinely absent evidence; never invent a decision rationale.
- Teamwork Graph: implement a genuine integration, verify ingestion and retrieval separately. Direct Graph API access is conditional on EAP and applicable restrictions.
- External connector source: **GitHub**. User delegated the scope choice for winning potential; public demo repository first, with private repository support only after verified permission mapping and authorization.
- Cross-surface consistency: user delegated the choice; the approved choice is an explicitly supplied issue ID, without a claim of unverified automatic live synchronization.
- Deployment: Hermes on AWS, Forge deploy/install, no Forge tunnel; user tests in Windows Chrome.

## Standing implementation and safety requirements
- The user has explicitly approved the specifications. Do not write application code until they separately authorize implementation.
- COMPLETE IMPLEMENTATION means all agreed features, integration, configuration and deployment end-to-end, all feasible tests run and issues fixed. Only secrets/credentials requiring the user and final user-participation testing may remain; external permission/dependency blockers must be reported, not hidden.
- Atlassian API token is a password: never send it to this assistant or the Psycho HQ group. User-directed private Hermes chat is the only chat option authorized so far, with safer direct secret entry preferred.
- Free entry and Marketplace bonus requirements must be verified at submission. Developer Space publication may require billing setup/consent; get user approval before accepting terms or making paid commitments.

## Still outstanding
1. Confirm any third-party licensing or usage rights if applicable; the user has provided `assets/conduit-logo.png` for this project.
2. Chosen public demo repository and actual access/authorization.
3. Real site Rovo entitlements, credits, Jira/Confluence installation, and individual permissions.
4. Current Teamwork Graph source-object mapping, retrieval support, EAP eligibility and any blockers.
5. Native Jira mobile behavior and actual device/emulator capture method.
6. Selected professional capture/render toolchain, its install commands, provenance, hardware support and licenses, after research.
7. **Specifications approved by the user.** Separate explicit authorization to implement/build is still required.

## Subsequent user clarifications
- The user cannot pay a listing fee or for a paid service to submit; never incur charges or accept billing consent without explicit authorization. Research a no-cost path; Marketplace bonus is optional if unavailable.
- The user supplied the project repository: https://github.com/dr4ken-soul/Conduit . The logo is present at `assets/conduit-logo.png`; no separate favicon file was visible when checked.
- The user delegated the Rovo skill recommendation: use a genuine Rovo agent and reusable skill together with the three actions, subject to platform compatibility and testing; see `RESEARCH_AND_CONSTRAINTS.md`.
- Correction from official contest rules: at most **one grand prize and one bonus prize** per submission; never promise multiple bonus payouts.

## Verified billing distinction (not a new user approval)
Atlassian's current Developer Space documentation says usage within the free threshold is $0 and can continue without a payment method. This is distinct from a paid-to-customer Marketplace listing. A bill can still accrue if Forge exceeds its allowance; absence of a card is not a spending cap. The user has not authorized charges, adding a payment method, accepting billing consent or submitting a paid listing. Marketplace account-specific submission requirements remain to be confirmed without taking those actions.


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

## Specification approval
The user explicitly stated: “i approve the .md files”. This approves the specifications and the documented design decisions. It does **not** by itself authorize implementation. Ask for or receive a separate explicit instruction to build before writing application code. The user intends to add these files to their GitHub repository.
