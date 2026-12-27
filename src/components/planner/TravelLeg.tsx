import { useRef, useState } from 'react';
import { estimateTravel, formatDistanceKm, formatDurationMin } from '@/lib/geo';
import type { Place, TravelMode } from '@/types/trip';
import { TRAVEL_MODES } from '@/types/trip';

interface TravelLegProps {
  from: Place;
  to: Place;
  mode: TravelMode;
  override?: TravelMode;
  onModeChange?: (mode: TravelMode | undefined) => void;
  readOnly?: boolean;
}

const MODE_ICON: Record<TravelMode, string> = {
  walk: '🚶',
  transit: '🚌',
  drive: '🚗',
};

const MODE_LABEL: Record<TravelMode, string> = {
  walk: 'Walk',
  transit: 'Transit',
  drive: 'Drive',
};

export function TravelLeg({
  from,
  to,
  mode,
  override,
  onModeChange,
  readOnly = false,
}: TravelLegProps) {
  const effective = override ?? mode;
  const est = estimateTravel(from, to, effective);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  const label = `${MODE_ICON[effective]} ${formatDurationMin(est.durationMin)} · ${formatDistanceKm(est.distanceKm)}`;

  return (
    <div
      className="relative my-1 flex items-center gap-2 pl-3.5"
      data-testid="travel-leg"
    >
      {/* Vertical connector line */}
      <div className="absolute left-[22px] top-0 h-full w-px bg-border/60" aria-hidden />

      {readOnly ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-bg px-2.5 py-0.5 text-xs text-fg-muted">
          {label}
        </span>
      ) : (
        <>
          {/* Clicking the chip opens the mode picker */}
          <button
            ref={btnRef}
            type="button"
            onClick={() => setPopoverOpen((o) => !o)}
            className={[
              'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs transition-colors',
              override
                ? 'border-accent/50 bg-accent/10 text-accent'
                : 'border-border bg-bg text-fg-muted hover:border-accent/40 hover:text-fg',
            ].join(' ')}
            aria-label={`Travel leg: ${label}. Click to change mode.`}
            aria-expanded={popoverOpen}
            aria-haspopup="dialog"
          >
            {label}
            <svg viewBox="0 0 24 24" className="ml-0.5 h-2.5 w-2.5 opacity-50" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {/* Mode picker popover */}
          {popoverOpen && (
            <div
              role="dialog"
              aria-label="Change travel mode for this leg"
              className="absolute left-3.5 top-full z-50 mt-1 rounded-xl border border-border bg-bg-elevated p-2 shadow-lg"
            >
              <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
                Mode for this leg
              </p>
              <div className="flex flex-col gap-0.5">
                {/* Default option */}
                <button
                  type="button"
                  onClick={() => { onModeChange?.(undefined); setPopoverOpen(false); }}
                  className={[
                    'flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors',
                    !override
                      ? 'bg-accent text-accent-fg'
                      : 'hover:bg-bg-muted text-fg-muted',
                  ].join(' ')}
                >
                  <span>Default ({MODE_LABEL[mode]})</span>
                </button>
                {TRAVEL_MODES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => { onModeChange?.(m); setPopoverOpen(false); }}
                    className={[
                      'flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors',
                      override === m
                        ? 'bg-accent text-accent-fg'
                        : 'hover:bg-bg-muted text-fg',
                    ].join(' ')}
                  >
                    {MODE_ICON[m]} {MODE_LABEL[m]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPopoverOpen(false)}
                className="mt-1 w-full rounded-lg px-2 py-1 text-xs text-fg-muted hover:bg-bg-muted"
              >
                Close
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
