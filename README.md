# LexiSpan

Full-stack visualization and analysis of **Interval Graphs** using **Lexicographic Depth-First Search (Lex-DFS)**.

## Features

- Build an interval graph from 1D intervals `[start, end]` (manual, bulk paste, or random)
- Interactive timeline editor (drag / resize intervals)
- SVG graph view with Lex-DFS focus highlighting
- Step-by-step Lex-DFS debugger with auto-play and keyboard shortcuts (← → Space)
- Solvers (interval / Lex-DFS based, near-linear):
  - **MIS** — maximum independent set (earliest-finish greedy)
  - **MVC** — minimum vertex cover (`|V| − |MIS|`)
  - **Max Clique** — sweep-line peak overlap depth
  - **Chromatic number** — PEO / left-endpoint greedy coloring (`χ = ω`)
- Algorithm comparison panel with complexities and graph identities
- Export analysis as JSON
- Input validation with error/warning feedback

## Stack

- **Frontend:** Next.js 15 (App Router), React 19, Tailwind CSS v4, SVG
- **Algorithms:** Pure TypeScript in `src/lib`
- **API:** `POST /api/analyze`, `GET /api/health`

## Quick start

```bash
cd LexiSpan
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm test      # algorithm unit tests
npm run lint  # ESLint (src only)
npm run build # production build
```

## API

### Health check

```bash
curl http://localhost:3000/api/health
```

### Analyze intervals

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H 'Content-Type: application/json' \
  -d '{"text":"A: [1,5]\\nB: [2,8]\\nC: [6,10]"}'
```

Body options:

| Field | Description |
|-------|-------------|
| `intervals` | Array of `{ id, label, start, end }` |
| `text` | Bulk lines like `A: [1,5]` or `2, 8` |
| `random` | Integer count of random intervals |

## Project layout

```
src/lib/
  types.ts            # Interval, Vertex, Edge, results
  interval-graph.ts   # Overlap → graph
  lex-dfs.ts          # Lexicographic DFS + steps
  solvers.ts          # MIS, MVC, clique, coloring
  generators.ts       # Parse / random / analyze pipeline
  validation.ts       # Input validation
  serialize.ts        # JSON export helpers
src/components/
  IntervalInputPanel  # Manual + bulk input
  TimelineEditor      # Drag/resize SVG timeline
  GraphVisualization  # Circular graph layout
  AlgorithmDebugger   # Lex-DFS stepper
  MetricsPanel        # MIS/MVC/clique/color cards
  ComparisonPanel     # Complexity + identities
src/app/api/
  analyze/route.ts    # POST analysis endpoint
  health/route.ts     # GET health check
```

## Algorithms (brief)

Interval graphs are chordal. Lex-DFS yields an ordering compatible with a perfect elimination scheme. Classic identities used here:

- α(G) via activity-selection style greedy on right endpoints — **O(n log n)**
- β(G) = |V| − α(G) for vertex cover
- ω(G) = maximum concurrent depth on the line — **O(n log n)**
- χ(G) = ω(G) via greedy coloring along a PEO / start order

## Keyboard shortcuts

| Key | Action |
|-----|--------|
| `←` / `→` | Previous / next Lex-DFS step |
| `Space` | Toggle auto-play |

## Deployment (GitHub Pages)

Pushing to `main` triggers [deploy.yml](.github/workflows/deploy.yml), which runs tests/lint/typecheck and exports a static build (`STATIC_EXPORT=true`) to GitHub Pages (client-side analysis only; `/api/*` routes are excluded from the static export).

In your GitHub repository settings, set **Settings → Pages → Source** to **GitHub Actions**.

## License

Licensed under the [MIT License](LICENSE).
