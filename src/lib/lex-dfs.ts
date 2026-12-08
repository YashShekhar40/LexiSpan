import type { IntervalGraph, LexDfsResult, LexDfsStep } from "./types";

/**
 * Lexicographic Depth-First Search (Lex-DFS).
 *
 * Classic Lex-DFS (Corneil & Krueger): when choosing the next vertex to visit,
 * prefer the vertex whose label is lexicographically largest. Labels are
 * sequences of integers; when vertex v is visited at step t (numbered 1..n
 * ascending), every unvisited neighbor of v receives token t prepended so that
 * vertices adjacent to more recently visited vertices dominate.
 *
 * For interval graphs, the reverse of Lex-DFS visit order yields a perfect
 * elimination ordering (PEO) supporting optimal greedy coloring and solvers.
 */

function compareLabels(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const av = a[i] ?? -Infinity;
    const bv = b[i] ?? -Infinity;
    if (av !== bv) return av - bv;
  }
  return 0;
}

function cloneLabels(labels: Map<string, number[]>): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const [k, v] of labels) out[k] = [...v];
  return out;
}

/**
 * Run Lex-DFS on an interval graph.
 * @param startId optional start vertex; defaults to the first vertex id.
 */
export function runLexDfs(
  graph: IntervalGraph,
  startId?: string,
): LexDfsResult {
  const vertexIds = Array.from(graph.vertices.keys());
  const steps: LexDfsStep[] = [];
  let stepIndex = 0;

  const pushStep = (
    partial: Omit<LexDfsStep, "index">,
  ): void => {
    steps.push({ ...partial, index: stepIndex++ });
  };

  if (vertexIds.length === 0) {
    pushStep({
      type: "complete",
      ordering: [],
      labels: {},
      stack: [],
      visited: [],
      message: "Empty graph — nothing to order.",
    });
    return { ordering: [], steps };
  }

  const labels = new Map<string, number[]>(
    vertexIds.map((id) => [id, [] as number[]]),
  );
  const visited = new Set<string>();
  const ordering: string[] = [];
  const stack: string[] = [];

  const pickStart =
    startId && graph.vertices.has(startId) ? startId : vertexIds[0];

  pushStep({
    type: "init",
    ordering: [],
    labels: cloneLabels(labels),
    stack: [],
    visited: [],
    message: `Initialize Lex-DFS. All labels empty. Start candidate: ${graph.vertices.get(pickStart)?.label ?? pickStart}.`,
  });

  /**
   * Choose the unvisited vertex with the lexicographically largest label.
   * Ties broken by stable vertex-id order for determinism.
   */
  function selectBest(candidates: string[]): string {
    let best = candidates[0];
    for (let i = 1; i < candidates.length; i++) {
      const c = candidates[i];
      const cmp = compareLabels(labels.get(c)!, labels.get(best)!);
      if (cmp > 0 || (cmp === 0 && c < best)) best = c;
    }
    return best;
  }

  // Multi-component: keep selecting global best until all visited.
  while (visited.size < vertexIds.length) {
    const unvisited = vertexIds.filter((id) => !visited.has(id));

    // Prefer continuing from the stack (DFS), else start a new component.
    let current: string;
    if (stack.length > 0) {
      const top = stack[stack.length - 1];
      const neighbors = Array.from(graph.adjacency.get(top) ?? []).filter(
        (n) => !visited.has(n),
      );
      if (neighbors.length > 0) {
        current = selectBest(neighbors);
        pushStep({
          type: "select",
          vertexId: current,
          ordering: [...ordering],
          labels: cloneLabels(labels),
          stack: [...stack],
          visited: Array.from(visited),
          message: `From ${graph.vertices.get(top)?.label}, select neighbor ${graph.vertices.get(current)?.label} with largest lex label [${(labels.get(current) ?? []).join(",")}].`,
        });
      } else {
        stack.pop();
        pushStep({
          type: "backtrack",
          vertexId: top,
          ordering: [...ordering],
          labels: cloneLabels(labels),
          stack: [...stack],
          visited: Array.from(visited),
          message: `Backtrack from ${graph.vertices.get(top)?.label} — no unvisited neighbors.`,
        });
        continue;
      }
    } else {
      // New component / first vertex: prefer pickStart if still free.
      current =
        !visited.has(pickStart) && ordering.length === 0
          ? pickStart
          : selectBest(unvisited);
      pushStep({
        type: "select",
        vertexId: current,
        ordering: [...ordering],
        labels: cloneLabels(labels),
        stack: [...stack],
        visited: Array.from(visited),
        message: `Select ${graph.vertices.get(current)?.label} to start / continue (largest lex label among unvisited).`,
      });
    }

    // Visit / number current (1..n ascending so prepending prefers most recent).
    const time = ordering.length + 1;
    visited.add(current);
    ordering.push(current);
    stack.push(current);

    pushStep({
      type: "visit",
      vertexId: current,
      ordering: [...ordering],
      labels: cloneLabels(labels),
      stack: [...stack],
      visited: Array.from(visited),
      message: `Visit ${graph.vertices.get(current)?.label}, assign timestamp ${time}. Ordering position ${ordering.length}.`,
    });

    // Update labels of unnumbered neighbors: prepend time token.
    const neighbors = Array.from(graph.adjacency.get(current) ?? []);
    const updated: string[] = [];
    for (const n of neighbors) {
      if (!visited.has(n)) {
        const prev = labels.get(n)!;
        labels.set(n, [time, ...prev]);
        updated.push(graph.vertices.get(n)?.label ?? n);
      }
    }

    if (updated.length > 0) {
      pushStep({
        type: "label_update",
        vertexId: current,
        ordering: [...ordering],
        labels: cloneLabels(labels),
        stack: [...stack],
        visited: Array.from(visited),
        message: `Prepend label token ${time} to unvisited neighbors: ${updated.join(", ")}.`,
      });
    }
  }

  pushStep({
    type: "complete",
    ordering: [...ordering],
    labels: cloneLabels(labels),
    stack: [],
    visited: Array.from(visited),
    message: `Lex-DFS complete. Ordering: ${ordering.map((id) => graph.vertices.get(id)?.label ?? id).join(" → ")}.`,
  });

  return { ordering, steps };
}

/**
 * Reverse of Lex-DFS visit order — often used as a perfect elimination
 * ordering (PEO) for chordal graphs (interval graphs are chordal).
 */
export function perfectEliminationOrdering(lexOrdering: string[]): string[] {
  return [...lexOrdering].reverse();
}
