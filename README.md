# ✈ Trip Planner

A production-quality multi-day trip planner built with React, TypeScript, and Tailwind CSS. Plan trips visually with an interactive map, drag-and-drop itinerary, budget tracking, and a packing checklist — all in one place.

> **All costs, travel times, and distances are estimates only. No live data, no booking, no routing API.**

---

## Features

| # | Feature | Status |
|---|---------|--------|
| 1 | Interactive Leaflet map with mock places, category pins, and clustering | ✅ |
| 2 | Place detail popover, saved-places list, category filter chips | ✅ |
| 3 | Day-by-day planner with drag-and-drop (tray → day, within day, cross-day) | ✅ |
| 4 | Estimated travel time between stops (haversine × 1.3 detour factor) | ✅ |
| 5 | Budget tracker — categories, multi-currency (mock rates), bar + donut charts | ✅ |
| 6 | Packing checklist — nested tree, templates, collapse, progress bars | ✅ |
| 7 | Read-only share view via `/#/share/<lz-compressed-json>` | ✅ |
| 8 | Print-friendly itinerary with per-day stops, travel legs, and costs | ✅ |
| 9 | JSON and ICS (calendar) export and import with Zod validation | ✅ |
| 10 | Responsive layout (desktop 3-pane / mobile bottom tabs), dark/light/system theme | ✅ |
| 11 | Sample trip loader, empty states, keyboard accessibility, CI pipeline | ✅ |

---

## Screenshots

> _Load the sample trip (click **Sample trip** in the header) to see all features in action._

---

## Tech Stack

| Layer | Library |
|-------|---------|
| Framework | Vite + React 19 + TypeScript (strict) |
| Styling | Tailwind CSS v4 with CSS-variable theme tokens |
| Map | Leaflet + react-leaflet + leaflet.markercluster (OpenStreetMap, no API key) |
| Drag & Drop | @dnd-kit/core + @dnd-kit/sortable |
| State | Zustand 5 with `persist` middleware (localStorage) |
| Charts | Recharts 3 |
| Routing | React Router v7 with `HashRouter` |
| Validation | Zod 4 |
| Compression | lz-string (share URLs) |
| Unit tests | Vitest 5 |
| E2E tests | Playwright |
| CI | GitHub Actions |

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run unit tests
npm run test

# Type-check
npm run typecheck

# Lint
npm run lint

# Production build
npm run build

# Preview production build
npm run preview

# Run all CI checks
npm run ci
```

---

## Architecture Notes

```
src/
  types/trip.ts        — All TypeScript interfaces and constants
  data/
    places.json        — 50+ mock places (Lisbon + Porto)
    places.ts          — Typed exports + lookup map
    rates.ts           — Mock FX rates (USD pivot) + formatMoney
    checklistTemplates.ts — Beach, City break, Hiking, Business templates
  store/
    tripStore.ts       — Zustand store with full trip CRUD + persist
    themeStore.ts      — Theme mode (light/dark/system) with persist
    selectors.ts       — Derived selectors (place lookup, saved places)
  lib/
    geo.ts             — haversine, estimateTravel, formatters
    budget.ts          — summarizeBudget (planned + actual by category)
    checklist.ts       — Pure tree operations (indent, outdent, cascade)
    createTrip.ts      — Factory functions for empty trip/day
    exportImport.ts    — JSON export/import with Zod validation
    ics.ts             — ICS generation + parser (RFC 5545)
    share.ts           — lz-string encode/decode + Zod SharePayload
    schema.ts          — Zod schemas for all data types
    id.ts              — createId (crypto.randomUUID fallback)
  components/
    map/               — TripMap, MarkerClusterLayer, PlacePopover,
                         DayRoutePolyline, SavedPlacesList, categoryIcon
    planner/           — DayPlanner, DayColumn, SortableStop,
                         TravelLeg, DayTotals
    budget/            — BudgetPanel (charts, expenses, progress)
    checklist/         — ChecklistPanel (recursive tree, templates)
    common/            — AppShell, EmptyState, EstimateBadge,
                         ThemeToggle, ExportImportPanel
  routes/
    PlannerPage.tsx    — 3-pane desktop / bottom-tab mobile layout
    SharePage.tsx      — Decode + validate + read-only itinerary
    PrintPage.tsx      — Print-optimised single-column layout
  styles/
    theme.css          — CSS variable tokens, Tailwind import, dark variant
    print.css          — @media print overrides
tests/
  unit/                — Vitest tests (geo, budget, checklist, currency,
                         schema, ICS, export/import, share)
```

### State design

- **Single Zustand store** (`tripStore`) persists the full `Trip` object plus `customPlaces` (from ICS import) to `localStorage`.
- **Display currency** is UI state only — amounts are always stored in the trip's `baseCurrency` and converted for display using mock rates.
- **Share URL** contains only the trip + its referenced places, compressed with lz-string and validated with Zod on decode.

### Map design

- Pins use `L.divIcon` with inline SVG (avoids the Leaflet default-icon bundler bug).
- `MarkerClusterGroup` from leaflet.markercluster handles clustering.
- `zoomToShowLayer` is called when navigating to a stop inside a cluster.
- Dark mode applies a CSS filter (`invert + hue-rotate`) to OSM tiles.

### Mock data disclaimer

All 50 places in `data/places.json` are real locations but with **estimated** costs and durations. Exchange rates in `data/rates.ts` are static and not live. Travel times use a straight-line haversine distance × 1.3 detour factor divided by an assumed speed — not real routing.

---

## Roadmap

- [ ] Real routing via OSRM (open-source, free)
- [ ] Collaborative editing via Y.js / CRDT
- [ ] Offline PWA with service worker
- [ ] Image uploads per place
- [ ] Multi-trip management
- [ ] Playwright E2E: share-link read-only flow, JSON round-trip

---

## Demo Script (2–3 min)

1. **Empty state** — Open the app. Show empty saved-places tray and empty planner.
2. **Map & clustering** — Zoom out to see clusters. Click a cluster to expand. Click a pin to open the popover. Save a place.
3. **Load sample trip** — Click **Sample trip** to seed a 3-day Portugal itinerary.
4. **Drag into days** — Drag a saved place into Day 1. Reorder stops. Observe travel-time chips updating.
5. **Budget** — Open Budget tab. Change display currency to USD. Add a manual expense in GBP. Watch the progress bar.
6. **Checklist** — Open Checklist tab. Merge the "City break" template. Toggle items. Show progress bars and indeterminate state.
7. **Dark mode** — Click the theme toggle. The map tiles invert.
8. **Mobile width** — Resize to 375 px. Show bottom tab bar.
9. **Export JSON** — Export → Download JSON. Open the file to show the schema.
10. **Export ICS** — Download ICS. Import into a calendar app to show events per day.
11. **Share link** — Generate share link. Open it in a new tab. Show read-only view — no drag handles, no edit controls.
12. **Print preview** — Click Print. Show single-column, light-mode, map hidden.
