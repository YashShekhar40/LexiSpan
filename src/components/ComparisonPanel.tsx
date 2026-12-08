"use client";

import type { AnalysisResult } from "@/lib/types";

interface ComparisonPanelProps {
  analysis: AnalysisResult | null;
}

const ALGORITHMS = [
  {
    name: "Lex-DFS",
    complexity: "O(n + m)",
    role: "Perfect elimination ordering",
    key: "lexDfs",
  },
  {
    name: "MIS (Greedy)",
    complexity: "O(n log n)",
    role: "Maximum independent set α(G)",
    key: "mis",
  },
  {
    name: "MVC",
    complexity: "O(n log n)",
    role: "Minimum vertex cover β(G) = |V| − α(G)",
    key: "mvc",
  },
  {
    name: "Max Clique",
    complexity: "O(n log n)",
    role: "ω(G) via sweep-line depth",
    key: "clique",
  },
  {
    name: "Coloring",
    complexity: "O(n log n)",
    role: "χ(G) = ω(G) via PEO greedy",
    key: "color",
  },
] as const;

export function ComparisonPanel({ analysis }: ComparisonPanelProps) {
  if (!analysis) {
    return (
      <section className="panel">
        <header className="panel-header">
          <h2>Algorithm Comparison</h2>
          <p>Complexities and interval-graph identities</p>
        </header>
        <div className="empty-state">Awaiting analysis</div>
      </section>
    );
  }

  const { graph, mis, mvc, maxClique, coloring } = analysis;
  const n = graph.vertices.size;
  const m = graph.edges.length;

  const values: Record<string, string> = {
    lexDfs: `${analysis.lexDfs.ordering.length} ordered`,
    mis: `${mis.size} / ${n}`,
    mvc: `${mvc.size} / ${n}`,
    clique: String(maxClique.size),
    color: String(coloring.chromaticNumber),
  };

  const identities = [
    `α(G) + β(G) = |V|  →  ${mis.size} + ${mvc.size} = ${n}`,
    `χ(G) = ω(G)  →  ${coloring.chromaticNumber} = ${maxClique.size}`,
    `Density: 2|E| / (|V|(|V|−1)) = ${n > 1 ? ((2 * m) / (n * (n - 1))).toFixed(3) : "0"}`,
  ];

  return (
    <section className="panel flex flex-col gap-3">
      <header className="panel-header">
        <h2>Algorithm Comparison</h2>
        <p>All solvers exploit interval structure — not general-graph NP-hard.</p>
      </header>

      <div className="comparison-table-wrap">
        <table className="comparison-table">
          <thead>
            <tr>
              <th>Algorithm</th>
              <th>Complexity</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {ALGORITHMS.map((a) => (
              <tr key={a.key}>
                <td>
                  <strong>{a.name}</strong>
                  <span className="block text-xs text-[var(--muted)]">
                    {a.role}
                  </span>
                </td>
                <td className="mono">{a.complexity}</td>
                <td className="mono font-medium">{values[a.key]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="identity-list">
        {identities.map((id) => (
          <li key={id} className="mono text-sm">
            {id}
          </li>
        ))}
      </ul>
    </section>
  );
}
