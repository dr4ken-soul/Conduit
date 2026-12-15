# Conduit — Frontend Specification

**Approved product decisions:** Read `APPROVED_DECISIONS.md` for the complete Gate 0–8 record; those decisions govern this file. Outstanding details remain explicitly identified there.

**Specification for Conduit. Implementation requires the user’s explicit authorization.** Approved: embedded Forge, Jira + Rovo + MCP, Graph/List/Connect tabs, React Flow (including SVG edges), ADS native, equal desktop/mobile browser priority, plain technical copy, dials 4/6/8. The user has approved the specifications, including their documented design details; live platform-dependent behavior still requires verification. Native Jira mobile support, shared cross-client state, and live connection telemetry are not approved facts.

## Product and evidence
An issue-centric evidence workbench for external agent builders. A selected Jira issue anchors linked work and source evidence. Rovo Studio is the primary conversational demo. The same explicitly supplied issue key should produce consistent underlying evidence across surfaces; automatic live selection sync is not promised. Present supported facts with links and clearly distinguish inference from documented decisions. Missing or inaccessible evidence must never be invented. All links and statuses must reflect real responses.

## Surfaces and hierarchy
Jira Custom UI issue panel (actual host dimensions and availability to be tested); Graph, List, Connect tabs. Rovo Studio and external MCP tools are separate surfaces. No Confluence macro in v1, although Confluence is an evidence source subject to app compatibility, installation and permissions. No separate login or global host navigation; the panel has its own compact content header. Jira owns outer navigation. Issue panel context supplies initial issue key; selected graph node and list details share panel state. Rovo/MCP receive their own explicit issue ID.

## Tokens and exact proposed styling
Tailwind utility notation below is implementation guidance, not evidence Tailwind is installed. Map values to current ADS semantic tokens when supported and fall back to the host's theme-compatible defaults; confirm actual token names at build time. Use system/Atlassian typography, IDs in ui-monospace. Body `text-sm leading-5`, title `text-base font-semibold leading-6`, metadata `text-xs leading-4`, IDs `font-mono text-[13px]`. Base grid 8px. Wrapper `w-full min-w-0 text-sm`; padding `p-3 md:p-4`; gaps `gap-2`, `gap-3`, `gap-4`. Control `min-h-10 px-3 rounded border`; focus `focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2`; use theme focus token. Backgrounds, text and borders must meet WCAG 2.2 AA; use ADS semantic colors, not hard-coded Atlassian brand colors as a substitute for testing. Surface `border rounded bg-[var(--ds-surface)]`, subdued region `bg-[var(--ds-surface-sunken)]`, foreground `text-[var(--ds-text)]`, border `border-[color:var(--ds-border)]`; validate token names, Tailwind compatibility and theme application inside iframe. Do not assume 3px is an ADS default. No decorative shadows; dialogs use accessible platform-aligned shadow.

## Layout and responsive behavior
Header: supplied symbol only + current key/title; truncate title visually with full accessible text. Tabs use `flex border-b overflow-x-auto`, selected item has visible text plus underline, not color alone. Desktop at container width >= 768px: Graph tab `grid grid-cols-[minmax(0,1fr)_minmax(240px,320px)] gap-4`, graph viewport min-height 360px and evidence rail on right; List uses same split with selectable list and details. Connect uses one column, max width 720px. Under 768px: single column; graph min-height 280px with its toolbar; evidence immediately below; List shows selectable rows and details beneath or a clear back-enabled detail view; tabs stay usable without clipped focus. Use container width rather than assuming browser width where feasible. At 320px and 200% zoom, controls remain accessible, no page-level horizontal overflow caused by app. Touch targets >= 44 CSS px where practical. Test 320, 375, 768, 1024 and host panel actual width; verify 400% reflow where applicable.

