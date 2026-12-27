import { formatMoney } from '@/data/rates';
import { EstimateBadge } from '@/components/common/EstimateBadge';
import type { Place, TripDay } from '@/types/trip';
import { CATEGORY_LABELS } from '@/types/trip';

interface PlacePopoverProps {
  place: Place;
  saved: boolean;
  days: TripDay[];
  readOnly?: boolean;
  onClose: () => void;
  onToggleSave: () => void;
  onAddToDay: (dayId: string) => void;
  onFocusOnMap?: () => void;
}

export function PlacePopover({
  place,
  saved,
  days,
  readOnly = false,
  onClose,
  onToggleSave,
  onAddToDay,
  onFocusOnMap,
}: PlacePopoverProps) {
  return (
    <div
      className="absolute bottom-3 left-3 right-3 z-[500] mx-auto max-w-md rounded-2xl border border-border bg-bg-elevated p-4 shadow-lg sm:left-auto sm:right-3"
      role="dialog"
      aria-label={`${place.name} details`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
            {CATEGORY_LABELS[place.category]}
          </p>
          <h3 className="font-display text-lg font-semibold text-fg">{place.name}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-2 py-1 text-sm text-fg-muted hover:bg-bg-muted hover:text-fg"
          aria-label="Close place details"
        >
          ✕
        </button>
      </div>

      <p className="mt-2 text-sm text-fg-muted">{place.description}</p>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg bg-bg-muted px-2 py-1.5">
          <dt className="text-xs text-fg-muted">Cost</dt>
          <dd className="font-medium">
            {formatMoney(place.costEstimate, place.currency)}{' '}
            <EstimateBadge />
          </dd>
        </div>
        <div className="rounded-lg bg-bg-muted px-2 py-1.5">
          <dt className="text-xs text-fg-muted">Suggested duration</dt>
          <dd className="font-medium">
            {place.durationMin > 0 ? `${place.durationMin} min` : '—'}{' '}
            <EstimateBadge />
          </dd>
        </div>
      </dl>

      {!readOnly ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSave}
            className="rounded-lg border border-border bg-bg px-3 py-1.5 text-sm font-medium hover:bg-bg-muted"
          >
            {saved ? 'Unsave' : 'Save'}
          </button>
          <label className="inline-flex items-center gap-2 text-sm">
            <span className="text-fg-muted">Add to day</span>
            <select
              className="rounded-lg border border-border bg-bg px-2 py-1.5"
              defaultValue=""
              aria-label="Add place to day"
              onChange={(event) => {
                const dayId = event.target.value;
                if (dayId) {
                  onAddToDay(dayId);
                  event.target.value = '';
                }
              }}
            >
              <option value="" disabled>
                Choose day…
              </option>
              {days.map((day) => (
                <option key={day.id} value={day.id}>
                  {day.label}
                </option>
              ))}
            </select>
          </label>
          {onFocusOnMap ? (
            <button
              type="button"
              onClick={onFocusOnMap}
              className="rounded-lg px-2 py-1.5 text-sm text-accent underline"
            >
              Focus on map
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
