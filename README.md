# GitHub Wrapped 2026 — ayushcmd

A plain HTML, CSS, and JavaScript year-in-review dashboard for `ayushcmd` covering January 1 to December 31, 2026.

## Highlights
- **Interactive 365-day contribution matrix** with filter modes (`All 365`, `Active only`, `Silent only`, `Heavy days`) and a click-to-inspect daily breakdown.
- **Full 2026 analytics:** monthly momentum, cumulative curve, longest streaks, longest silent gaps, peak single-day spikes, 24-hour coding clock (IST), weekday × hour punchcard, quarterly lines added vs. deleted, commit size distribution, repositories, languages, and commit vocabulary.
- **Friendly Roast Mode:** data-backed roast cards generated directly from the real 2026 metrics.
- **Galaxy Glass UI:** obsidian dark canvas with a subtle HTML5 Canvas particle field and cursor-reactive transparent glassmorphism.

## Privacy Note
Totals include both public and private (restricted) GitHub contributions for 2026. Because this repository is public, private repository names, URLs, descriptions, and commit messages are anonymized or excluded from `data/wrapped-2026.json`.

## Tech Stack
- Plain HTML5, CSS3, ES Modules JavaScript (no build step)
- [ECharts 5.5.1](https://echarts.apache.org/) for interactive charts
- [Lucide 0.344.0](https://lucide.dev/) for stroke icons

## Run Locally
Serve the project over HTTP (ES modules + `fetch` require a local server):

```bash
npx serve .
```

Or with Python:

```bash
python -m http.server 8080
```

## Refresh Data
Requires Node.js and an authenticated `gh` CLI session:

```bash
node scripts/fetch-2026.mjs
```
