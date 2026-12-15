import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Handle,
  Position,
  MarkerType,
  useReactFlow,
} from '@xyflow/react';
import { kindLabel } from '../lib.js';

const NODE_TYPES = { conduitNode: ConduitNode };

function ConduitNode({ data, selected }) {
  const { item, isRoot, onKeySelect } = data;
  const label = `${kindLabel(item)} ${item.sourceId}${item.title ? `: ${item.title}` : ''}`;
  return (
    <div
      className={[
        'conduit-node',
        isRoot ? 'conduit-node-is-root' : '',
        selected ? 'conduit-node-is-selected' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      role="button"
      tabIndex={0}
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onKeySelect?.(item.id);
        }
      }}
    >
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <div className="conduit-node-source">{kindLabel(item)}</div>
      <div className="conduit-node-id">{item.sourceId}</div>
      {item.title ? <div className="conduit-node-title">{item.title}</div> : null}
      {isRoot ? <div className="conduit-node-root-tag">Root issue</div> : null}
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </div>
  );
}

function layoutPositions(items, relationships, rootId) {
  const columns = new Map();
  const addTo = (col, item) => {
    if (!columns.has(col)) columns.set(col, []);
    columns.get(col).push(item);
  };
  for (const item of items) {
    if (item.id === rootId) continue;
    const incoming = relationships.some((r) => r.fromId === item.id && r.toId === rootId);
    const outgoing = relationships.some((r) => r.fromId === rootId && r.toId === item.id);
    if (incoming) addTo(-1, item);
    else if (outgoing) addTo(1, item);
    else addTo(2, item);
  }
  const positions = new Map();
  // Non-negative coordinates only: column -1 (incoming) starts at x=0 so
  // fit-view framing can never clip the leftmost column.
  positions.set(rootId, { x: 330, y: 0 });
  for (const [col, colItems] of columns) {
    const sorted = [...colItems].sort((a, b) => String(a.sourceId).localeCompare(String(b.sourceId)));
    sorted.forEach((item, i) => {
      positions.set(item.id, {
        x: (col + 1) * 330,
        y: i * 150 - ((sorted.length - 1) * 150) / 2,
      });
    });
  }
  return positions;
}

function ControlIcon({ path }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path d={path} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GraphControls({ rootId, onResetSelection, onFit }) {
  const rf = useReactFlow();
  const fit = () => onFit?.();
  return (
    <div className="conduit-graph-controls" aria-label="Graph controls">
      <button type="button" className="conduit-graph-control" aria-label="Zoom in" onClick={() => rf.zoomIn()}>
        <ControlIcon path="M12 5v14M5 12h14" />
      </button>
      <button type="button" className="conduit-graph-control" aria-label="Zoom out" onClick={() => rf.zoomOut()}>
        <ControlIcon path="M5 12h14" />
      </button>
      <button type="button" className="conduit-graph-control" aria-label="Fit graph to view" onClick={fit}>
        <ControlIcon path="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
      </button>
      <button
        type="button"
        className="conduit-graph-control"
        aria-label="Reset view and select root issue"
        onClick={() => {
          fit();
          if (rootId) onResetSelection?.(rootId);
        }}
      >
        <ControlIcon path="M12 12h.01M12 3v3M12 18v3M3 12h3M18 12h3" />
      </button>
    </div>
  );
}

function GraphCanvas({ result, selectedId, onSelect }) {
  const rf = useReactFlow();
  const rootId = result.root?.id ?? null;
  const wrapRef = useRef(null);

  // Deterministic framing from the known layout bounds (fitView's
  // padding semantics left the edge columns flush/clipped).
  const frameGraph = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap || wrap.clientWidth === 0 || wrap.clientHeight === 0) return;
    const positions = layoutPositions(result.items, result.relationships, rootId);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of positions.values()) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x + 230);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y + 150);
    }
    if (!Number.isFinite(minX)) return;
    const bw = maxX - minX;
    const bh = maxY - minY;
    const scale = Math.min((wrap.clientWidth * 0.92) / bw, (wrap.clientHeight * 0.88) / bh, 1);
    const tx = (wrap.clientWidth - bw * scale) / 2 - minX * scale;
    const ty = (wrap.clientHeight - bh * scale) / 2 - minY * scale;
    rf.setViewport({ x: tx, y: ty, zoom: Math.max(scale, 0.1) }, { duration: 0 });
  }, [result, rootId, rf]);

  const { nodes, edges } = useMemo(() => {
    const positions = layoutPositions(result.items, result.relationships, rootId);
    const nodes = result.items.map((item) => ({
      id: item.id,
      type: 'conduitNode',
      position: positions.get(item.id) ?? { x: 0, y: 0 },
      draggable: false,
      connectable: false,
      data: {
        item,
        isRoot: item.id === rootId,
        onKeySelect: onSelect,
      },
    }));
    const edges = result.relationships.map((rel) => {
      const labelText = rel.relationLabel ?? rel.relationType ?? 'related';
      return {
        id: rel.id,
        source: rel.fromId,
        target: rel.toId,
        label: labelText.length > 20 ? `${labelText.slice(0, 20)}…` : labelText,
        labelShowBg: true,
        labelBgPadding: [4, 2],
        labelStyle: { fontSize: 11, fill: 'var(--conduit-text-subtle, #44546f)' },
        labelBgStyle: { fill: 'var(--conduit-surface, #fff)', fillOpacity: 0.85 },
        style: { strokeWidth: 1.5 },
        markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12 },
      };
    });
    return { nodes, edges };
  }, [result, rootId, onSelect]);

  useEffect(() => {
    // Node dimensions are measured asynchronously; retry framing at a
    // few points so the first fit cannot clip unmeasured columns.
    // (No key guard: StrictMode remounts would strand the first timers.)
    const timers = [50, 200, 500].map((ms) => setTimeout(frameGraph, ms));
    return () => timers.forEach(clearTimeout);
  }, [result, frameGraph]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || typeof ResizeObserver === 'undefined') return undefined;
    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frameGraph);
    });
    ro.observe(wrap);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [frameGraph]);

  return (
    <div className="conduit-graph-wrap" ref={wrapRef}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        onNodeClick={(_, node) => onSelect(node.id)}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        zoomOnScroll={false}
        zoomOnPinch
        panOnDrag
        panOnScroll={false}
        zoomOnDoubleClick={false}
        minZoom={0.1}
        maxZoom={1.5}
        proOptions={{ hideAttribution: false }}
        aria-label="Issue lineage graph"
      />
      <GraphControls rootId={rootId} onResetSelection={onSelect} onFit={frameGraph} />
    </div>
  );
}

export default function GraphTab(props) {
  return (
    <ReactFlowProvider>
      <GraphCanvas {...props} />
    </ReactFlowProvider>
  );
}
