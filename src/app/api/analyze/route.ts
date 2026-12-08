import { NextRequest, NextResponse } from "next/server";
import {
  analyzeIntervals,
  generateRandomIntervals,
  parseIntervalLines,
  validateIntervals,
} from "@/lib";
import type { Interval } from "@/lib/types";

function parseBodyIntervals(raw: unknown[]): {
  intervals?: Interval[];
  error?: string;
} {
  const out: Interval[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== "object") {
      return { error: `intervals[${i}] must be an object.` };
    }
    const rec = item as Record<string, unknown>;
    if (typeof rec.start !== "number" || typeof rec.end !== "number") {
      return { error: `intervals[${i}] must have numeric start and end.` };
    }
    if (!Number.isFinite(rec.start) || !Number.isFinite(rec.end)) {
      return { error: `intervals[${i}] start and end must be finite numbers.` };
    }
    const id =
      typeof rec.id === "string" && rec.id.trim()
        ? rec.id.trim()
        : `i${i + 1}`;
    const label =
      typeof rec.label === "string" && rec.label.trim()
        ? rec.label.trim()
        : id.toUpperCase();

    out.push({ id, label, start: rec.start, end: rec.end });
  }
  return { intervals: out };
}

/**
 * POST /api/analyze
 * Body: { intervals: Interval[] } | { text: string } | { random: number }
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Request body must be a JSON object." },
      { status: 400 },
    );
  }

  const payload = body as Record<string, unknown>;
  let intervals: Interval[] = [];
  const warnings: string[] = [];

  if (Array.isArray(payload.intervals)) {
    const parsed = parseBodyIntervals(payload.intervals);
    if (parsed.error || !parsed.intervals) {
      return NextResponse.json(
        { error: parsed.error ?? "Invalid intervals array." },
        { status: 400 },
      );
    }
    intervals = parsed.intervals;
  } else if (typeof payload.text === "string") {
    const parsed = parseIntervalLines(payload.text);
    intervals = parsed.intervals;
    if (parsed.invalidLines.length > 0) {
      warnings.push(
        `Ignored ${parsed.invalidLines.length} unparseable line(s).`,
      );
    }
  } else if (typeof payload.random === "number") {
    if (!Number.isFinite(payload.random)) {
      return NextResponse.json(
        { error: "random count must be a finite number." },
        { status: 400 },
      );
    }
    intervals = generateRandomIntervals(
      Math.min(50, Math.max(1, Math.floor(payload.random))),
    );
  } else {
    return NextResponse.json(
      { error: "Provide intervals, text, or random count." },
      { status: 400 },
    );
  }

  if (intervals.length === 0) {
    return NextResponse.json(
      { error: "No valid intervals provided." },
      { status: 400 },
    );
  }

  const check = validateIntervals(intervals);
  if (!check.valid) {
    return NextResponse.json(
      { error: check.errors.join(" ") },
      { status: 400 },
    );
  }
  warnings.push(...check.warnings);

  try {
    const result = analyzeIntervals(intervals);

    // Serialize Maps / Sets for JSON
    return NextResponse.json({
      intervals: result.graph.intervals,
      vertices: Array.from(result.graph.vertices.values()).map((v) => ({
        id: v.id,
        label: v.label,
        intervalId: v.intervalId,
        neighbors: Array.from(v.neighbors),
      })),
      edges: result.graph.edges,
      lexDfs: result.lexDfs,
      mis: result.mis,
      mvc: result.mvc,
      maxClique: result.maxClique,
      coloring: result.coloring,
      ...(warnings.length > 0 ? { warnings } : {}),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
