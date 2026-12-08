import type { AnalysisResult, Interval } from "./types";

/** JSON-safe snapshot of analysis for export / API responses. */
export interface AnalysisSnapshot {
  exportedAt: string;
  intervals: Interval[];
  vertexCount: number;
  edgeCount: number;
  lexDfsOrdering: string[];
  perfectEliminationOrdering: string[];
  mis: { size: number; labels: string[] };
  mvc: { size: number; labels: string[] };
  maxClique: { size: number; peakAt: number; labels: string[] };
  coloring: { chromaticNumber: number; classes: string[][] };
}

export function toAnalysisSnapshot(
  analysis: AnalysisResult,
): AnalysisSnapshot {
  const labelOf = (vid: string) =>
    analysis.graph.vertices.get(vid)?.label ?? vid;

  return {
    exportedAt: new Date().toISOString(),
    intervals: analysis.graph.intervals,
    vertexCount: analysis.graph.vertices.size,
    edgeCount: analysis.graph.edges.length,
    lexDfsOrdering: analysis.lexDfs.ordering.map(labelOf),
    perfectEliminationOrdering: [...analysis.lexDfs.ordering]
      .reverse()
      .map(labelOf),
    mis: {
      size: analysis.mis.size,
      labels: analysis.mis.vertexIds.map(labelOf),
    },
    mvc: {
      size: analysis.mvc.size,
      labels: analysis.mvc.vertexIds.map(labelOf),
    },
    maxClique: {
      size: analysis.maxClique.size,
      peakAt: analysis.maxClique.peakAt,
      labels: analysis.maxClique.vertexIds.map(labelOf),
    },
    coloring: {
      chromaticNumber: analysis.coloring.chromaticNumber,
      classes: analysis.coloring.colorClasses.map((cls) =>
        cls.map(labelOf),
      ),
    },
  };
}

export function downloadJson(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  // Defer revocation so browsers like Safari finish starting the download.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
