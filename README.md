<p align="center">
  <img src="assets/images/readme-banner.svg" alt="ayushcmd — GitHub Wrapped 2026" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/YEAR-2026-c99658?style=flat-square&labelColor=14100c" alt="Year 2026">
  <img src="https://img.shields.io/badge/STACK-HTML%20%7C%20CSS%20%7C%20JS-a8967c?style=flat-square&labelColor=14100c" alt="Stack HTML CSS JS">
  <img src="https://img.shields.io/badge/CHARTS-ECHARTS%205.5.1-b89464?style=flat-square&labelColor=14100c" alt="ECharts 5.5.1">
  <img src="https://img.shields.io/badge/PRIVACY-PRIVATE%20ANONYMIZED-8a765c?style=flat-square&labelColor=14100c" alt="Private repos anonymized">
</p>

<p align="center">
  Every commit, streak, silent stretch, and line of code across 2026 — presented as a static, zero-build dashboard styled in a warm obsidian and Dune-dust glass theme.
</p>

---

### 2026 Ledger

Snapshot generated from GitHub GraphQL API (`2026-01-01` to `2026-12-31`, local rhythm mapped to `IST / UTC+05:30`).

| Metric | Value | Notes |
| --- | --- | --- |
| Total Contributions | `3,439` | `2,201` public and `1,238` private (`36%`) |
| Active / Silent Days | `225 / 140` | `61.6%` active across `365` calendar days |
| Longest Streak | `133 days` | Continuous daily contributions |
| Longest Silent Gap | `32 days` | Longest zero-contribution stretch |
| Highest Single Day | `169` | `2026-12-04` (Friday) |
| Parsed Commits | `1,268` | Non-merge default-branch commits |
| Lines Added / Deleted | `+1,907,676 / -1,307,954` | Net `+599,722` lines |
| Active Repositories | `60` | `56` public, `4` private (anonymized) |
| Archetype | `Streak Architect` | Computed from cadence and streak length |

---

### Chapters

| Index | Section | What It Covers |
| --- | --- | --- |
| `01` | **Overview** | Headline KPI ledger across public and private activity |
| `02` | **365-Day Matrix** | Interactive contribution heatmap with `All 365`, `Active only`, `Silent only`, and `Heavy days` filters plus click-to-inspect daily metrics, monthly momentum, and cumulative curve |
| `03` | **Streaks & Silence** | Longest active runs, longest quiet gaps, busiest and quietest months, and top 5 peak output days |
| `04` | **Coding Rhythm** | 24-hour coding clock (`IST`), weekday vs. weekend split, and 168-hour weekday x hour punchcard |
| `05` | **Code & Repos** | Quarterly lines added vs. deleted, commit size distribution, repository rankings (`All` / `Public` / `Private`), language byte share, and public commit vocabulary |
| `06` | **The Roast** | Data-backed friendly verdict cards generated directly from the 2026 dataset |

---

### Visual & Engineering Approach

* **Dune Horizon Palette:** Deep obsidian-sand backdrop (`#070605` to `#050403`) paired with a photorealistic curved eclipse horizon (`assets/images/dune-horizon.jpg`), warm sandstone text, and smoked transparent glass surfaces.
* **Multi-Hue Data Visualizations:** Restrained dark environment contrasted with distinct, readable chart series (`emerald`, `sky blue`, `cyan`, `violet`, `amber`, `coral-rose`) across ECharts `5.5.1` and the 365-day contribution matrix.
* **Typography:** `Jura` geometric display font for wide-tracked headings, titles, and navigation; `DM Sans` for body copy; tabular monospace for every metric and table column.
* **Performance:** Zero build step, capped `1x` canvas DPR with a pre-rendered offscreen dust sprite, GPU-composited transform/opacity animations only (no animated CSS `filter`), `requestAnimationFrame`-throttled scroll tracking and glass sheen, and automatic pause when the tab is hidden.

---

### Project Structure

```text
.
├── index.html                        # App shell, left rail navigation, 6 chapters
├── data/
│   └── wrapped-2026.json             # Pre-baked 2026 snapshot (no tokens)
├── scripts/
│   └── fetch-2026.mjs                # One-time GraphQL fetcher via gh CLI
└── assets/
    ├── css/
    │   ├── variables.css             # Dune palette, glass, type, and heat tokens
    │   ├── base.css                  # Horizon backdrop, vignette, base reset
    │   ├── layout.css                # Left rail, mobile drawer, grids
    │   ├── components.css            # Glass cards, heatmap, inspector, tables
    │   └── sections.css              # Hero stage, orbital avatar, chamfered CTAs
    ├── images/
    │   ├── dune-horizon.jpg          # UHD curved Arrakis horizon backdrop
    │   └── readme-banner.svg         # Minimal warm Dune header for README
    └── js/
        ├── app.js                    # Boot, renderers, filters, ScrollSpy
        ├── galaxy.js                 # Optimized dust wisps & spice mote canvas
        ├── glass.js                  # Throttled cursor-reactive glass sheen
        ├── roasts.js                 # Data-driven roast generator
        ├── charts/
        │   ├── chart-theme.js        # Shared ECharts theme tokens
        │   └── render-charts.js      # All 7 ECharts visualizations
        └── utils/
            └── formatters.js         # Number, date, hour, and escaping helpers
```

---

### Privacy & Methodology

* Totals include both public and restricted (private) GitHub contributions for 2026.
* Because this repository is **public**, private repository names, URLs, descriptions, and commit messages are anonymized (`Private Repository 01`–`04`) or excluded from `data/wrapped-2026.json`.
* Verbatim commit message analysis (word frequency, repeated headlines, shortest headlines) uses **public repositories only**.
* No access tokens or credentials are stored in the frontend or committed to the repository.

---

### Run Locally

Because the site uses ES modules and `fetch` for `data/wrapped-2026.json`, serve it over HTTP:

```bash
python -m http.server 8080
```

Or with Node:

```bash
npx serve .
```

Then open `http://localhost:8080`.

### Refresh the 2026 Dataset

Requires Node.js (`v18+`) and an authenticated [`gh` CLI](https://cli.github.com/) session:

```bash
node scripts/fetch-2026.mjs
```

This regenerates `data/wrapped-2026.json` locally using GitHub's GraphQL API.

---

<p align="center">
  <sub>Built with plain HTML, CSS, and JavaScript. No frameworks, no build step, no emojis.</sub>
</p>
