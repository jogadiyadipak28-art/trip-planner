import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { DayTotals } from '@/components/planner/DayTotals';
import { SortableStop } from '@/components/planner/SortableStop';
import { TravelLeg } from '@/components/planner/TravelLeg';
import { EmptyState } from '@/components/common/EmptyState';
import { resolvePlace } from '@/store/selectors';
import { useTripStore } from '@/store/tripStore';
import type { Place, TripDay } from '@/types/trip';

interface DayColumnProps {
  day: TripDay;
  days: TripDay[];
  readOnly?: boolean;
}

export function DayColumn({ day, days, readOnly = false }: DayColumnProps) {
  const trip = useTripStore((s) => s.trip);
  const customPlaces = useTripStore((s) => s.customPlaces);
  const displayCurrency = useTripStore((s) => s.displayCurrency);
  const selectedDayId = useTripStore((s) => s.selectedDayId);
  const setSelectedDayId = useTripStore((s) => s.setSelectedDayId);
  const deleteDay = useTripStore((s) => s.deleteDay);
  const renameDay = useTripStore((s) => s.renameDay);
  const setStopTravelModeOverride = useTripStore(
    (s) => s.setStopTravelModeOverride,
  );

  const { setNodeRef, isOver } = useDroppable({
    id: `day-${day.id}`,
    data: { type: 'day', dayId: day.id },
    disabled: readOnly,
  });

  const sortableIds = day.stops.map(
    (stop, index) => `stop-${day.id}-${index}-${stop.placeId}`,
  );

  const resolvedPlaces: Array<Place | undefined> = day.stops.map((stop) =>
    resolvePlace(stop.placeId, customPlaces),
  );
  const knownPlaces = resolvedPlaces.filter(
    (place): place is Place => place !== undefined,
  );

  const selected = selectedDayId === day.id;

  return (
    <article
      className={[
        'flex min-w-[240px] flex-1 flex-col rounded-xl border bg-bg-elevated p-3',
        selected ? 'border-accent ring-1 ring-accent' : 'border-border',
        isOver ? 'bg-bg-muted' : '',
      ].join(' ')}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          {readOnly ? (
            <h3 className="font-display text-base font-semibold">{day.label}</h3>
          ) : (
            <input
              value={day.label}
              onChange={(event) => renameDay(day.id, event.target.value)}
              onFocus={() => setSelectedDayId(day.id)}
              className="w-full rounded-lg border border-transparent bg-transparent px-1 font-display text-base font-semibold hover:border-border focus:border-border"
              aria-label="Day label"
            />
          )}
          <button
            type="button"
            className="text-xs text-accent underline"
            onClick={() => setSelectedDayId(day.id)}
          >
            Show on map
          </button>
        </div>
        {!readOnly && days.length > 1 ? (
          <button
            type="button"
            onClick={() => deleteDay(day.id)}
            className="text-xs text-fg-muted hover:text-danger"
            aria-label={`Delete ${day.label}`}
          >
            Delete
          </button>
        ) : null}
      </div>

      <div
        ref={setNodeRef}
        className="min-h-[120px] flex-1 space-y-1"
        onClick={() => setSelectedDayId(day.id)}
      >
        {day.stops.length === 0 ? (
          <EmptyState
            title="Empty day"
            description="Drag a saved place here, or add from a pin."
          />
        ) : (
          <SortableContext
            items={sortableIds}
            strategy={verticalListSortingStrategy}
          >
            <ul className="space-y-1">
              {day.stops.map((stop, index) => {
                const place = resolvedPlaces[index];
                if (!place) return null;
                const sortableId = sortableIds[index]!;
                return (
                  <li key={sortableId}>
                    {index > 0 && resolvedPlaces[index - 1] ? (
                      <TravelLeg
                        from={resolvedPlaces[index - 1]!}
                        to={place}
                        mode={trip.travelMode}
                        override={stop.travelModeOverride}
                        readOnly={readOnly}
                        onModeChange={(mode) =>
                          setStopTravelModeOverride(day.id, index, mode)
                        }
                      />
                    ) : null}
                    <SortableStop
                      id={sortableId}
                      dayId={day.id}
                      index={index}
                      place={place}
                      days={days}
                      readOnly={readOnly}
                    />
                  </li>
                );
              })}
            </ul>
          </SortableContext>
        )}
      </div>

      <DayTotals
        day={day}
        places={knownPlaces}
        travelMode={trip.travelMode}
        baseCurrency={trip.baseCurrency}
        displayCurrency={displayCurrency}
      />
    </article>
  );
}
