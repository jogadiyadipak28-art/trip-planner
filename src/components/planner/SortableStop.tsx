import { useRef, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { formatMoney } from '@/data/rates';
import type { Place, TripDay } from '@/types/trip';
import { CATEGORY_COLORS, CATEGORY_LABELS } from '@/types/trip';
import { useTripStore } from '@/store/tripStore';

interface SortableStopProps {
  id: string;
  dayId: string;
  index: number;
  place: Place;
  days: TripDay[];
  readOnly?: boolean;
}

export function SortableStop({
  id,
  dayId,
  index,
  place,
  days,
  readOnly = false,
}: SortableStopProps) {
  const setSelectedPlaceId = useTripStore((s) => s.setSelectedPlaceId);
  const removeStop = useTripStore((s) => s.removeStop);
  const moveStop = useTripStore((s) => s.moveStop);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id,
    data: { type: 'stop', dayId, index, placeId: place.id },
    disabled: readOnly,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const color = CATEGORY_COLORS[place.category];
  const costLabel =
    place.costEstimate === 0
      ? 'Free'
      : formatMoney(place.costEstimate, place.currency);
  const durationLabel =
    place.durationMin > 0 ? `${place.durationMin} min` : null;

  // Close menu on outside click
  const handleMenuBlur = (e: React.FocusEvent) => {
    if (!menuRef.current?.contains(e.relatedTarget as Node)) {
      setMenuOpen(false);
    }
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="group relative flex items-stretch gap-0 rounded-xl border border-border bg-bg-elevated shadow-sm"
      data-testid="stop-card"
    >
      {/* Drag handle — left strip */}
      {!readOnly ? (
        <button
          type="button"
          className={[
            'flex w-7 shrink-0 cursor-grab items-center justify-center rounded-l-xl',
            'text-fg-muted/40 hover:text-fg-muted hover:bg-bg-muted',
            'active:cursor-grabbing touch-none',
            'transition-colors',
          ].join(' ')}
          aria-label={`Drag to reorder ${place.name}`}
          data-testid="drag-handle"
          {...listeners}
          {...attributes}
        >
          {/* Grip dots */}
          <svg viewBox="0 0 8 16" className="h-4 w-2" fill="currentColor" aria-hidden>
            <circle cx="2" cy="3" r="1.2" /><circle cx="6" cy="3" r="1.2" />
            <circle cx="2" cy="8" r="1.2" /><circle cx="6" cy="8" r="1.2" />
            <circle cx="2" cy="13" r="1.2" /><circle cx="6" cy="13" r="1.2" />
          </svg>
        </button>
      ) : (
        <span className="flex w-7 shrink-0 items-center justify-center text-xs font-semibold text-fg-muted">
          {index + 1}
        </span>
      )}

      {/* Main content */}
      <button
        type="button"
        className="min-w-0 flex-1 py-2.5 pr-1 text-left"
        onClick={() => setSelectedPlaceId(place.id)}
      >
        {/* Category + name row */}
        <div className="flex items-center gap-1.5 pr-2">
          <span
            className="mt-px h-2 w-2 shrink-0 rounded-full"
            style={{ background: color }}
            aria-hidden
          />
          <span
            className="line-clamp-2 text-sm font-semibold leading-snug text-fg"
            title={place.name}
          >
            {place.name}
          </span>
        </div>

        {/* Meta row */}
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 pl-3.5 text-xs text-fg-muted">
          <span
            className="rounded-full px-1.5 py-0.5 text-[10px] font-medium"
            style={{ background: `${color}22`, color }}
          >
            {CATEGORY_LABELS[place.category]}
          </span>
          {durationLabel && <span>{durationLabel}</span>}
          <span className="font-medium text-fg/80">{costLabel}</span>
        </div>
      </button>

      {/* Overflow menu — only in edit mode */}
      {!readOnly && (
        <div
          ref={menuRef}
          className="relative flex items-start pt-2 pr-2"
          onBlur={handleMenuBlur}
        >
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className={[
              'flex h-7 w-7 items-center justify-center rounded-lg text-fg-muted',
              'hover:bg-bg-muted hover:text-fg transition-colors',
              menuOpen ? 'bg-bg-muted text-fg' : '',
            ].join(' ')}
            aria-label={`Actions for ${place.name}`}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
              <circle cx="12" cy="5" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="12" cy="19" r="1.5" />
            </svg>
          </button>

          {menuOpen && (
            <div
              role="menu"
              className={[
                'absolute right-0 top-9 z-50 min-w-[160px]',
                'rounded-xl border border-border bg-bg-elevated shadow-lg',
                'py-1 text-sm',
              ].join(' ')}
            >
              {/* Show on map */}
              <button
                role="menuitem"
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-bg-muted"
                onClick={() => { setSelectedPlaceId(place.id); setMenuOpen(false); }}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-fg-muted" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
                  <path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7z" />
                  <circle cx="12" cy="9" r="2.5" />
                </svg>
                Show on map
              </button>

              {/* Move to day submenu */}
              {days.filter((d) => d.id !== dayId).length > 0 && (
                <>
                  <div className="my-1 h-px bg-border" />
                  <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
                    Move to day
                  </p>
                  {days
                    .filter((d) => d.id !== dayId)
                    .map((day) => (
                      <button
                        key={day.id}
                        role="menuitem"
                        type="button"
                        className="flex w-full items-center px-3 py-2 text-left hover:bg-bg-muted"
                        onClick={() => {
                          moveStop(dayId, index, day.id, day.stops.length);
                          setMenuOpen(false);
                        }}
                      >
                        {day.label}
                      </button>
                    ))}
                </>
              )}

              {/* Remove */}
              <div className="my-1 h-px bg-border" />
              <button
                role="menuitem"
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-danger hover:bg-danger/5"
                onClick={() => { removeStop(dayId, index); setMenuOpen(false); }}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
                  <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                </svg>
                Remove stop
              </button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
