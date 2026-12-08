"use client";

import { useMemo, useRef, useState, useCallback, useEffect } from "react";
import type { AnalysisResult, Interval } from "@/lib/types";
import { VERTEX_PALETTE } from "@/lib/types";

interface TimelineEditorProps {
  intervals: Interval[];
  analysis: AnalysisResult | null;
  highlightIds: Set<string>;
  onChange: (intervals: Interval[]) => void;
  showColors?: boolean;
}

const PAD_X = 48;
const ROW_H = 28;
const TOP = 36;
const VIEW_W = 640;

export function TimelineEditor({
  intervals,
  analysis,
  highlightIds,
  onChange,
  showColors = true,
}: TimelineEditorProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const intervalsRef = useRef(intervals);
  intervalsRef.current = intervals;

  const [drag, setDrag] = useState<{
    id: string;
    mode: "move" | "start" | "end";
    originDataX: number;
    origStart: number;
    origEnd: number;
    lockedMinX: number;
    lockedMaxX: number;
  } | null>(null);

  const computedBounds = useMemo(() => {
    if (intervals.length === 0) return { minX: 0, maxX: 20 };
    const lo = Math.min(...intervals.map((i) => i.start));
    const hi = Math.max(...intervals.map((i) => i.end));
    const pad = Math.max(2, (hi - lo) * 0.08);
    return { minX: lo - pad, maxX: hi + pad };
  }, [intervals]);

  const minX = drag ? drag.lockedMinX : computedBounds.minX;
  const maxX = drag ? drag.lockedMaxX : computedBounds.maxX;

  const height = Math.max(120, TOP + intervals.length * ROW_H + 24);

  const toSvgX = useCallback(
    (x: number) =>
      PAD_X + ((x - minX) / (maxX - minX || 1)) * (VIEW_W - PAD_X * 2),
    [minX, maxX],
  );

  const clientToDataX = useCallback(
    (clientX: number) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0) return 0;
      const sx = ((clientX - rect.left) / rect.width) * VIEW_W;
      return minX + ((sx - PAD_X) / (VIEW_W - PAD_X * 2)) * (maxX - minX || 1);
    },
    [minX, maxX],
  );

  const colorOf = useCallback(
    (intervalId: string) => {
      if (!showColors || !analysis) return "var(--accent)";
      const vid = `v-${intervalId}`;
      const c = analysis.coloring.coloring[vid] ?? 0;
      return VERTEX_PALETTE[c % VERTEX_PALETTE.length];
    },
    [analysis, showColors],
  );

  useEffect(() => {
    if (!drag) return;

    function onMove(e: PointerEvent) {
      if (!drag) return;
      const cur = clientToDataX(e.clientX);
      const delta = cur - drag.originDataX;

      onChange(
        intervalsRef.current.map((iv) => {
          if (iv.id !== drag.id) return iv;
          if (drag.mode === "move") {
            const len = drag.origEnd - drag.origStart;
            const ns = round1(drag.origStart + delta);
            return { ...iv, start: ns, end: round1(ns + len) };
          }
          if (drag.mode === "start") {
            const ns = round1(drag.origStart + delta);
            return { ...iv, start: Math.min(ns, iv.end) };
          }
          const ne = round1(drag.origEnd + delta);
          return { ...iv, end: Math.max(ne, iv.start) };
        }),
      );
    }

    function onUp() {
      setDrag(null);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [drag, clientToDataX, onChange]);

  function beginDrag(
    e: React.PointerEvent<SVGRectElement>,
    id: string,
    mode: "move" | "start" | "end",
    iv: Interval,
  ) {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if synthetic/unsupported pointer event
    }
    setDrag({
      id,
      mode,
      originDataX: clientToDataX(e.clientX),
      origStart: iv.start,
      origEnd: iv.end,
      lockedMinX: computedBounds.minX,
      lockedMaxX: computedBounds.maxX,
    });
  }

  const ticks = useMemo(() => {
    const span = maxX - minX;
    const step = niceStep(span / 8);
    const first = Math.ceil(minX / step) * step;
    const out: number[] = [];
    for (let t = first; t <= maxX + 1e-9; t += step) {
      out.push(Math.round(t * 100) / 100);
    }
    return out;
  }, [minX, maxX]);

  return (
    <section className="panel overflow-hidden">
      <header className="panel-header">
        <h2>Timeline</h2>
        <p>Drag bars to move · handles resize · overlaps become edges.</p>
      </header>
      <div className="timeline-scroll">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${height}`}
          className="timeline-svg"
          role="img"
          aria-label="Interval timeline"
        >
          <defs>
            <pattern
              id="grid"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="rgba(15, 40, 35, 0.06)"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width={VIEW_W} height={height} fill="url(#grid)" />

          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={toSvgX(t)}
                y1={TOP - 12}
                x2={toSvgX(t)}
                y2={height - 8}
                stroke="rgba(15,40,35,0.12)"
                strokeDasharray="3 4"
              />
              <text
                x={toSvgX(t)}
                y={18}
                textAnchor="middle"
                className="tick-label"
              >
                {t}
              </text>
            </g>
          ))}

          {analysis && (
            <line
              x1={toSvgX(analysis.maxClique.peakAt)}
              y1={TOP - 8}
              x2={toSvgX(analysis.maxClique.peakAt)}
              y2={height - 8}
              stroke="var(--warn)"
              strokeWidth={2}
              strokeDasharray="4 3"
              opacity={0.7}
            />
          )}

          {intervals.map((iv, row) => {
            const x1 = toSvgX(iv.start);
            const x2 = toSvgX(iv.end);
            const y = TOP + row * ROW_H;
            const active = highlightIds.has(iv.id);
            const fill = colorOf(iv.id);
            return (
              <g key={iv.id} className="interval-row">
                <title>{`${iv.label}: [${iv.start}, ${iv.end}]`}</title>
                <text
                  x={PAD_X - 10}
                  y={y + 14}
                  textAnchor="end"
                  className="row-label"
                >
                  {iv.label.length > 6 ? `${iv.label.slice(0, 5)}…` : iv.label}
                </text>
                <rect
                  x={x1}
                  y={y}
                  width={Math.max(4, x2 - x1)}
                  height={18}
                  rx={3}
                  fill={fill}
                  opacity={active || highlightIds.size === 0 ? 0.9 : 0.25}
                  stroke={active ? "var(--ink)" : "transparent"}
                  strokeWidth={active ? 2 : 0}
                  className="cursor-grab"
                  onPointerDown={(e) => beginDrag(e, iv.id, "move", iv)}
                />
                <rect
                  x={x1 - 3}
                  y={y}
                  width={6}
                  height={18}
                  fill="var(--ink)"
                  opacity={0.35}
                  className="cursor-ew-resize"
                  onPointerDown={(e) => beginDrag(e, iv.id, "start", iv)}
                />
                <rect
                  x={x2 - 3}
                  y={y}
                  width={6}
                  height={18}
                  fill="var(--ink)"
                  opacity={0.35}
                  className="cursor-ew-resize"
                  onPointerDown={(e) => beginDrag(e, iv.id, "end", iv)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function niceStep(raw: number): number {
  if (raw <= 0) return 1;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  if (norm < 1.5) return mag;
  if (norm < 3) return 2 * mag;
  if (norm < 7) return 5 * mag;
  return 10 * mag;
}
