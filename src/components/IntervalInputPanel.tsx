"use client";

import { useMemo, useState } from "react";
import type { Interval } from "@/lib/types";
import {
  createInterval,
  nextUniqueIntervalId,
  nextUniqueLabel,
  parseIntervalLines,
  validateIntervals,
} from "@/lib";

interface IntervalInputPanelProps {
  intervals: Interval[];
  onChange: (intervals: Interval[]) => void;
  onGenerate: (count: number) => void;
}

export function IntervalInputPanel({
  intervals,
  onChange,
  onGenerate,
}: IntervalInputPanelProps) {
  const [draft, setDraft] = useState("");
  const [start, setStart] = useState("0");
  const [end, setEnd] = useState("10");
  const [label, setLabel] = useState("");
  const [randomCount, setRandomCount] = useState(8);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parseWarning, setParseWarning] = useState<string | null>(null);
  const [draftTouched, setDraftTouched] = useState(false);

  const textSnapshot = useMemo(
    () =>
      intervals.map((i) => `${i.label}: [${i.start}, ${i.end}]`).join("\n"),
    [intervals],
  );

  const validation = useMemo(() => validateIntervals(intervals), [intervals]);

  function addInterval() {
    const s = Number(start);
    const e = Number(end);
    if (!Number.isFinite(s) || !Number.isFinite(e)) {
      setParseError("Start and end must be finite numbers.");
      return;
    }
    const id = nextUniqueIntervalId(intervals);
    const lbl = label.trim() || nextUniqueLabel(intervals);
    const next = [...intervals, createInterval(s, e, lbl, id)];
    const check = validateIntervals(next);
    if (!check.valid) {
      setParseError(check.errors[0] ?? "Invalid interval.");
      return;
    }
    setParseError(null);
    setParseWarning(null);
    onChange(next);
    setLabel("");
  }

  function removeInterval(id: string) {
    setParseError(null);
    setParseWarning(null);
    onChange(intervals.filter((i) => i.id !== id));
  }

  function applyText() {
    const source = draft.trim() ? draft : textSnapshot;
    const { intervals: parsed, invalidLines } = parseIntervalLines(source);
    if (parsed.length === 0) {
      setParseError("Could not parse any intervals. Use format: A: [1, 5]");
      setParseWarning(null);
      return;
    }
    const check = validateIntervals(parsed);
    if (!check.valid) {
      setParseError(check.errors.join(" "));
      setParseWarning(null);
      return;
    }
    setParseError(null);
    setParseWarning(
      invalidLines.length > 0
        ? `Ignored ${invalidLines.length} unparseable line(s): ${invalidLines.slice(0, 2).join("; ")}${invalidLines.length > 2 ? "…" : ""}`
        : null,
    );
    onChange(parsed);
    setDraft("");
    setDraftTouched(false);
  }

  function clearAll() {
    setParseError(null);
    setParseWarning(null);
    onChange([]);
  }

  return (
    <section className="panel flex flex-col gap-4">
      <header className="panel-header">
        <h2>Interval Editor</h2>
        <p>Add intervals or paste 1D ranges — edges form where they overlap.</p>
      </header>

      <div className="flex flex-wrap items-end gap-2">
        <label className="field">
          <span>Label</span>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="A"
            className="input w-16"
          />
        </label>
        <label className="field">
          <span>Start</span>
          <input
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="input w-20"
            type="number"
          />
        </label>
        <label className="field">
          <span>End</span>
          <input
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="input w-20"
            type="number"
          />
        </label>
        <button type="button" className="btn-primary" onClick={addInterval}>
          Add
        </button>
      </div>

      {parseError && <p className="alert alert-error">{parseError}</p>}
      {parseWarning && <p className="alert alert-warn">{parseWarning}</p>}

      {!validation.valid && (
        <p className="alert alert-error">{validation.errors.join(" ")}</p>
      )}
      {validation.warnings.length > 0 && (
        <p className="alert alert-warn">{validation.warnings.join(" · ")}</p>
      )}

      <ul className="interval-list">
        {intervals.length === 0 && (
          <li className="text-[var(--muted)] text-sm italic">No intervals yet</li>
        )}
        {intervals.map((iv) => (
          <li key={iv.id}>
            <span className="mono font-medium">{iv.label}</span>
            <span className="mono text-[var(--muted)]">
              [{iv.start}, {iv.end}]
            </span>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => removeInterval(iv.id)}
              aria-label={`Remove ${iv.label}`}
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      <label className="field">
        <span>Bulk input</span>
        <textarea
          className="input min-h-24 font-mono text-sm"
          placeholder={"A: [1, 5]\nB: 2-8\n3, 10"}
          value={draft}
          onChange={(e) => {
            setDraftTouched(true);
            setDraft(e.target.value);
          }}
          onFocus={() => {
            if (!draft && !draftTouched) setDraft(textSnapshot);
          }}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={applyText}>
          Parse &amp; apply
        </button>
        <button type="button" className="btn-ghost" onClick={clearAll}>
          Clear all
        </button>
        <label className="field flex-row items-center gap-2">
          <span className="whitespace-nowrap">Random</span>
          <input
            type="number"
            min={1}
            max={50}
            value={randomCount}
            onChange={(e) => {
              const raw = Number(e.target.value);
              setRandomCount(
                Number.isFinite(raw) ? Math.min(50, Math.max(1, Math.floor(raw))) : 1,
              );
            }}
            className="input w-16"
          />
        </label>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setParseError(null);
            setParseWarning(null);
            onGenerate(Math.min(50, Math.max(1, Math.floor(randomCount))));
          }}
        >
          Generate
        </button>
      </div>
    </section>
  );
}