## Interactions and state
Tabs follow ARIA tablist/tab/tabpanel pattern, roving focus, arrow/Home/End keys and selected-state announcement. Preserve issue selection on tab switch. Graph: React Flow read-only nodes and edges; no adding/deleting connections; pointer pan and explicit zoom controls; touch pan with controls for zoom, without trapping outer page scrolling; pinch is conditional on actual device testing; wheel must not hijack page scroll (zoom via controls or modifier); fit-view/reset controls. Node selection updates evidence rail; keyboard access to graph where supported and List provides equivalent complete relationship/evidence information. No hover-only content. List rows contain type, label, relationship and accessible source links; keyboard selectable. Connect provides copy endpoint, feedback and numbered admin/OAuth instructions; never assert connected/disconnected unless verifiable. Tool-call log and live Rovo/MCP synchronization: unresolved, do not fabricate. Permission-denied versus no evidence must be distinguished without revealing restricted content. Retry retains current selection. Clipboard failure provides selectable URL.

## Copy — proposed
Header: supplied symbol only / `Lineage for {issueKey}`. Loading `Loading lineage.` Empty `No accessible linked work was found.` Error `Conduit could not load lineage. Try again.` Button `Retry`. Copy `Copy MCP URL`; success `MCP URL copied.` Failure `Copy failed. Select the URL to copy it.` Evidence gaps `No documented decision rationale was found in the accessible sources.` Connect `Enable Conduit tools in Atlassian Administration, then connect your client.` Explain that site admin and OAuth are required for external MCP. Avoid claiming action completion if unverified.

## Motion and layering
Approved motion direction, exact values proposed: tab opacity 0→1 and translateY 4→0 over 200ms ease-out; graph selection emphasis 320ms ease-in-out; initial header/graph/rail 200ms with 120ms stagger once per panel session; real status row 560ms ease-out only if actual event observable. Interruptible, current-state retargeted, no input blocking; no infinite pulse. `prefers-reduced-motion: reduce`: immediate changes and no stagger. Stop nonessential work offscreen/unmounted. Layering scoped to iframe: canvas 0, controls/rail 10, tabs 20, dialog 50; focus trap and Escape only for genuine dialogs, restore focus on close.

## Assets
The user supplied `assets/conduit-logo.png` in `https://github.com/dr4ken-soul/Conduit`. It includes a symbol and wordmark; extract only the existing symbol for symbol-only placements. No separate favicon was found. Verify any applicable license/usage requirements. Standard appropriately licensed Atlassian icons only; retain React Flow attribution unless policy otherwise resolved. No stock or decorative imagery. Desktop and phone presentation mockups must contain live captures of the deployed app, not prototype screens; no invented OS chrome. Tool/asset licensing, exact device frame and capture workflow verified before use. Real captures with viewport emulation must be labeled accurately: emulation is not a native device test.

## Accessibility and acceptance
Semantic landmarks, named controls, keyboard-operable tabs, graph and complete list, announced loading/error/success, focus retained or restored, 4.5:1 body text / 3:1 relevant UI contrast, reduced motion; no color-only state. Check with keyboard, screen reader, zoom, touch and automated scanner. Verify issue context, same key in graph/list, citations open correct permitted source, different-user permission isolation, real loading/empty/error/retry, admin setup, clipboard fallback, desktop/mobile responsive behavior and screenshots. Real data only in UI except explicitly labeled demo scenario. The logo file is supplied; applicable asset rights and platform limits must be verified, not hidden as completed work.

---

# Detailed implementation addendum

The sections below expand the compact overview. Requirements marked **approved** originate in gates. Values marked **proposed** are documented implementation choices accepted in the user’s specification approval, not claims about Atlassian defaults. If a requirement depends on a host capability, it remains **verification required** until tested. No implementation authorization is implied.

## A. Identity, context, and experience principles

