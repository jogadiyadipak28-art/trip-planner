import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { EmptyState } from '@/components/common/EmptyState';
import { formatMoney } from '@/data/rates';
import { getSavedPlaces } from '@/store/selectors';
import { useTripStore } from '@/store/tripStore';
import { CATEGORY_COLORS, CATEGORY_LABELS, type Place } from '@/types/trip';

interface SavedPlacesListProps {
  dragEnabled?: boolean;
}

function SavedPlaceRow({
  place,
  dragEnabled,
}: {
  place: Place;
  dragEnabled: boolean;
}) {
  const setSelectedPlaceId = useTripStore((s) => s.setSelectedPlaceId);
  const unsavePlace = useTripStore((s) => s.unsavePlace);
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `tray-${place.id}`,
      data: { type: 'tray', placeId: place.id },
      disabled: !dragEnabled,
    });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="flex items-start gap-2 rounded-xl border border-border bg-bg-elevated p-2"
    >
      {dragEnabled ? (
        <button
          type="button"
          className="mt-1 cursor-grab touch-none rounded px-1 text-fg-muted hover:bg-bg-muted active:cursor-grabbing"
          aria-label={`Drag ${place.name}`}
          {...listeners}
          {...attributes}
        >
          ⋮⋮
        </button>
      ) : null}
      <button
        type="button"
        className="min-w-0 flex-1 text-left"
        onClick={() => setSelectedPlaceId(place.id)}
      >
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{ background: CATEGORY_COLORS[place.category] }}
          aria-hidden
        />{' '}
        <span className="font-medium text-fg">{place.name}</span>
        <p className="text-xs text-fg-muted">
          {CATEGORY_LABELS[place.category]} ·{' '}
          {formatMoney(place.costEstimate, place.currency)} estimated
        </p>
      </button>
      <button
        type="button"
        onClick={() => unsavePlace(place.id)}
        className="rounded px-2 py-1 text-xs text-fg-muted hover:bg-bg-muted hover:text-danger"
        aria-label={`Remove ${place.name} from saved`}
      >
        Remove
      </button>
    </li>
  );
}

export function SavedPlacesList({ dragEnabled = true }: SavedPlacesListProps) {
  const trip = useTripStore((s) => s.trip);
  const customPlaces = useTripStore((s) => s.customPlaces);
  const loadSampleTrip = useTripStore((s) => s.loadSampleTrip);
  const places = getSavedPlaces(trip, customPlaces);

  if (places.length === 0) {
    return (
      <EmptyState
        title="No saved places yet"
        description="Tap a pin to save one."
        action={
          <button
            type="button"
            onClick={loadSampleTrip}
            className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-fg"
          >
            Load sample trip
          </button>
        }
      />
    );
  }

  return (
    <ul className="space-y-2">
      {places.map((place) => (
        <SavedPlaceRow
          key={place.id}
          place={place}
          dragEnabled={dragEnabled}
        />
      ))}
    </ul>
  );
}
