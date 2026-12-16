# Bay Area High School Explorer

Interactive map and ranking of 610+ high schools across nine San Francisco Bay Area counties, built with official California Department of Education (CDE) data.

![Bay Area High School Explorer](pics/screenshot.png)

**Data snapshot:** December 2026 · **Not** an official CDE ranking

## Features

- **Interactive map** — browse all schools on a Leaflet map with color-coded score markers and clustering
- **School rankings** — 183 comparable public/charter schools ranked across five categories
- **City & county rankings** — aggregated area rankings by average school performance
- **District boundaries** — Census-based school district polygons shown when filtering by county or city
- **School detail panels** — per-school profiles with historical trends, category breakdowns, and source links
- **Filters** — county, city, school type, program, metric range, and custom category weights
- **Export** — download filtered results as CSV

## Quick start

**Prerequisites:** Node.js 20+ and npm.

**1. Install dependencies and build:**

```bash
npm ci
npm run build
```

> **WSL2 note:** If `npm ci` fails with symlink errors, use `npm ci --no-bin-links` instead.

**2. Serve the site:**

```bash
python3 -m http.server 8080 --directory dist
```

**3. Open** http://localhost:8080 in your browser.

That's it — no API keys, no database, no backend server required. The app loads a static JSON snapshot and renders entirely in the browser.

### Development mode

For live reload while editing:

```bash
npm run dev
```

Opens at http://localhost:5173 with hot module replacement.

### Docker

```bash
docker build -t bay-area-schools .
docker run --rm -p 8080:80 bay-area-schools
```

### Tests

```bash
npm test
```

## How the data works

```
CDE official releases ──► Python ETL pipeline ──► JSON / CSV / GeoJSON ──► Vite + React ──► Leaflet map
                              ▲
                       ranking.yaml (weights & policy)
```

### Data pipeline (Python)

| File | What it does |
|---|---|
| `pipeline/sources.py` | Defines official CDE source URLs and releases |
| `pipeline/download.py` | Downloads original CDE files into a local cache |
| `pipeline/build_data.py` | Joins data by 14-digit CDS code, computes metrics, percentiles, and ranks |
| `pipeline/boundaries.py` | Builds county boundary polygons from US Census shapefiles |
| `pipeline/districts.py` | Builds school district boundary polygons from US Census shapefiles |

### Generated data (committed in `public/data/`)

| File | What it contains |
|---|---|
| `schools.json` | All 610 school profiles with metrics, ranks, history, and source checksums |
| `rankings.csv` | Flat ranking table for external analysis (Excel, Sheets, etc.) |
| `counties.geojson` | Nine county boundary polygons (map background layer) |
| `districts.geojson` | 94 school district boundary polygons |
| `schools.geojson` | School point locations |
| `validation.json` | Data coverage counts |

### Configuration

| File | What it controls |
|---|---|
| `config/ranking.yaml` | Category weights, metric definitions, year labels, and score directions |

### Frontend (TypeScript + React)

All source code is in `src/`. The app is a static single-page application — no server-side logic.

## School coverage

| Type | Count | Ranked? |
|---|---|---|
| Public | 320 | Yes, if in comparable cohort |
| Charter | 72 | Yes, if in comparable cohort |
| Private | 218 | No — public accountability data not available |

**Comparable cohort:** 197 traditional, non-virtual public/charter schools offering grades 9–12 (excludes alternative/DASS programs). Of those, **183 have complete data** across all five scoring categories and receive an overall rank. The remaining 14 are missing one or more required metrics (typically science scores or college/career data).

All 610 schools are searchable and visible on the map regardless of ranking status.

## Ranking methodology

Five categories, weighted by default:

| Category | Weight | Metrics |
|---|---|---|
| Academics | 30% | Math proficiency, English proficiency, science points |
| College & career readiness | 25% | College/career prepared rate, college enrollment within 12 months |
| Discipline & attendance | 20% | Chronic absenteeism, 3-year drug/alcohol suspensions, 3-year violent suspensions |
| Graduation | 15% | Four-year graduation rate |
| Teachers & resources | 10% | Credentialed teacher ratio, student-teacher ratio |

Each metric is converted to a 0–100 peer percentile among eligible schools. Category scores are weighted averages of their metric percentiles. The overall score requires all five categories. Users can customize weights in the app.

### Important caveats

- Suspension rates measure **reported disciplinary actions**, not actual safety or drug use prevalence.
- Academic scores are grade 11 proficiency tests, not individual student growth.
- These rankings reflect this model only — they are **not** official CDE rankings.
- Full methodology and source links are available in the app's Methodology tab.

## Rebuilding data from CDE sources

This is only needed if you want to refresh the data from original CDE releases. Most users can skip this.

**Prerequisites:** Python 3.11+

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

python pipeline/download.py --cache .cache
python pipeline/build_data.py --cache .cache
python pipeline/boundaries.py --cache .cache/counties.zip
python pipeline/districts.py --cache .cache

npm test
npm run build
```

This regenerates everything in `public/data/`. Original CDE files are not included in the repo — the pipeline downloads them. Source URLs, file sizes, and SHA-256 checksums are recorded in `schools.json` for reproducibility.

## Map and boundaries

- Street tiles: [OpenStreetMap](https://www.openstreetmap.org/) public raster tiles (requires internet)
- School locations: official CDE directory coordinates (not attendance boundaries)
- District boundaries: [US Census 2024 Cartographic Boundary shapefiles](https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html)
- County boundaries: US Census TIGER/Line county polygons