### A1. Product identity fingerprint — approved
- Product name: Conduit; user-provided logo is `assets/conduit-logo.png` in the project repository.
- Product category: issue-centered lineage and provenance workbench embedded in Jira, with Rovo and MCP interfaces.
- Primary audience: builders of external agents and people evaluating whether agents can obtain reliable work context.
- Primary task: select or identify work, connect/invoke an agent tool, and ask a work-context question.
- Successful outcome: an answer supported by accessible Jira/Confluence/source citations, with clearly identified unknowns and no permission leakage.
- Visual identity: assay-style workbench; evidence is the content; no marketing hero or generic feature-card gallery.
- Approved dials: design variance 4, motion intensity 6, visual density 8.
- Approved composition: Graph | List | Connect tabs; graph leads; provenance accompanies the selected node; plain technical language.
- Approved presentation assets: real deployed app captured separately at desktop and mobile viewport sizes; use authentic captures, not fabricated mockups or fictional operating-system chrome.

### A2. Design principles
1. **Evidence before decoration.** Prefer relationship types, source names, timestamps and links over ornament.
2. **Same evidence, different presentations.** Graph and List present the same permitted relationships and selection, not independently invented samples.
3. **Honest boundaries.** A setup instruction is not proof of connection; an ingested object is not proof that a Rovo query can retrieve it.
4. **Native host, distinct product.** Use theme-aware Atlassian semantics; Conduit's hierarchy comes from evidence presentation rather than a conflicting brand palette.
5. **Equal mobile browser care.** Adapt graph navigation and evidence details for touch; do not merely shrink the desktop panel.
6. **Permission is part of UX.** Do not expose source names, counts or snippets when the user cannot access them.

## B. Information architecture and navigation contracts

### B1. Surface inventory
| Surface | Host | Purpose | State owner | Access notes |
|---|---|---|---|---|
| Jira issue panel | Jira issue view | Explore evidence graph/list and setup | Panel instance | Host controls placement; issue-panel availability and issue edit permission apply. |
| Graph tab | Jira panel | Inspect selected issue's relationships | Panel state | Initial issue key comes from trusted host context, revalidated on backend. |
| List tab | Jira panel | Equivalent evidence in readable linear form | Panel state | Same permitted dataset and selection as Graph. |
| Connect tab | Jira panel | Explain Rovo/MCP usage and copy server URL | Panel state | Setup instructions are not proof of external session status. |
| Rovo Studio | Atlassian Rovo | Ask questions using exposed actions | Rovo conversation | User chooses/mentions issue key; runtime entitlement to verify. |
| External MCP client | Third-party app | Invoke the three exposed tools | Client + Atlassian OAuth | Admin enablement, client compatibility, OAuth and access required. |

### B2. Selection model
- `hostIssueKey`: issue on which the panel is opened, read from validated Jira context. This is the root for initial query.
- `selectedEvidenceId`: item selected inside the root's evidence dataset; defaults to root when loaded.
- `activeTab`: `graph`, `list`, or `connect`; default `graph` on first open.
- Selecting another node changes `selectedEvidenceId`, not the host issue. The action to open a different issue is an explicit host navigation via a source link.
- Switching tabs retains `selectedEvidenceId` while its current dataset remains valid. If a refreshed dataset no longer includes it, select root and announce `Selection is no longer available. Showing the current issue.`
- Switching host issues triggers an independent load. Discard stale responses from the previous issue using a request-generation token; do not show previous-issue content under the new heading.
- External Rovo and MCP requests use their own explicit issue identifier; do not represent them as synchronized to the current panel.

## C. Screen specification: shared panel shell

### C1. Structure
```text
┌───────────────────────────────────────────────────────┐
│ [symbol]                        Issue ABC-123          │
│ [Graph]  [List]  [Connect]                            │
│ ──────────────────────────────────────────────────── │
│ Current tab panel                                     │
└───────────────────────────────────────────────────────┘
```
This is a layout schematic, not a genuine capture or logo proposal. The actual host controls outer chrome.

