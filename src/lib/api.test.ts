import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { GET as getHealth } from "../app/api/health/route";
import { POST as postAnalyze } from "../app/api/analyze/route";

function jsonRequest(body: unknown): NextRequest {
  return new NextRequest("http://localhost:3000/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("API routes", () => {
  it("GET /api/health returns ok", async () => {
    const res = await getHealth();
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, "ok");
    assert.equal(data.service, "lexispan");
  });

  it("POST /api/analyze analyzes text input and reports ignored lines", async () => {
    const res = await postAnalyze(
      jsonRequest({ text: "A: [1,5]\nB: [2,8]\nbad line" }),
    );
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.vertices.length, 2);
    assert.equal(data.edges.length, 1);
    assert.equal(data.maxClique.size, 2);
    assert.ok(Array.isArray(data.warnings));
  });

  it("POST /api/analyze analyzes random count", async () => {
    const res = await postAnalyze(jsonRequest({ random: 5 }));
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.intervals.length, 5);
  });

  it("POST /api/analyze returns 400 on malformed JSON or invalid payloads", async () => {
    const badJson = await postAnalyze(jsonRequest("{not valid json"));
    assert.equal(badJson.status, 400);

    const badItem = await postAnalyze(
      jsonRequest({ intervals: [{ id: "i1", label: "A", start: "1", end: 5 }] }),
    );
    assert.equal(badItem.status, 400);

    const reversed = await postAnalyze(
      jsonRequest({ intervals: [{ id: "i1", label: "A", start: 10, end: 2 }] }),
    );
    assert.equal(reversed.status, 400);

    const empty = await postAnalyze(jsonRequest({ text: "not intervals" }));
    assert.equal(empty.status, 400);
  });
});
