import { useEffect, useMemo, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { MarkerClusterGroup } from 'leaflet.markercluster';
import type { Place } from '@/types/trip';
import { createCategoryDivIcon } from '@/components/map/categoryIcon';
import { useTripStore } from '@/store/tripStore';

import 'leaflet.markercluster/dist/MarkerCluster.Default.css';

interface MarkerClusterLayerProps {
  places: Place[];
  readOnly?: boolean;
  onMarkerReady?: (
    group: MarkerClusterGroup,
    markersById: Map<string, L.Marker>,
  ) => void;
}

export function MarkerClusterLayer({
  places,
  onMarkerReady,
}: MarkerClusterLayerProps) {
  const map = useMap();
  const savedPlaceIds = useTripStore((s) => s.trip.savedPlaceIds);
  const selectedPlaceId = useTripStore((s) => s.selectedPlaceId);
  const setSelectedPlaceId = useTripStore((s) => s.setSelectedPlaceId);
  const filters = useTripStore((s) => s.activeCategoryFilters);

  const groupRef = useRef<MarkerClusterGroup | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  const filteredPlaces = useMemo(() => {
    if (filters.length === 0) return places;
    return places.filter((place) => filters.includes(place.category));
  }, [places, filters]);

  // Create / rebuild cluster when the filtered place set changes.
  useEffect(() => {
    const group = new MarkerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 55,
      spiderfyOnMaxZoom: true,
      zoomToBoundsOnClick: true,
      animate: true,
      chunkedLoading: true,
    });

    const markersById = new Map<string, L.Marker>();

    for (const place of filteredPlaces) {
      const marker = L.marker([place.lat, place.lng], {
        icon: createCategoryDivIcon(place.category, {
          selected: place.id === selectedPlaceId,
          saved: savedPlaceIds.includes(place.id),
        }),
        title: place.name,
        keyboard: true,
        alt: `${place.name}, ${place.category}`,
      });

      marker.on('click', () => {
        setSelectedPlaceId(place.id);
      });

      markersById.set(place.id, marker);
      group.addLayer(marker);
    }

    // leaflet.markercluster v2 types diverge slightly from @types/leaflet Layer.
    map.addLayer(group as unknown as L.Layer);
    groupRef.current = group;
    markersRef.current = markersById;
    onMarkerReady?.(group, markersById);

    return () => {
      map.removeLayer(group as unknown as L.Layer);
      group.clearLayers();
      groupRef.current = null;
      markersRef.current = new Map();
    };
    // Intentionally omit selected/saved — icons refresh in a separate effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, filteredPlaces, setSelectedPlaceId, onMarkerReady]);

  // Refresh pin icons when selection or saved set changes without reclustering.
  useEffect(() => {
    for (const [placeId, marker] of markersRef.current) {
      const place = filteredPlaces.find((p) => p.id === placeId);
      if (!place) continue;
      marker.setIcon(
        createCategoryDivIcon(place.category, {
          selected: place.id === selectedPlaceId,
          saved: savedPlaceIds.includes(place.id),
        }),
      );
    }
  }, [filteredPlaces, selectedPlaceId, savedPlaceIds]);

  return null;
}