### C2. Element-level recipe — proposed
| Element | Utilities / rules | Behavior |
|---|---|---|
| Shell | `w-full min-w-0 p-3 md:p-4 text-sm` | Do not set full-screen height; panel grows within host. |
| Header | `flex min-w-0 items-start justify-between gap-3 pb-3` | User-supplied symbol on left; issue context on right when space allows. No wordmark. |
| Brand symbol | `h-6 w-6 object-contain` | Supplied symbol only; no adjacent product name or wordmark. Accessible name `Conduit` where the symbol conveys identity. |
| Issue label | `font-mono text-[13px] leading-5` | Text-selectable; accessible label includes issue title. |
| Tabs | `flex gap-1 overflow-x-auto border-b` | Use buttons, not links pretending to navigate routes. |
| Tab | `min-h-11 px-3 text-sm font-medium` | Selected uses 2px bottom indicator plus `aria-selected`. |
| Content | `min-w-0 pt-4` | Maintain clear separation between tabs and current content. |

Use stable IDs linking each tab to its panel. Only the active panel participates in normal keyboard focus. If arrow keys change focus but not selection, provide Enter/Space to activate; alternatively use automatic activation only if latency is negligible. Pick one consistent pattern during implementation and test it.

### C3. Shared error and status treatment
- Place status directly before the affected panel region. Use a visible textual heading and semantic live region; avoid toast-only failure.
- Suggested border treatment: `border rounded p-3`, semantic warning/error text and icon where permitted by ADS.
- Error action `Retry` is `min-h-11 px-3` and remains visible after keyboard focus.
- Do not log a full server response containing issue contents or credentials to the browser console.

## D. Screen specification: Graph tab

### D1. Content hierarchy
1. Root issue label, node count only when the count is derived from permitted returned nodes.
2. Graph viewport and controls.
3. Selected evidence rail with source and relationship context.
4. If dataset is truncated or incomplete, a visible notice describing the known limitation without revealing inaccessible objects.

### D2. Desktop layout — proposed
`grid grid-cols-[minmax(0,1fr)_minmax(240px,320px)] gap-4`. The graph panel has `min-h-[360px] relative overflow-hidden rounded border`; evidence panel has `min-w-0 rounded border p-3`. At 768px container width the right rail may use 240px; below that threshold stack. Do not let long issue keys or URLs force grid overflow. If the host provides a narrower frame, use the mobile arrangement regardless of overall browser width.

### D3. Graph node
- Approved library: React Flow, including its SVG-rendered edges; library attribution remains visible per maintainer guidance.
- Node is a custom React component with `min-w-[144px] max-w-[220px] rounded border px-3 py-2`; root and selected states must differ through border/outline and an explicit accessible state.
- Top line is source/type, then issue key or source ID, then a maximum two-line title. Long text remains available to assistive technology and in the selected detail.
- Node content is real normalized evidence; no generated logo, avatar, confidence percentage, or fabricated count.
- Edges are labeled with normalized relation direction where legible; full relation text appears in List and evidence detail. Different relation categories may use line pattern and text, never color alone.
- Nodes are selectable but not draggable/editable unless a future gate approves editing. Pan the viewport, not the underlying issue relationship data.

### D4. Graph controls and gesture ownership
- Controls: zoom in, zoom out, fit all, reset; each button has an accessible label and `min-h-11 min-w-11` target.
- Pointer drag on the viewport pans; click selects a node; controls do not propagate drag.
- Mouse wheel must not capture normal page scroll. Require an explicit modifier or focused zoom control for wheel zoom; test actual React Flow behavior in host iframe.
- On touch, use explicit zoom controls and support graph panning without preventing users from scrolling past the graph; provide a non-gesture List alternative. Do not claim pinch support until device testing.
- When graph cannot render, expose an inline error and a button `Open list`; do not silently pretend the graph loaded.

### D5. Evidence rail
- Section title `Evidence`.
- Selected item title and source type.
- Key/identifier displayed in monospace and available for copy if useful.
- Relationship to root: actual returned type and direction.
- Source author/owner and date only when present and permitted; show `Not provided` rather than inventing a value.
- `Open source` link points to the canonical verified source; indicate external navigation with accessible text if relevant.
- If selected evidence supports a decision, display source excerpt and a citation. If not, do not present the item as rationale.
- Rail must not reveal a hidden item’s existence or denied contents.

