import { Polyline, Tooltip } from 'react-leaflet';
import type { Place } from '@/types/trip';
import { EstimateBadge } from '@/components/common/EstimateBadge';

interface DayRoutePolylineProps {
  places: Place[];
}

export function DayRoutePolyline({ places }: DayRoutePolylineProps) {
  if (places.length < 2) return null;

  const positions = places.map((place) => [place.lat, place.lng] as [number, number]);

  return (
    <Polyline
      positions={positions}
      pathOptions={{
        color: '#0f6b5c',
        weight: 4,
        opacity: 0.85,
        dashArray: '8 6',
      }}
    >
      <Tooltip sticky>
        <span className="inline-flex items-center gap-1 text-xs">
          Day route <EstimateBadge />
        </span>
      </Tooltip>
    </Polyline>
  );
}
