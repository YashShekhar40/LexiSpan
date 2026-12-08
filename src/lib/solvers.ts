import { vertexIdsToIntervalIds } from "./interval-graph";
import type {
  ColoringResult,
  Interval,
  IntervalGraph,
  MaxCliqueResult,
  MisResult,
  MvcResult,
} from "./types";

/**
 * Maximum Independent Set for interval graphs.
 *
 * Greedy: sort intervals by ascending right endpoint; repeatedly pick the
 * interval with earliest finish that does not overlap the last pick.
 * Optimal in O(n log n). Equivalent to activity selection.
 */
export function maximumIndependentSet(graph: IntervalGraph): MisResult {
  const intervals = [...graph.intervals].sort((a, b) => {
    if (a.end !== b.end) return a.end - b.end;
    return a.start - b.start;
  });

  const picked: Interval[] = [];
  let lastEnd = -Infinity;

  for (const iv of intervals) {
    // Closed intervals touching at an endpoint still share a point (adjacent),
    // so non-overlap strictly requires iv.start > lastEnd.
    if (iv.start > lastEnd) {
      picked.push(iv);
      lastEnd = iv.end;
    }
  }

  const intervalIds = picked.map((p) => p.id);
  const vertexIds = intervalIds.map((id) => `v-${id}`);

  return {
    vertexIds,
    intervalIds,
    size: vertexIds.length,
  };
}

/**
 * Minimum Vertex Cover = V \ MIS for bipartite graphs; for general graphs
 * this is NP-hard, but for interval graphs |MVC| = |V| - |MIS| and the
 * complement of a maximum independent set is a minimum vertex cover.
 */
export function minimumVertexCover(
  graph: IntervalGraph,
  mis?: MisResult,
): MvcResult {
  const independent = mis ?? maximumIndependentSet(graph);
  const misSet = new Set(independent.vertexIds);
  const vertexIds = Array.from(graph.vertices.keys()).filter(
    (id) => !misSet.has(id),
  );

  return {
    vertexIds,
    intervalIds: vertexIdsToIntervalIds(graph, vertexIds),
    size: vertexIds.length,
  };
}

/**
 * Maximum clique size for interval graphs = maximum depth of the arrangement
 * (sweep line over endpoints). O(n log n).
 *
 * Also returns one witness set of intervals that all pairwise overlap
 * (a clique of that size), found by collecting active intervals at the peak.
 */
export function maximumClique(graph: IntervalGraph): MaxCliqueResult {
  type Event = { x: number; kind: "start" | "end"; interval: Interval };
  const events: Event[] = [];

  for (const iv of graph.intervals) {
    events.push({ x: iv.start, kind: "start", interval: iv });
    events.push({ x: iv.end, kind: "end", interval: iv });
  }

  // Process starts before ends at the same coordinate so closed intervals
  // that meet at a point count as overlapping.
  events.sort((a, b) => {
    if (a.x !== b.x) return a.x - b.x;
    if (a.kind === b.kind) return 0;
    return a.kind === "start" ? -1 : 1;
  });

  let depth = 0;
  let maxDepth = 0;
  let peakAt = 0;
  const active = new Map<string, Interval>();
  let witness: Interval[] = [];

  for (const ev of events) {
    if (ev.kind === "start") {
      active.set(ev.interval.id, ev.interval);
      depth += 1;
      if (depth > maxDepth) {
        maxDepth = depth;
        peakAt = ev.x;
        witness = Array.from(active.values());
      }
    } else {
      active.delete(ev.interval.id);
      depth -= 1;
    }
  }

  const intervalIds = witness.map((w) => w.id);
  const vertexIds = intervalIds.map((id) => `v-${id}`);

  return {
    size: maxDepth,
    peakAt,
    intervalIds,
    vertexIds,
  };
}

function buildColorClasses(
  coloring: Record<string, number>,
  chromaticNumber: number,
): string[][] {
  const colorClasses: string[][] = Array.from(
    { length: Math.max(chromaticNumber, 0) },
    () => [],
  );
  for (const [vid, c] of Object.entries(coloring)) {
    colorClasses[c].push(vid);
  }
  return colorClasses;
}

/**
 * Optimal coloring of an interval graph via greedy coloring in
 * left-endpoint (start) order — equivalent to assigning the smallest
 * available "resource" / color. Chromatic number = ω(G) = max clique.
 *
 * Optionally accepts a Lex-DFS ordering; for interval graphs we prefer
 * sorting by start ascending (classic), falling back to Lex-DFS order
 * when provided as a secondary key for debugger correlation.
 */
export function colorIntervalGraph(
  graph: IntervalGraph,
  lexOrdering?: string[],
): ColoringResult {
  const orderIndex = new Map<string, number>();
  if (lexOrdering) {
    lexOrdering.forEach((id, i) => orderIndex.set(id, i));
  }

  const intervalsById = new Map<string, Interval>(
    graph.intervals.map((iv) => [iv.id, iv]),
  );

  const vertices = Array.from(graph.vertices.values()).sort((a, b) => {
    const ia = intervalsById.get(a.intervalId)!;
    const ib = intervalsById.get(b.intervalId)!;
    if (ia.start !== ib.start) return ia.start - ib.start;
    if (ia.end !== ib.end) return ia.end - ib.end;
    const oa = orderIndex.get(a.id) ?? 0;
    const ob = orderIndex.get(b.id) ?? 0;
    return oa - ob;
  });

  const coloring: Record<string, number> = {};
  // Track which color is free: color -> last end time using that color
  const colorEnd: number[] = [];

  for (const v of vertices) {
    const iv = intervalsById.get(v.intervalId)!;
    let assigned = -1;
    for (let c = 0; c < colorEnd.length; c++) {
      // Closed intervals: can reuse color only if iv.start > colorEnd[c]
      if (iv.start > colorEnd[c]) {
        assigned = c;
        break;
      }
    }
    if (assigned === -1) {
      assigned = colorEnd.length;
      colorEnd.push(iv.end);
    } else {
      colorEnd[assigned] = iv.end;
    }
    coloring[v.id] = assigned;
  }

  const chromaticNumber = colorEnd.length;
  return {
    coloring,
    chromaticNumber,
    colorClasses: buildColorClasses(coloring, chromaticNumber),
  };
}

/**
 * Right-endpoint greedy coloring guided by Lex-DFS reverse order (PEO).
 * For chordal graphs, greedy coloring along a PEO is optimal.
 */
export function colorByPeo(
  graph: IntervalGraph,
  peo: string[],
): ColoringResult {
  // Color in reverse PEO (elimination order reversed = construction order)
  const order = [...peo].reverse();
  const coloring: Record<string, number> = {};
  let maxColor = -1;

  for (const vid of order) {
    const used = new Set<number>();
    for (const n of graph.adjacency.get(vid) ?? []) {
      if (coloring[n] !== undefined) used.add(coloring[n]);
    }
    let c = 0;
    while (used.has(c)) c += 1;
    coloring[vid] = c;
    maxColor = Math.max(maxColor, c);
  }

  const chromaticNumber = maxColor + 1;
  return {
    coloring,
    chromaticNumber,
    colorClasses: buildColorClasses(coloring, chromaticNumber),
  };
}