## E. Screen specification: List tab

### E1. Equivalence contract
Each permitted graph node and relationship must be discoverable in the linear representation, including edge direction, type and source link. A visually hidden edge label alone is insufficient if the full relationship is not discoverable. The list remains usable when graph rendering fails but backend data is available.

### E2. Content and behavior
- Search field label `Filter visible evidence`; filters only currently loaded permitted evidence and does not imply server-wide search.
- Rows `flex min-h-11 items-start gap-3 border-b py-3`; show source/type, title, ID, and relation to root.
- Selecting a row updates shared `selectedEvidenceId`; detail shows the same fields as the Graph evidence rail.
- On desktop show list and detail side-by-side. On mobile place details below the list or use an explicitly back-enabled detail view; preserve selection and scroll when returning.
- Empty filter state `No visible evidence matches this filter.` offers `Clear filter` and does not overwrite the base dataset.
- A screen reader must identify row selection; no selectable `div` without appropriate semantics and keyboard behavior.

## F. Screen specification: Connect tab

### F1. Content order
1. `Connect Conduit tools`.
2. One-sentence explanation distinguishing Rovo Studio tools from external MCP client setup.
3. Numbered steps: install app on appropriate site, enable external tool exposure in Atlassian Administration when required, add endpoint in a compatible client, complete Atlassian OAuth and select the installed site.
4. Selectable actual endpoint `https://mcp.atlassian.com/forge/{appId}`; insert real deployed app ID from trusted configuration, not a placeholder in a running production UI.
5. `Copy MCP URL` button and inline result.
6. Three tools, with short input and evidence descriptions; no fabricated invocation counts or observed call status.

### F2. Interaction cases
| Event | UI response |
|---|---|
| App ID unavailable | Disable copy; show `MCP URL is not available yet.` and an actionable setup explanation. |
| Copy succeeds | Announce `MCP URL copied.` for a limited time; do not move focus. |
| Copy fails or clipboard unavailable | Show selectable URL plus `Copy failed. Select the URL to copy it.` |
| Admin link unavailable | Show textual path; do not create a guessed deep link or claim an admin action succeeded. |
| User opens external source | Use safe link behavior; browser/host decides navigation. |
| External authorization denied | Tool/client reports denial; panel must not invent a disconnected status. |

## G. Interaction and visual state matrix
| State | Entry | Required visual output | Focus/announcement | Exit |
|---|---|---|---|---|
| Initial | Host issue context arrives | Header, tabs and labeled loading state | Polite `Loading lineage.` | Response, failure or issue change. |
| Loaded | Permitted data returned | Graph or List, selection and evidence | Preserve focus; announce concise count only if useful and permitted. | Selection, refresh, issue change. |
| Empty | Valid issue, no linked permitted evidence | Root context + `No accessible linked work was found.` | Polite announcement. | Retry or issue change. |
| Partial | Some sources unavailable or dataset capped | Available data + precise, non-sensitive limitation. | Announce limitation. | Retry or later refresh. |
| Permission denied | API explicitly refuses access | `You do not have access to this source.` only if safe to identify it. | Focus stays near affected region. | User changes access/account. |
| Error | Network/host/backend failure | Inline explanation and `Retry`. | Polite/error announcement. | Retry or navigation. |
| Graph-only failure | Data exists, renderer fails | Graph error + `Open list`. | Button receives focus only on user action. | Switch tab/retry renderer. |
| Filtering no results | Local filter matches nothing | `No visible evidence matches this filter.` | Polite announcement. | Clear or edit filter. |

## H. Motion contract
| Element | Start → end | Duration/easing | Interruption | Reduced motion |
|---|---|---|---|---|
| Tab content | opacity 0→1; Y 4px→0 | 200ms ease-out | New selection cancels previous transition. | Immediate. |
| Node selection | highlight from current→selected | 320ms ease-in-out | Retarget from visible current state. | Immediate. |
| Initial content | header, then graph, then rail | 200ms each, 120ms stagger | Stop if unmounted or tab changed. | All visible immediately. |
| Real status event | status enters | 560ms ease-out | No animation if event cannot be observed. | Immediate. |

