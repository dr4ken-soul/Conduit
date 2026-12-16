import { useCallback, useEffect, useRef, useState } from 'react';
import GraphTab from './components/GraphTab.jsx';
import ListTab from './components/ListTab.jsx';
import ConnectTab from './components/ConnectTab.jsx';
import EvidenceRail from './components/EvidenceRail.jsx';
import { PREVIEW_FIXTURE, coverageNoticeParts, isPreviewMode } from './lib.js';

const TABS = [
  { id: 'graph', label: 'Graph' },
  { id: 'list', label: 'List' },
  { id: 'connect', label: 'Connect' },
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// @forge/bridge is loaded lazily: it only works inside a Forge iframe,
// and importing it in a plain browser (local dev) must not take down
// the whole panel module graph.
let bridgePromise = null;
function loadBridge() {
  if (!bridgePromise) {
    bridgePromise = import('@forge/bridge').then((mod) => {
      // @forge/bridge v7 exposes getContext under `view.getContext()`;
      // there is no top-level getContext export. Normalize every known
      // shape so callers always get callable methods.
      const candidates = [mod, mod?.default, mod?.default?.default].filter(Boolean);
      const bridge = candidates.find((c) => typeof c?.invoke === 'function');
      if (!bridge) throw new Error('bridge-unavailable');
      const getContext =
        typeof bridge.getContext === 'function'
          ? bridge.getContext
          : typeof bridge.view?.getContext === 'function'
            ? () => bridge.view.getContext()
            : null;
      if (!getContext) throw new Error('bridge-context-unavailable');
      return { invoke: bridge.invoke.bind(bridge), getContext, events: bridge.events, view: bridge.view };
    });
  }
  return bridgePromise;
}

function issueFromContext(ctx) {
  const issue = ctx?.extension?.issue ?? ctx?.issue ?? {};
  const key =
    (typeof issue.key === 'string' && issue.key) ||
    (typeof ctx?.extension?.issueKey === 'string' && ctx.extension.issueKey) ||
    (typeof ctx?.issueKey === 'string' && ctx.issueKey) ||
    null;
  return {
    key: key || null,
    title: typeof issue.title === 'string' ? issue.title : typeof issue.summary === 'string' ? issue.summary : null,
  };
}

export default function App() {
  const preview = isPreviewMode();
  const [tab, setTab] = useState('graph');
  const [status, setStatus] = useState('loading');
  const [debugError, setDebugError] = useState(null); // loading | ready | permission | error
  const [refreshing, setRefreshing] = useState(false);
  const [result, setResult] = useState(null);
  const [issueInfo, setIssueInfo] = useState({ key: null, title: null });
  const [selectedId, setSelectedId] = useState(null);
  const [mcpInfo, setMcpInfo] = useState({ status: 'loading', mcpUrl: null });

  const generationRef = useRef(0);
  const resultRef = useRef(null);
  const tabRefs = useRef({});

  const load = useCallback(async () => {
    const gen = generationRef.current + 1;
    generationRef.current = gen;
    if (resultRef.current) {
      setRefreshing(true);
    } else {
      setStatus('loading');
    }
    try {
      let data;
      let info;
      if (preview) {
        await sleep(350);
        data = PREVIEW_FIXTURE;
        info = { key: 'DEMO-101', title: 'Preview root issue' };
      } else {
        const bridge = await loadBridge();
        const ctx = await bridge.getContext();
        info = issueFromContext(ctx);
        if (!info.key) throw new Error('issue-key-unavailable');
        data = await bridge.invoke('getIssueLineage');
      }
      if (gen !== generationRef.current) return; // stale load discarded
      if (data?.permissionLimited) {
        resultRef.current = null;
        setResult(null);
        setIssueInfo(info);
        setStatus('permission');
        return;
      }
      if (!data || data.error) throw new Error('load-failed');
      resultRef.current = data;
      setResult(data);
      setIssueInfo(info);
      setStatus('ready');
      setSelectedId((current) => {
        if (current && data.items.some((i) => i.id === current)) return current;
        return data.root?.id ?? data.items[0]?.id ?? null;
      });
    } catch (err) {
      if (gen !== generationRef.current) return;
      // TEMP diagnostic: surfacing the raw error so we can see the exact failure on-site
      const detail = {
        message: err?.message ?? String(err),
        name: err?.name ?? null,
        stack: typeof err?.stack === 'string' ? err.stack.slice(0, 600) : null,
      };
      setDebugError(JSON.stringify(detail, null, 2));
      console.error('conduit load failure', err);
      setStatus('error');
    } finally {
      if (gen === generationRef.current) setRefreshing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (preview) {
      setMcpInfo({ status: 'unavailable', mcpUrl: null });
      return;
    }
    let cancelled = false;
    loadBridge()
      .then((bridge) => bridge.invoke('getMcpInfo'))
      .then((info) => {
        if (cancelled) return;
        setMcpInfo({
          status: info?.mcpUrl ? 'ready' : 'unavailable',
          mcpUrl: info?.mcpUrl ?? null,
        });
      })
      .catch(() => {
        if (!cancelled) setMcpInfo({ status: 'error', mcpUrl: null });
      });
    return () => {
      cancelled = true;
    };
  }, [preview]);

  useEffect(() => {
    if (preview) return undefined;
    let subscription = null;
    let cancelled = false;
    try {
      loadBridge()
        .then((bridge) => bridge.events.on('JIRA_ISSUE_CHANGED', () => load()))
        .then((sub) => {
          if (cancelled) {
            sub?.unsubscribe?.();
          } else {
            subscription = sub;
          }
        })
        .catch(() => {});
    } catch {
      // Issue-change events are a refresh enhancement only.
    }
    return () => {
      cancelled = true;
      try {
        subscription?.unsubscribe?.();
      } catch {
        /* noop */
      }
    };
  }, [load, preview]);

  const activateTab = useCallback((id, focus = false) => {
    setTab(id);
    if (focus) {
      // Focus after render commit.
      setTimeout(() => tabRefs.current[id]?.focus(), 0);
    }
  }, []);

  function handleTabListKeyDown(e) {
    const ids = TABS.map((t) => t.id);
    const current = ids.indexOf(tab);
    let next = null;
    if (e.key === 'ArrowRight') next = ids[(current + 1) % ids.length];
    else if (e.key === 'ArrowLeft') next = ids[(current - 1 + ids.length) % ids.length];
    else if (e.key === 'Home') next = ids[0];
    else if (e.key === 'End') next = ids[ids.length - 1];
    if (next) {
      e.preventDefault();
      activateTab(next, true);
    }
  }

  const selectedItem =
    result?.items?.find((i) => i.id === selectedId) ?? result?.root ?? result?.items?.[0] ?? null;
  const notices = result ? coverageNoticeParts(result.coverage) : [];
  const hasGraph = Boolean(result && result.relationships.length > 0 && result.items.length > 1);
  const issueAriaLabel = issueInfo.key
    ? `Current issue ${issueInfo.key}${issueInfo.title ? `: ${issueInfo.title}` : ''}`
    : 'Current issue';

  return (
    <div className="conduit-shell">
      <header className="conduit-header">
        <div className="conduit-brand">
          <img
            className="conduit-brand-symbol"
            src="icons/conduit-symbol-tile.png"
            alt=""
            aria-hidden="true"
          />
          <span className="conduit-brand-name">Conduit</span>
        </div>
        {issueInfo.key ? (
          <span className="conduit-issue-label" aria-label={issueAriaLabel}>
            {issueInfo.key}
          </span>
        ) : null}
      </header>

      {preview ? (
        <div className="conduit-preview-banner">
          Preview fixture — not live data. This banner only appears in local development.
        </div>
      ) : null}

      <div
        className="conduit-tabs"
        role="tablist"
        aria-label="Conduit views"
        onKeyDown={handleTabListKeyDown}
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el;
            }}
            type="button"
            role="tab"
            id={`conduit-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`conduit-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            className="conduit-tab"
            onClick={() => activateTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {status === 'loading' ? (
        <div className="conduit-state" role="status">
          <span className="conduit-spinner" aria-hidden="true" />
          <span>Loading lineage.</span>
        </div>
      ) : null}

      {status === 'permission' ? (
        <div className="conduit-state">
          <span className="conduit-state-title">You do not have access to this source.</span>
          <span>Ask the issue owner for access, then reload the panel.</span>
          <button type="button" className="conduit-button" onClick={load}>
            Retry
          </button>
        </div>
      ) : null}

      {status === 'error' ? (
        <div className="conduit-state">
          <span className="conduit-state-title">Conduit could not load lineage. Try again.</span>
          {debugError ? (
            <pre className="conduit-debug" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 11, maxWidth: 560, textAlign: 'left' }}>{debugError}</pre>
          ) : null}
          <button type="button" className="conduit-button" onClick={load}>
            Retry
          </button>
        </div>
      ) : null}

      {status === 'ready' && result ? (
        <>
          {refreshing ? (
            <p className="conduit-list-count" role="status" style={{ padding: '8px 16px 0', margin: 0 }}>
              Loading lineage.
            </p>
          ) : null}
          {notices.length > 0 ? (
            <div className="conduit-notice" role="status">
              Some sources need attention: {notices.join(' ')}
            </div>
          ) : null}

          {tab === 'graph' ? (
            <div
              role="tabpanel"
              id="conduit-panel-graph"
              aria-labelledby="conduit-tab-graph"
              className="conduit-tab-panel"
            >
              <div className="conduit-main">
                {hasGraph ? (
                  <GraphTab result={result} selectedId={selectedId} onSelect={setSelectedId} />
                ) : (
                  <div className="conduit-graph-empty">No accessible linked work was found.</div>
                )}
                <EvidenceRail
                  key={selectedItem?.id ?? 'none'}
                  item={selectedItem}
                  root={result.root}
                  relationships={result.relationships}
                />
              </div>
            </div>
          ) : null}

          {tab === 'list' ? (
            <div
              role="tabpanel"
              id="conduit-panel-list"
              aria-labelledby="conduit-tab-list"
              className="conduit-tab-panel"
            >
              <ListTab items={result.items} selectedId={selectedId} onSelect={setSelectedId} />
              <EvidenceRail
                key={selectedItem?.id ?? 'none'}
                item={selectedItem}
                root={result.root}
                relationships={result.relationships}
              />
            </div>
          ) : null}

          {tab === 'connect' ? (
            <div
              role="tabpanel"
              id="conduit-panel-connect"
              aria-labelledby="conduit-tab-connect"
              className="conduit-tab-panel"
            >
              <ConnectTab mcpInfo={mcpInfo} />
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
