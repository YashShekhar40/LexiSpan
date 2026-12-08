"use client";

import type { AnalysisResult } from "@/lib/types";
import { VERTEX_PALETTE } from "@/lib/types";

export type HighlightMode = "none" | "mis" | "mvc" | "clique" | "color";

interface MetricsPanelProps {
  analysis: AnalysisResult | null;
  highlightMode: HighlightMode;
  onHighlightModeChange: (mode: HighlightMode) => void;
}

export function MetricsPanel({
  analysis,
  highlightMode,
  onHighlightModeChange,
}: MetricsPanelProps) {
  if (!analysis) {
    return (
      <section className="panel">
        <header className="panel-header">
          <h2>Metrics</h2>
          <p>MIS · MVC · Max Clique · χ(G)</p>
        </header>
        <div className="empty-state">Awaiting intervals</div>
      </section>
    );
  }

  const { graph, mis, mvc, maxClique, coloring, lexDfs } = analysis;
  const labels = (ids: string[]) =>
    ids.map((id) => graph.vertices.get(id)?.label ?? id).join(", ");

  const cards: {
    mode: HighlightMode;
    title: string;
    value: string | number;
    detail: string;
    formula: string;
  }[] = [
    {
      mode: "mis",
      title: "Maximum Independent Set",
      value: mis.size,
      detail: labels(mis.vertexIds) || "∅",
      formula: "Earliest-finish greedy · O(n log n)",
    },
    {
      mode: "mvc",
      title: "Minimum Vertex Cover",
      value: mvc.size,
      detail: labels(mvc.vertexIds) || "∅",
      formula: "|V| − |MIS| on interval graphs",
    },
    {
      mode: "clique",
      title: "Maximum Clique",
      value: maxClique.size,
      detail: `ω = ${maxClique.size} at x=${maxClique.peakAt} · {${labels(maxClique.vertexIds)}}`,
      formula: "Sweep-line depth · O(n log n)",
    },
    {
      mode: "color",
      title: "Chromatic Number",
      value: coloring.chromaticNumber,
      detail: `χ(G) = ω(G) · ${coloring.chromaticNumber} colors`,
      formula: "PEO / left-endpoint greedy coloring",
    },
  ];

  return (
    <section className="panel flex flex-col gap-4">
      <header className="panel-header">
        <h2>Metrics</h2>
        <p>
          |V|={graph.vertices.size} · |E|={graph.edges.length} · Lex-DFS order:{" "}
          <span className="mono">
            {lexDfs.ordering.map((id) => graph.vertices.get(id)?.label).join("→")}
          </span>
        </p>
      </header>

      <div className="metrics-grid">
        {cards.map((c) => (
          <button
            key={c.mode}
            type="button"
            className={`metric-card ${highlightMode === c.mode ? "active" : ""}`}
            onClick={() =>
              onHighlightModeChange(highlightMode === c.mode ? "none" : c.mode)
            }
          >
            <span className="metric-title">{c.title}</span>
            <span className="metric-value">{c.value}</span>
            <span className="metric-detail mono">{c.detail}</span>
            <span className="metric-formula">{c.formula}</span>
          </button>
        ))}
      </div>

      {highlightMode === "color" && (
        <div className="color-legend">
          {coloring.colorClasses.map((cls, i) => (
            <div key={i} className="color-legend-item">
              <span
                className="swatch"
                style={{
                  background: VERTEX_PALETTE[i % VERTEX_PALETTE.length],
                }}
              />
              <span className="mono text-sm">
                c{i}: {cls.map((id) => graph.vertices.get(id)?.label).join(", ")}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