Do not animate layout in a way that obstructs controls or disorients users. Avoid endlessly pulsing nodes. Preserve a static visible focus indicator throughout transitions.

## I. Responsive and accessibility acceptance
- Test desktop panels at real Jira host widths and browser widths; test mobile browser at 320px and 375px, landscape and portrait where supported.
- Compare Graph and List information on both sizes; verify mobile touch interactions and navigation back to outer Jira scrolling.
- Verify keyboard tab order: header if interactive → tabs → active panel controls → sources. No invisible/occluded controls in the tab order.
- Use actual ADS tokens only after testing host theming inside Custom UI iframe. Validate contrast in supported light/dark themes rather than relying on arbitrary sample colors.
- Test focus on node select, tab change, retry and modal close. Native host accessibility APIs and screen readers must be assessed in the actual iframe.
- 200% text zoom, reflow, reduced motion, pointer cancellation, labels and error announcements are required. Where 44px targets cannot fit, document the exception and use WCAG 2.2 AA's applicable 24px target-size requirements and spacing exceptions.

## J. Asset production and genuine capture brief
- Source: user-supplied `assets/conduit-logo.png` in the project repository; capture: deployed app only. Do not use fictional screenshots.
- Desktop capture: authenticated real app, representative issue and evidence, readable graph plus provenance. Crop should show Conduit in its real host, with unnecessary personal data redacted at source where possible.
- Mobile capture: actual deployed app in mobile browser viewport, usable tabs and selected evidence. Emulation must be labeled as emulation in handoff; a real phone/browser validation, if obtained, is recorded separately.
- Final design: restrained neutral environment, realistic screen proportions, readable capture, no invented OS interface, no unlicensed frame or brand. Use suitable professional tooling selected after research; don't claim Blender is required without technical reason.
- File inventory for implementation: editable project file, final desktop render, final mobile render, source screenshot provenance record, license record and capture date. Exact file names are proposed implementation details.
- If capture requires user sign-in or real-device access, ask the user securely; do not construct a fake stand-in and call it final.

## K. Completeness and remaining verification
- Product, audience, surface, navigation, copy, states, responsiveness, gestures, motion, accessibility and assets: specified above; exact styling is documented; any later change affecting approved design must be discussed.
- API behavior, installation, legal access and demo account capabilities: see blueprint; require live verification.
- No separate favicon was found, but it is not required for Jira; derive a symbol-only app icon. Toolchain versions, native Jira mobile support, EAP eligibility and live MCP telemetry require verification.
- No claim that this document has been independently audited, implemented or passed tests.

## L. Concrete visual and interaction acceptance scenarios

### L1. Proposed deterministic dimensions
- Graph toolbar: `absolute left-3 top-3 z-10 flex flex-col gap-1` on wide panels; compact horizontal placement is acceptable on narrow panels if it does not cover selected nodes. Each button `h-11 w-11` with a visible label for assistive technology.
- Evidence rail section heading `text-sm font-semibold leading-5`; fields `grid gap-1`; row spacing `mt-3`; long URL and identifier text `break-words`. Links require `underline underline-offset-2` so they are recognizable without color.
- Node selected outline `outline outline-2 outline-offset-2` using the resolved theme focus/selection color; hover is optional enhancement and never the only state.
- Graph canvas background uses the ADS surface token with a subtle divider, not an image or decorative animation. Position controls so React Flow attribution remains unobscured and keyboard reachable as applicable.
- Panel tab loading placeholder uses restrained surface blocks only as supplements to actual `Loading lineage.` text. Loading must not simulate evidence or source names.
- Mobile at container width < 768px: `grid-cols-1`, graph before evidence, gap 12–16px, toolbar buttons at least 44px. Any viewport-specific utility implementation must be based on container dimensions rather than assuming the iframe matches the outer viewport.
- Proposed maximum evidence excerpt: 280 visible characters with a semantic `Show more` control if the source returned additional authorized content. This is a UI presentation limit, not a promise of a specific backend response size.
- At 320px, verify the graph toolbar, selected node outline and link controls fit without forcing horizontal page scrolling. Where the host iframe itself imposes limits, document the actual host behavior and test workaround.

