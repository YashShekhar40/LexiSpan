import type { Edge, Interval, IntervalGraph, Vertex } from "./types";

/** Two closed intervals overlap iff they share at least one point. */
export function intervalsOverlap(a: Interval, b: Interval): boolean {
  return a.start <= b.end && b.start <= a.end;
}

function makeVertexId(intervalId: string): string {
  return `v-${intervalId}`;
}

function makeEdgeId(a: string, b: string): string {
  return a < b ? `e-${a}-${b}` : `e-${b}-${a}`;
}

/**
 * Construct an interval graph: vertices = intervals, edges = overlaps.
 * Complexity: O(n²) pairwise overlap checks (fine for interactive n).
 */
export function buildIntervalGraph(intervals: Interval[]): IntervalGraph {
  const vertices = new Map<string, Vertex>();
  const adjacency = new Map<string, Set<string>>();
  const intervalsById = new Map<string, Interval>();
  const edges: Edge[] = [];

  for (const interval of intervals) {
    const id = makeVertexId(interval.id);
    intervalsById.set(interval.id, interval);
    vertices.set(id, {
      id,
      label: interval.label,
      intervalId: interval.id,
      neighbors: new Set(),
    });
    adjacency.set(id, new Set());
  }

  const list = Array.from(vertices.values());
  for (let i = 0; i < list.length; i++) {
    const u = list[i];
    const iu = intervalsById.get(u.intervalId)!;
    for (let j = i + 1; j < list.length; j++) {
      const v = list[j];
      const iv = intervalsById.get(v.intervalId)!;

      if (intervalsOverlap(iu, iv)) {
        u.neighbors.add(v.id);
        v.neighbors.add(u.id);
        adjacency.get(u.id)!.add(v.id);
        adjacency.get(v.id)!.add(u.id);
        edges.push({
          id: makeEdgeId(u.id, v.id),
          source: u.id,
          target: v.id,
        });
      }
    }
  }

  return { vertices, edges, intervals: [...intervals], adjacency };
}

export function getIntervalForVertex(
  graph: IntervalGraph,
  vertexId: string,
): Interval | undefined {
  const vertex = graph.vertices.get(vertexId);
  if (!vertex) return undefined;
  return graph.intervals.find((i) => i.id === vertex.intervalId);
}

export function vertexIdsToIntervalIds(
  graph: IntervalGraph,
  vertexIds: string[],
): string[] {
  return vertexIds
    .map((vid) => graph.vertices.get(vid)?.intervalId)
    .filter((id): id is string => Boolean(id));
}
