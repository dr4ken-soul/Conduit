import { useMemo, useState } from 'react';
import { kindLabel, formatDate } from '../lib.js';

export default function ListTab({ items, selectedId, onSelect }) {
  const [filter, setFilter] = useState('');

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [item.title, item.sourceId, item.excerpt, item.sourceType, item.evidenceKind]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [filter, items]);

  return (
    <div>
      <div className="conduit-list-filter">
        <label className="conduit-field-label" htmlFor="conduit-list-filter-input">
          Filter visible evidence
        </label>
        <input
          id="conduit-list-filter-input"
          className="conduit-text-input"
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-describedby="conduit-list-count"
        />
        <p className="conduit-list-count" id="conduit-list-count" role="status">
          {filtered.length} of {items.length} items shown
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="conduit-state" style={{ paddingTop: 8 }}>
          <p>No visible evidence matches this filter.</p>
          <button type="button" className="conduit-button" onClick={() => setFilter('')}>
            Clear filter
          </button>
        </div>
      ) : (
        <ul className="conduit-list">
          {filtered.map((item) => {
            const updated = formatDate(item.updatedAt);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className="conduit-list-row"
                  aria-current={item.id === selectedId ? 'true' : undefined}
                  onClick={() => onSelect(item.id)}
                >
                  <span className="conduit-list-row-title">{item.title ?? item.sourceId}</span>{' '}
                  <span className="conduit-mono">({item.sourceId})</span>
                  <span className="conduit-list-row-meta" style={{ display: 'block' }}>
                    {kindLabel(item)}
                    {updated ? ` · Updated ${updated}` : ''}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {filter && filtered.length > 0 ? (
        <div style={{ padding: '0 16px 16px' }}>
          <button type="button" className="conduit-button" onClick={() => setFilter('')}>
            Clear filter
          </button>
        </div>
      ) : null}
    </div>
  );
}