### L2. Scenario: documented decision
1. User opens issue panel; root issue key and title appear after authorized load.
2. User selects a decision-document node using mouse, touch or keyboard-compatible List.
3. Evidence rail shows source name, actual title and URL, and a clearly labeled excerpt from the authorized source.
4. `Open source` opens the real source location; same selected item is highlighted when the user switches to List.
5. User separately asks Rovo about the same explicit issue key; the agent's cited answer is checked against the source, but the panel does not pretend to control that conversation.

### L3. Scenario: missing or restricted evidence
- If a search returns no documented rationale, show the missing-evidence statement. It is not an application failure and must not prompt a fabricated answer.
- If Confluence is unconnected, show an actionable connection explanation only if product connection state can be determined safely.
- If an individual document is restricted, do not display its name, count, URL, existence or content from an elevated source. Keep the response safe for a restricted caller.
- If only some authorized sources fail, preserve allowed results and show a partial-coverage notice with a manual retry.

### L4. Scenario: MCP onboarding
- Connect tab shows the actual deployed server URL, not `<appId>` in the live UI. Documentation may use placeholders when clearly marked.
- Copy result is announced without stealing focus. If clipboard is blocked, URL remains selectable.
- Admin steps explain that external exposure is disabled by default, must be enabled per site, and that OAuth consent is completed in the client.
- The panel does not display `Connected`, `Disconnected`, user names, call histories or counts unless backed by an explicitly verified product API and permission model.

### L5. Scenario: mobile browser capture
- Open the actual deployed issue panel at a mobile viewport; verify Graph, List and Connect can be used and that source details remain readable.
- Capture the real browser view without invented system text. The final mockup may frame or crop the capture but must not change what the app actually displays.
- Record viewport, method and whether a physical phone was used. Testing on a responsive emulator is not evidence that native Jira mobile exposes the panel.
- A premium render requires a provenance record for the device frame/model and professional tool used; instructions for installing/rendering are recorded by the build agent after selecting a supported tool.

### L6. Visual quality review
At desktop and mobile browser sizes evaluate information hierarchy, line length, fit, legibility, contrast, host theme, tab states, empty/error states, graph density and evidence rail. Verify every displayed title, status, icon, link and count corresponds to actual data. Review screenshots at 100% and with magnification. No final screenshot or mockup is considered complete until the captured app and source citations have been checked.


## M. Logo, favicon and contrast — user direction

**Brand treatment:** use the user's supplied black symbol alone. No visible wordmark, text or project name as part of the logo or favicon, including the panel's branded header. The product name may still appear where functionally required in ordinary instructions, accessible names, Forge module titles or Atlassian-controlled chrome; those are not a wordmark. Do not generate, guess, trace or substitute the symbol. The supplied file is `assets/conduit-logo.png` in the project repository; it includes a wordmark, so isolate the symbol for symbol-only placements.

**Master asset:** preserve a transparent-background source so it can be used flexibly. Keep its aspect ratio and safe padding; do not recolor or modify the symbol unless the user authorizes a new variant. The supplied source was inspected; verify any crop and small-size legibility.

**Light surface:** render the black symbol directly on the existing light ADS surface when its actual edges meet at least 3:1 non-text contrast against adjacent colors. No unnecessary colored badge or forced background.

**Dark or visually busy surface:** put the unchanged black symbol on a solid white or suitably light neutral tile, using `bg-white p-1 rounded` as the proposed starting treatment. The tile must have enough padding to protect the symbol and a subtle contrasting outline if needed to distinguish the tile from its surroundings. Do not rely on a CSS filter to invert the user's brand. Verify actual theme colors and apparent icon edges.

