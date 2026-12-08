import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "lexispan",
    version: "1.0.0",
    endpoints: {
      analyze: "POST /api/analyze",
      health: "GET /api/health",
    },
  });
}
