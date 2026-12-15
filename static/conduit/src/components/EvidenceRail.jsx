import { useEffect, useState } from 'react';
import { kindLabel, formatDate, relationshipToRoot } from '../lib.js';

const EXCERPT_VISIBLE = 280;

export default function EvidenceRail({ item, root, relationships }) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setExpanded(false);
  }, [item?.id]);

  if (!item) {
    return (
      <aside className="conduit-rail" aria-label="Evidence details">
        <p>No evidence selected.</p>
      </aside>
    );
  }

  const excerpt = typeof item.excerpt === 'string' && item.excerpt ? item.excerpt : null;
  const visibleExcerpt =
    excerpt && !expanded && excerpt.length > EXCERPT_VISIBLE
      ? excerpt.slice(0, EXCERPT_VISIBLE)
      : excerpt;
  const updated = formatDate(item.updatedAt);

  return (
    <aside className="conduit-rail" aria-label="Evidence details">
      <div className="conduit-rail-kind">{kindLabel(item)}</div>
      <h3>{item.title ?? item.sourceId}</h3>
      {excerpt ? (
        <>
          <p className="conduit-excerpt">{visibleExcerpt}</p>
          {excerpt.length > EXCERPT_VISIBLE ? (
            <p>
              <button
                type="button"
                className="conduit-button"
                aria-expanded={expanded}
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? 'Show less' : 'Show more'}
              </button>
            </p>
          ) : null}
        </>
      ) : null}
      <dl className="conduit-rail-meta">
        <dt>Source ID</dt>
        <dd className="conduit-mono">{item.sourceId}</dd>
        <dt>Relationship</dt>
        <dd>{relationshipToRoot(item, root, relationships)}</dd>
        <dt>Owner</dt>
        <dd>{item.owner ?? 'Not provided'}</dd>
        <dt>Updated</dt>
        <dd>{updated ?? 'Not provided'}</dd>
      </dl>
      {item.url ? (
        <p>
          <a className="conduit-link" href={item.url} target="_blank" rel="noreferrer noopener">
            Open source<span className="conduit-sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      ) : (
        <p>Link unavailable</p>
      )}
    </aside>
  );
}