**Favicon:** for any Conduit-controlled document where a favicon is technically available, create it from the supplied symbol only, with no letters. Because browser tab backgrounds vary and may be dark, use an opaque white, square-or-rounded-square backing with safe padding as part of the favicon asset. Test legibility at 16×16, 32×32 and 48×48 CSS/device sizes, plus high-density variants. Use actual derived ICO/PNG formats as supported by the final host; never fabricate the mark or claim a derived icon exists before it has actually been created. A white background is not a second symbol or wordmark.

**Host boundary:** Conduit is a Forge Custom UI embedded in Jira, not a standalone website. The Jira browser tab belongs to the outer Jira page: the embedded Conduit issue panel will not replace its favicon. The `jira:issuePanel` module requires a title that Jira displays above the panel and in its menu; it cannot be made symbol-only by omitting this required field. Forge `view.changeWindowTitle` supports other specified Jira page modules, not `jira:issuePanel`. This conclusion follows platform and browser documentation; a live Conduit deployment has not yet been tested. The Forge app icon, where supported, should use the user's symbol-only asset and meet host requirements.

**Accessibility and acceptance:** set meaningful alternative text such as `Conduit` on a standalone identity image; use empty alt if genuinely decorative and its accessible name is already supplied elsewhere. Do not make the symbol appear clickable unless it has an actual action and accessible label. Verify symbol visibility in light/dark themes, at narrow widths, and favicon legibility against real browser tabs. If the supplied symbol is too detailed at 16px, ask the user for an authorized small-size variant; do not invent one.


### Verified Forge icon configuration
The `jira:issuePanel` module supports a bundled icon reference in the documented form `icon: resource:<resource-key>;<relative-path>`. Extract the existing symbol from `assets/conduit-logo.png` without altering the mark, add the symbol-only result to a declared Forge resource and set the module icon to that real file, using the current documented syntax. The icon is the Jira issue-panel action button, not the browser-tab favicon. Forge additionally requires `title`; use the project name as the required host-generated module title, not as an extra wordmark inside the app. Sources: https://developer.atlassian.com/platform/forge/extend-ui-with-custom-options/ ; https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-issue-panel/ ; https://developer.atlassian.com/platform/forge/apis-reference/ui-api-bridge/view/ . No live deployment has been tested.


## Supplied logo — exact location and handling
- Repository: `https://github.com/dr4ken-soul/Conduit` (branch `main`).
- Directory: `https://github.com/dr4ken-soul/Conduit/tree/main/assets`.
- Existing logo file: `assets/conduit-logo.png`; direct file: `https://github.com/dr4ken-soul/Conduit/blob/main/assets/conduit-logo.png`; raw image: `https://raw.githubusercontent.com/dr4ken-soul/Conduit/main/assets/conduit-logo.png`. Use the repository copy during implementation; do not invent a new identity.
- Inspection: transparent PNG, 2172 × 724 pixels; it contains the black symbol on the left and a Conduit wordmark on the right. Because the user requested symbol-only branding, extract/crop the existing symbol without changing its shape or including any of the wordmark. Retain the original file unmodified; verify the crop visually and preserve transparent padding.
- The checked `assets` directory contained only `.img` and `conduit-logo.png`; **no separate favicon file was visible**. Do not claim a separate file was found. If the user supplies a favicon later, use its actual path; otherwise derive a symbol-only icon from the provided logo for supported application-icon or independent-page uses, preserving the mark.
- Forge Jira issue-panel icon: bundle the symbol-only asset as a Forge resource and refer to it using documented `icon: resource:<resource-key>;<relative-path>`. This changes the issue-panel app icon, not Jira's outer browser-tab favicon. Test real Jira light/dark surfaces and use a suitable light backing where needed.
- The user intends to add these handoff files to this repository. Do not change remote content or build application code until the user separately authorizes implementation and grants any required access.
