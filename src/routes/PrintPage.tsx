import { Link } from 'react-router-dom';
import { formatMoney, convertCurrency } from '@/data/rates';
import { estimateTravel, formatDurationMin, formatDistanceKm } from '@/lib/geo';
import { resolvePlace } from '@/store/selectors';
import { useTripStore } from '@/store/tripStore';
import { CATEGORY_COLORS, CATEGORY_LABELS, CATEGORIES } from '@/types/trip';
import type { ChecklistNode } from '@/types/trip';
import '@/styles/theme.css';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(isoDate: string, offsetDays: number): string {
  const d = new Date(`${isoDate}T12:00:00`);
  d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

// ─── Main component ───────────────────────────────────────────────────────────

export function PrintPage() {
  const trip = useTripStore((s) => s.trip);
  const customPlaces = useTripStore((s) => s.customPlaces);

  const totalStops = trip.days.reduce((n, d) => n + d.stops.length, 0);
  const totalBudget = formatMoney(trip.budget.total, trip.baseCurrency);

  return (
    <>
      {/* ── Inject print + page styles directly into the document ── */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --accent: #0f6b5c;
          --fg: #111827;
          --fg-muted: #4b5563;
          --border: #e5e7eb;
          --bg: #ffffff;
          --bg-muted: #f9fafb;
        }

        html, body {
          font-family: 'Inter', system-ui, sans-serif;
          font-size: 14px;
          color: var(--fg);
          background: var(--bg);
          line-height: 1.5;
        }

        /* Screen-only controls bar */
        .screen-only {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          padding: 12px 24px;
          border-bottom: 1px solid var(--border);
          background: var(--bg);
          position: sticky;
          top: 0;
          z-index: 10;
        }

        .btn-back {
          color: var(--accent);
          text-decoration: underline;
          font-size: 13px;
          background: none;
          border: none;
          cursor: pointer;
          font-family: inherit;
        }

        .btn-print {
          background: var(--accent);
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 7px 16px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
        }

        .hint {
          font-size: 12px;
          color: var(--fg-muted);
        }

        /* Document */
        .document {
          max-width: 760px;
          margin: 0 auto;
          padding: 32px 24px 64px;
        }

        /* Cover */
        .cover { border-bottom: 2px solid var(--accent); padding-bottom: 20px; margin-bottom: 28px; }
        .cover h1 { font-size: 26px; font-weight: 700; color: var(--fg); }
        .cover .meta { margin-top: 6px; font-size: 13px; color: var(--fg-muted); }
        .cover .disclaimer { margin-top: 6px; font-size: 11px; color: #9ca3af; font-style: italic; }

        /* Day block */
        .day-block {
          margin-bottom: 32px;
          break-inside: avoid;
          page-break-inside: avoid;
        }

        .day-header {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          border-bottom: 1px solid var(--border);
          padding-bottom: 8px;
          margin-bottom: 14px;
        }

        .day-title { font-size: 17px; font-weight: 700; }
        .day-date  { font-size: 12px; color: var(--fg-muted); }
        .day-meta  { font-size: 11px; color: #9ca3af; }

        /* Stop */
        .stop-item {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          padding: 10px 12px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--bg-muted);
          margin-bottom: 6px;
          break-inside: avoid;
          page-break-inside: avoid;
        }

        .stop-num {
          flex-shrink: 0;
          width: 24px;
          text-align: center;
          font-weight: 700;
          font-size: 13px;
          color: var(--fg-muted);
          padding-top: 1px;
        }

        .stop-dot {
          flex-shrink: 0;
          width: 10px;
          height: 10px;
          border-radius: 50%;
          margin-top: 5px;
        }

        .stop-body { flex: 1; min-width: 0; }

        .stop-name {
          font-size: 14px;
          font-weight: 600;
          color: var(--fg);
          margin-bottom: 2px;
        }

        .stop-category {
          display: inline-block;
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border-radius: 999px;
          padding: 1px 6px;
          margin-right: 6px;
          color: #fff;
        }

        .stop-desc {
          font-size: 12px;
          color: var(--fg-muted);
          margin-top: 3px;
          line-height: 1.4;
        }

        .stop-meta {
          font-size: 11px;
          color: #9ca3af;
          margin-top: 4px;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .stop-cost { font-weight: 600; color: var(--fg-muted); }

        /* Travel leg */
        .leg {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 4px 0 4px 36px;
          font-size: 11px;
          color: #9ca3af;
          margin-bottom: 4px;
        }

        .leg-line {
          width: 1px;
          height: 20px;
          background: var(--border);
          flex-shrink: 0;
        }

        .leg-chip {
          border: 1px solid var(--border);
          border-radius: 999px;
          padding: 2px 8px;
          background: #fff;
        }

        /* Budget */
        .budget-section { margin-top: 28px; break-inside: avoid; page-break-inside: avoid; }
        .section-title { font-size: 15px; font-weight: 700; border-bottom: 1px solid var(--border); padding-bottom: 6px; margin-bottom: 12px; }

        .budget-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          margin-bottom: 12px;
        }

        .budget-card {
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 10px 12px;
          background: var(--bg-muted);
        }

        .budget-card-label { font-size: 11px; color: var(--fg-muted); text-transform: uppercase; letter-spacing: 0.05em; }
        .budget-card-value { font-size: 18px; font-weight: 700; margin-top: 2px; }

        .budget-table { width: 100%; border-collapse: collapse; font-size: 13px; }
        .budget-table th, .budget-table td { padding: 6px 8px; text-align: left; border-bottom: 1px solid var(--border); }
        .budget-table th { font-weight: 600; color: var(--fg-muted); font-size: 11px; text-transform: uppercase; }
        .budget-table tr:last-child td { border-bottom: none; font-weight: 700; }

        /* Checklist */
        .checklist-section { margin-top: 28px; break-inside: avoid; }
        .checklist-item { display: flex; align-items: flex-start; gap: 8px; padding: 3px 0; font-size: 13px; }
        .checklist-box { flex-shrink: 0; width: 14px; height: 14px; border: 1.5px solid var(--border); border-radius: 3px; display: flex; align-items: center; justify-content: center; font-size: 10px; margin-top: 1px; }
        .checklist-done { color: var(--fg-muted); text-decoration: line-through; }

        /* Footer */
        .doc-footer { margin-top: 40px; border-top: 1px solid var(--border); padding-top: 12px; font-size: 11px; color: #9ca3af; }

        /* Print media */
        @media print {
          @page { margin: 15mm; size: A4; }
          html, body { font-size: 12px; }
          .screen-only { display: none !important; }
          .document { padding: 0; max-width: 100%; }
          .day-block, .stop-item, .budget-section, .checklist-section { break-inside: avoid; }
        }
      `}</style>

      {/* ── Screen-only controls ── */}
      <div className="screen-only">
        <Link to="/" className="btn-back">← Back to planner</Link>
        <button
          type="button"
          className="btn-print"
          onClick={() => window.print()}
        >
          🖨 Save as PDF / Print
        </button>
        <span className="hint">
          In the print dialog → Destination: "Save as PDF" → Save
        </span>
      </div>

      {/* ── Printable document ── */}
      <div className="document">

        {/* Cover */}
        <div className="cover">
          <h1>{trip.name}</h1>
          <p className="meta">
            {formatDate(trip.startDate, 0)} · {trip.days.length} day{trip.days.length !== 1 ? 's' : ''} ·
            {' '}{totalStops} stops · Budget: {totalBudget} · Mode: {trip.travelMode}
          </p>
          <p className="disclaimer">
            All times, distances and costs are estimates only. No live pricing or booking data.
          </p>
        </div>

        {/* Days */}
        {trip.days.map((day, dayIndex) => {
          const resolvedStops = day.stops
            .map((s) => resolvePlace(s.placeId, customPlaces))
            .filter(Boolean);

          const dayDurationMin = resolvedStops.reduce((n, p) => n + (p?.durationMin ?? 0), 0);
          let travelMin = 0;
          for (let i = 0; i < resolvedStops.length - 1; i++) {
            const a = resolvedStops[i]; const b = resolvedStops[i + 1];
            if (a && b) {
              const mode = day.stops[i + 1]?.travelModeOverride ?? trip.travelMode;
              travelMin += estimateTravel(a, b, mode).durationMin;
            }
          }

          const dayCost = resolvedStops.reduce((n, p) => {
            if (!p) return n;
            return n + convertCurrency(p.costEstimate, p.currency, trip.baseCurrency);
          }, 0);

          return (
            <div key={day.id} className="day-block">
              <div className="day-header">
                <div>
                  <div className="day-title">{day.label}</div>
                  <div className="day-date">{formatDate(trip.startDate, dayIndex)}</div>
                </div>
                <div className="day-meta">
                  {resolvedStops.length} stop{resolvedStops.length !== 1 ? 's' : ''} ·
                  {' '}~{formatDurationMin(dayDurationMin + travelMin)} ·
                  {' '}{formatMoney(dayCost, trip.baseCurrency)} (est.)
                </div>
              </div>

              {day.stops.length === 0 ? (
                <p style={{ color: '#9ca3af', fontStyle: 'italic', fontSize: 13 }}>No stops planned.</p>
              ) : (
                day.stops.map((stop, i) => {
                  const place = resolvePlace(stop.placeId, customPlaces);
                  if (!place) return null;

                  const prevPlace = i > 0
                    ? resolvePlace(day.stops[i - 1]!.placeId, customPlaces)
                    : null;

                  const mode = stop.travelModeOverride ?? trip.travelMode;
                  const leg = prevPlace ? estimateTravel(prevPlace, place, mode) : null;

                  const color = CATEGORY_COLORS[place.category];
                  const costLabel = place.costEstimate === 0
                    ? 'Free'
                    : formatMoney(place.costEstimate, place.currency);

                  return (
                    <div key={`${day.id}-${i}`}>
                      {/* Travel leg connector */}
                      {leg && (
                        <div className="leg">
                          <div className="leg-line" />
                          <span className="leg-chip">
                            {mode === 'walk' ? '🚶' : mode === 'transit' ? '🚌' : '🚗'}
                            {' '}{formatDurationMin(leg.durationMin)} · {formatDistanceKm(leg.distanceKm)} (est.)
                          </span>
                        </div>
                      )}

                      {/* Stop card */}
                      <div className="stop-item">
                        <div className="stop-num">{i + 1}</div>
                        <div
                          className="stop-dot"
                          style={{ background: color }}
                        />
                        <div className="stop-body">
                          <div className="stop-name">{place.name}</div>
                          <span
                            className="stop-category"
                            style={{ background: color }}
                          >
                            {CATEGORY_LABELS[place.category]}
                          </span>
                          {place.description && (
                            <p className="stop-desc">{place.description}</p>
                          )}
                          <div className="stop-meta">
                            {place.durationMin > 0 && (
                              <span>⏱ ~{place.durationMin} min</span>
                            )}
                            <span className="stop-cost">💰 {costLabel}</span>
                            {place.lat !== 0 && (
                              <span>📍 {place.lat.toFixed(4)}, {place.lng.toFixed(4)}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          );
        })}

        {/* Budget summary */}
        <div className="budget-section">
          <div className="section-title">Budget Summary</div>

          <div className="budget-grid">
            <div className="budget-card">
              <div className="budget-card-label">Total budget</div>
              <div className="budget-card-value">{formatMoney(trip.budget.total, trip.baseCurrency)}</div>
            </div>
            <div className="budget-card">
              <div className="budget-card-label">Currency</div>
              <div className="budget-card-value">{trip.baseCurrency}</div>
            </div>
          </div>

          {Object.keys(trip.budget.perCategory).length > 0 && (
            <table className="budget-table">
              <thead>
                <tr><th>Category</th><th style={{ textAlign: 'right' }}>Budget</th></tr>
              </thead>
              <tbody>
                {CATEGORIES.filter((c) => trip.budget.perCategory[c]).map((cat) => (
                  <tr key={cat}>
                    <td style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: CATEGORY_COLORS[cat], display: 'inline-block' }} />
                      {CATEGORY_LABELS[cat]}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {formatMoney(trip.budget.perCategory[cat] ?? 0, trip.baseCurrency)}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td>Total</td>
                  <td style={{ textAlign: 'right' }}>{formatMoney(trip.budget.total, trip.baseCurrency)}</td>
                </tr>
              </tbody>
            </table>
          )}

          {trip.expenses.length > 0 && (
            <>
              <p style={{ marginTop: 12, fontWeight: 600, fontSize: 13 }}>Expenses logged</p>
              <table className="budget-table" style={{ marginTop: 6 }}>
                <thead><tr><th>Note</th><th>Category</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
                <tbody>
                  {trip.expenses.map((exp) => (
                    <tr key={exp.id}>
                      <td>{exp.note}</td>
                      <td>{CATEGORY_LABELS[exp.category]}</td>
                      <td style={{ textAlign: 'right' }}>{formatMoney(exp.amount, exp.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>

        {/* Checklist */}
        {trip.checklist.length > 0 && (
          <div className="checklist-section">
            <div className="section-title">Packing Checklist</div>
            <ChecklistPrint nodes={trip.checklist} depth={0} />
          </div>
        )}

        <div className="doc-footer">
          Generated by Trip Planner · All costs and times are estimates · No real booking data
        </div>
      </div>
    </>
  );
}

function ChecklistPrint({
  nodes,
  depth,
}: {
  nodes: ChecklistNode[];
  depth: number;
}) {
  return (
    <div style={{ paddingLeft: depth * 20 }}>
      {nodes.map((node) => (
        <div key={node.id}>
          <div className="checklist-item">
            <div className="checklist-box">{node.done ? '✓' : ''}</div>
            <span className={node.done ? 'checklist-done' : ''}>{node.text}</span>
          </div>
          {node.children.length > 0 && (
            <ChecklistPrint nodes={node.children} depth={depth + 1} />
          )}
        </div>
      ))}
    </div>
  );
}
