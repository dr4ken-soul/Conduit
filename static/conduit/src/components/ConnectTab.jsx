import { useEffect, useRef, useState } from 'react';

const TOOLS = [
  {
    name: 'search-work-context',
    summary: 'Search Jira issues and Confluence documents by text, optionally anchored to one issue.',
    inputs: 'query (required), issueKey (optional), limit (optional)',
  },
  {
    name: 'get-issue-lineage',
    summary: 'Return the linked-work graph for one Jira issue with direction preserved.',
    inputs: 'issueKey (required)',
  },
  {
    name: 'get-decision-history',
    summary: 'Return documented decision rationale for one issue, with citations or an explicit evidence gap.',
    inputs: 'issueKey (required), queryTerms (optional)',
  },
];

export default function ConnectTab({ mcpInfo }) {
  const [copyState, setCopyState] = useState('idle'); // idle | copied | failed
  const inputRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const mcpUrl = mcpInfo?.mcpUrl ?? null;
  const status = mcpInfo?.status ?? 'loading';

  async function handleCopy() {
    if (!mcpUrl) return;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(mcpUrl);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok && inputRef.current) {
      try {
        inputRef.current.focus();
        inputRef.current.select();
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
    }
    setCopyState(ok ? 'copied' : 'failed');
    if (timerRef.current) clearTimeout(timerRef.current);
    if (ok) {
      timerRef.current = setTimeout(() => setCopyState('idle'), 3000);
    }
  }

  return (
    <div className="conduit-panel-body">
      <h2>Connect Conduit tools</h2>
      <p>
        The same three read-only Conduit tools work inside Jira with Rovo and in external AI
        clients over MCP. Either way, results use your own Atlassian permissions, and external
        clients sign in through Atlassian OAuth 2.1 consent.
      </p>

      <ol className="conduit-steps">
        <li>
          A site admin enables external tools once, in Atlassian Administration: Apps → Sites →
          this site → Connected apps → Conduit → enable the tools to expose.
        </li>
        <li>Open your external MCP client&apos;s MCP server settings.</li>
        <li>Add a remote (streamable HTTP) MCP server.</li>
        <li>Paste the Conduit endpoint URL below.</li>
        <li>Sign in with your Atlassian account and approve the requested access when prompted.</li>
        <li>Ask the client about a Jira issue, for example: “What does PROJ-123 depend on?”</li>
      </ol>

      <label className="conduit-field-label" htmlFor="conduit-mcp-url">
        Conduit MCP endpoint
      </label>
      {status === 'loading' ? (
        <p role="status">Checking endpoint…</p>
      ) : mcpUrl ? (
        <>
          <div className="conduit-endpoint">
            <input
              id="conduit-mcp-url"
              ref={inputRef}
              className="conduit-text-input conduit-endpoint-input"
              type="text"
              readOnly
              value={mcpUrl}
              onFocus={(e) => e.target.select()}
            />
            <button type="button" className="conduit-button conduit-button-primary" onClick={handleCopy}>
              Copy MCP URL
            </button>
          </div>
          <p className="conduit-copy-status" role="status">
            {copyState === 'copied'
              ? 'MCP URL copied.'
              : copyState === 'failed'
                ? 'Copy failed. Select the URL to copy it manually.'
                : ''}
          </p>
        </>
      ) : (
        <>
          <div className="conduit-endpoint">
            <input
              id="conduit-mcp-url"
              className="conduit-text-input conduit-endpoint-input"
              type="text"
              readOnly
              disabled
              placeholder="MCP URL is not available yet."
              aria-label="Conduit MCP endpoint URL is not available yet"
            />
            <button type="button" className="conduit-button" disabled>
              Copy MCP URL
            </button>
          </div>
          <p className="conduit-copy-status" role="status">
            {status === 'error'
              ? 'Could not check the endpoint. Reload the panel to try again.'
              : 'MCP URL is not available yet. Finish registering and deploying the app, then reload this panel.'}
          </p>
        </>
      )}

      <h3 style={{ fontSize: 16, margin: '4px 0 8px' }}>Tools exposed by this endpoint</h3>
      <ul className="conduit-tools">
        {TOOLS.map((tool) => (
          <li key={tool.name}>
            <span className="conduit-tools-name">{tool.name}</span>
            <div>{tool.summary}</div>
            <div style={{ color: 'var(--conduit-text-subtle)' }}>Inputs: {tool.inputs}</div>
          </li>
        ))}
      </ul>
      <p style={{ marginTop: 12 }}>
        Tools are read-only. They return only evidence your Atlassian account can access.
      </p>
    </div>
  );
}
