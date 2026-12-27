import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useState, type ReactNode } from 'react';
import { DayColumn } from '@/components/planner/DayColumn';
import { SavedPlacesList } from '@/components/map/SavedPlacesList';
import { useTripStore } from '@/store/tripStore';
import { TRAVEL_MODES, type TravelMode } from '@/types/trip';
import { getPlace } from '@/data/places';

interface DayPlannerProps {
  readOnly?: boolean;
  showTray?: boolean;
  /** Optional layout render-prop so parent can keep Saved tray inside the same DndContext. */
  renderLayout?: (parts: {
    planner: ReactNode;
    dndWrapped: (node: ReactNode) => ReactNode;
  }) => ReactNode;
}

export function DayPlanner({
  readOnly = false,
  showTray = true,
  renderLayout,
}: DayPlannerProps) {
  const trip = useTripStore((s) => s.trip);
  const addDay = useTripStore((s) => s.addDay);
  const addStopToDay = useTripStore((s) => s.addStopToDay);
  const moveStop = useTripStore((s) => s.moveStop);
  const setTravelMode = useTripStore((s) => s.setTravelMode);
  const updateTripMeta = useTripStore((s) => s.updateTripMeta);

  const [activeLabel, setActiveLabel] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const findStopLocation = (
    sortableId: string,
  ): { dayId: string; index: number } | null => {
    for (const day of trip.days) {
      for (let index = 0; index < day.stops.length; index += 1) {
        const stop = day.stops[index]!;
        const id = `stop-${day.id}-${index}-${stop.placeId}`;
        if (id === sortableId) return { dayId: day.id, index };
      }
    }
    return null;
  };

  const resolveDropTarget = (
    overId: string,
    overData: Record<string, unknown> | undefined,
  ): { dayId: string; index: number } | null => {
    if (overData?.type === 'day' && typeof overData.dayId === 'string') {
      const day = trip.days.find((d) => d.id === overData.dayId);
      return { dayId: overData.dayId, index: day?.stops.length ?? 0 };
    }

    if (overData?.type === 'stop' && typeof overData.dayId === 'string') {
      return {
        dayId: overData.dayId,
        index: typeof overData.index === 'number' ? overData.index : 0,
      };
    }

    return findStopLocation(overId);
  };

  const onDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current;
    if (data?.type === 'tray' && typeof data.placeId === 'string') {
      setActiveLabel(getPlace(data.placeId)?.name ?? data.placeId);
      return;
    }
    if (data?.type === 'stop' && typeof data.placeId === 'string') {
      setActiveLabel(getPlace(data.placeId)?.name ?? data.placeId);
    }
  };

  const onDragEnd = (event: DragEndEvent) => {
    setActiveLabel(null);
    if (readOnly) return;

    const { active, over } = event;
    if (!over) return;

    const activeData = active.data.current as
      | Record<string, unknown>
      | undefined;
    const overData = over.data.current as Record<string, unknown> | undefined;
    const target = resolveDropTarget(String(over.id), overData);
    if (!target) return;

    if (activeData?.type === 'tray' && typeof activeData.placeId === 'string') {
      addStopToDay(target.dayId, activeData.placeId, target.index);
      return;
    }

    if (activeData?.type === 'stop') {
      const fromDayId =
        typeof activeData.dayId === 'string' ? activeData.dayId : null;
      const fromIndex =
        typeof activeData.index === 'number' ? activeData.index : null;
      if (fromDayId === null || fromIndex === null) return;
      if (fromDayId === target.dayId && fromIndex === target.index) return;
      moveStop(fromDayId, fromIndex, target.dayId, target.index);
    }
  };

  const plannerBody = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-bg-elevated px-3 py-2">
        <h2 className="font-display text-base font-semibold">Planner</h2>
        {!readOnly ? (
          <>
            <input
              value={trip.name}
              onChange={(event) => updateTripMeta({ name: event.target.value })}
              className="min-w-[8rem] flex-1 rounded-lg border border-border bg-bg px-2 py-1 text-sm"
              aria-label="Trip name"
            />
            <label className="inline-flex items-center gap-1 text-xs text-fg-muted">
              Mode
              <select
                value={trip.travelMode}
                onChange={(event) =>
                  setTravelMode(event.target.value as TravelMode)
                }
                className="rounded border border-border bg-bg px-1 py-1 text-sm text-fg"
                aria-label="Travel mode"
              >
                {TRAVEL_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={addDay}
              className="rounded-lg border border-border bg-bg px-2 py-1 text-sm font-medium hover:bg-bg-muted"
            >
              Add day
            </button>
          </>
        ) : (
          <p className="text-sm text-fg-muted">{trip.name}</p>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto p-3 lg:flex-row">
        {showTray && !readOnly ? (
          <div className="w-full shrink-0 lg:w-56">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
              Saved tray
            </h3>
            <SavedPlacesList dragEnabled />
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 gap-3 overflow-x-auto pb-2">
          {trip.days.map((day) => (
            <DayColumn
              key={day.id}
              day={day}
              days={trip.days}
              readOnly={readOnly}
            />
          ))}
        </div>
      </div>
    </div>
  );

  const dndWrapped = (node: ReactNode) => node;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      {renderLayout
        ? renderLayout({ planner: plannerBody, dndWrapped })
        : plannerBody}
      <DragOverlay>
        {activeLabel ? (
          <div className="rounded-lg border border-accent bg-bg-elevated px-3 py-2 text-sm shadow-lg">
            {activeLabel}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
