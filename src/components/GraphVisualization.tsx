"use client";

import { useMemo } from "react";
import type { AnalysisResult, LexDfsStep } from "@/lib/types";
import { VERTEX_PALETTE } from "@/lib/types";

interface GraphVisualizationProps {
  analysis: AnalysisResult | null;
  step: LexDfsStep | null;
  highlightVertexIds: Set<string>;
  highlightMode: "none" | "mis" | "mvc" | "clique" | "color";
}

export function GraphVisualization({
  analysis,
  step,
  highlightVertexIds,
  highlightMode,
}: GraphVisualizationProps) {
  const layout = useMemo(() => {
    if (!analysis) return null;
    const ids = Array.from(analysis.graph.vertices.keys());
    const n = ids.length;
    const cx = 220;
    const cy = 200;
    const r = Math.min(142, 42 + n * 7);
    const nodeRadius = Math.max(10, Math.min(18, Math.round(270 / Math.max(n, 1))));
    const positions = new Map<string, { x: number; y: number }>();
    ids.forEach((id, i) => {
      const angle = (2 * Math.PI * i) / Math.max(n, 1) - Math.PI / 2;
      positions.set(id, {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      });
    });
    return { positions, cx, cy, nodeRadius };
  }, [analysis]);

  if (!analysis || !layout) {
    return (
      <section className="panel">
        <header className="panel-header">
          <h2>Interval Graph</h2>
          <p>Add intervals to construct the overlap graph.</p>
        </header>
        <div className="empty-state">No vertices yet</div>
      </section>
    );
  }

  const { graph, coloring } = analysis;
  const visited = new Set(step?.visited ?? []);
  const stackSet = new Set(step?.stack ?? []);
  const current = step?.vertexId;

  return (
    <section className="panel overflow-hidden">
      <header className="panel-header">
        <h2>Interval Graph</h2>
        <p>
          {graph.vertices.size} vertices · {graph.edges.length} edges · Lex-DFS
          focus updates live
        </p>
      </header>
      <svg
        viewBox="0 0 440 400"
        className="graph-svg"
        role="img"
        aria-label="Interval graph visualization"
      >
        <defs>
          <radialGradient id="nodeGlow" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.35)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
        </defs>

        {graph.edges.map((e) => {
          const a = layout.positions.get(e.source)!;
          const b = layout.positions.get(e.target)!;
          const bothVisited = visited.has(e.source) && visited.has(e.target);
          return (
            <line
              key={e.id}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={bothVisited ? "var(--accent)" : "rgba(15,40,35,0.2)"}
              strokeWidth={bothVisited ? 2.2 : 1.4}
            />
          );
        })}

        {Array.from(graph.vertices.values()).map((v) => {
          const p = layout.positions.get(v.id)!;
          const colorIdx = coloring.coloring[v.id] ?? 0;
          const fill =
            highlightMode === "color"
              ? VERTEX_PALETTE[colorIdx % VERTEX_PALETTE.length]
              : highlightVertexIds.size === 0 || highlightVertexIds.has(v.id)
                ? VERTEX_PALETTE[colorIdx % VERTEX_PALETTE.length]
                : "#94a3a0";

          const isCurrent = current === v.id;
          const onStack = stackSet.has(v.id);
          const dim =
            highlightVertexIds.size > 0 && !highlightVertexIds.has(v.id);

          const activeOrdering = step ? step.ordering : analysis.lexDfs.ordering;
          const orderPos = activeOrdering.indexOf(v.id);
          const iv = graph.intervals.find((item) => item.id === v.intervalId);
          const lexLab = step?.labels[v.id];
          const nr = layout.nodeRadius;

          return (
            <g key={v.id} opacity={dim ? 0.28 : 1}>
              <title>
                {iv ? `${v.label}: [${iv.start}, ${iv.end}]` : v.label}
                {lexLab && lexLab.length ? ` · label [${lexLab.join(", ")}]` : ""}
              </title>
              {(isCurrent || onStack) && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isCurrent ? nr + 8 : nr + 4}
                  fill="none"
                  stroke={isCurrent ? "var(--warn)" : "var(--accent)"}
                  strokeWidth={2}
                  strokeDasharray={onStack && !isCurrent ? "3 3" : undefined}
                />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={nr}
                fill={fill}
                stroke="var(--ink)"
                strokeWidth={1.5}
              />
              <circle cx={p.x} cy={p.y} r={nr} fill="url(#nodeGlow)" />
              <text
                x={p.x}
                y={p.y + 1}
                textAnchor="middle"
                dominantBaseline="middle"
                className="node-label"
                style={{ fontSize: nr < 14 ? "10px" : undefined }}
              >
                {v.label}
              </text>
              {orderPos >= 0 && (
                <text
                  x={p.x}
                  y={p.y + nr + 14}
                  textAnchor="middle"
                  className="order-badge"
                >
                  #{orderPos + 1}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </section>
  );
}
