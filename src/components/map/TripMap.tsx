import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  ZoomControl,
  useMap,
} from 'react-leaflet';
import type { MarkerClusterGroup } from 'leaflet.markercluster';
import type L from 'leaflet';
import { MarkerClusterLayer } from '@/components/map/MarkerClusterLayer';
import { DayRoutePolyline } from '@/components/map/DayRoutePolyline';
import { PlacePopover } from '@/components/map/PlacePopover';
import { PlaceSearch } from '@/components/map/PlaceSearch';
import { EstimateBadge } from '@/components/common/EstimateBadge';
import { useAllPlaces, resolvePlace, useSelectedDay } from '@/store/selectors';
import { useTripStore } from '@/store/tripStore';
import { useThemeStore, resolveTheme } from '@/store/themeStore';
import { CATEGORIES, CATEGORY_LABELS, CATEGORY_COLORS } from '@/types/trip';
import type { Place } from '@/types/trip';
import { fetchNearbyPlaces } from '@/lib/overpass';
import { fetchWikiPlaces } from '@/lib/wikiplaces';

import 'leaflet/dist/leaflet.css';

// ─────────────────────────────────────────────────────────────────────────────
// FitBounds — lives inside MapContainer so it can call useMap().
// • Fits all places into view once on first load.
// • Flies to flyTarget whenever it changes to a new place (search result).
// ─────────────────────────────────────────────────────────────────────────────
interface FitBoundsProps {
  places: Place[];
  flyTarget: Place | null;
  navTarget: { lat: number; lng: number; id: string } | null;
}

function FitBounds({ places, flyTarget, navTarget }: FitBoundsProps) {
  const map = useMap();
  const fittedRef = useRef(false);
  const prevFlyId = useRef<string | null>(null);

  useEffect(() => {
    if (fittedRef.current || places.length === 0) return;
    if (places.length === 1) {
      map.setView([places[0]!.lat, places[0]!.lng], 14);
    } else {
      const lats = places.map((p) => p.lat);
      const lngs = places.map((p) => p.lng);
      map.fitBounds(
        [[Math.min(...lats), Math.min(...lngs)], [Math.max(...lats), Math.max(...lngs)]],
        { padding: [48, 48], maxZoom: 14 },
      );
    }
    fittedRef.current = true;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places.length]);

  // Fly to a searched venue
  useEffect(() => {
    if (!flyTarget || flyTarget.id === prevFlyId.current) return;
    prevFlyId.current = flyTarget.id;
    map.flyTo([flyTarget.lat, flyTarget.lng], 16, { duration: 1.2 });
  }, [map, flyTarget]);

  // Fly to a searched city/area (zoom out to show surroundings)
  useEffect(() => {
    if (!navTarget || navTarget.id === prevFlyId.current) return;
    prevFlyId.current = navTarget.id;
    map.flyTo([navTarget.lat, navTarget.lng], 12, { duration: 1.2 });
  }, [map, navTarget]);

  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// TripMap
// ─────────────────────────────────────────────────────────────────────────────
interface TripMapProps {
  readOnly?: boolean;
  className?: string;
}

export function TripMap({ readOnly = false, className }: TripMapProps) {
  const places = useAllPlaces();
  const customPlaces = useTripStore((s) => s.customPlaces);
  const trip = useTripStore((s) => s.trip);
  const selectedPlaceId = useTripStore((s) => s.selectedPlaceId);
  const setSelectedPlaceId = useTripStore((s) => s.setSelectedPlaceId);
  const toggleSavedPlace = useTripStore((s) => s.toggleSavedPlace);
  const addStopToDay = useTripStore((s) => s.addStopToDay);
  const upsertCustomPlaces = useTripStore((s) => s.upsertCustomPlaces);
  const filters = useTripStore((s) => s.activeCategoryFilters);
  const toggleCategoryFilter = useTripStore((s) => s.toggleCategoryFilter);
  const setCategoryFilters = useTripStore((s) => s.setCategoryFilters);
  const themeMode = useThemeStore((s) => s.mode);
  const isDark = resolveTheme(themeMode) === 'dark';
  const selectedDay = useSelectedDay();

  const clusterRef = useRef<MarkerClusterGroup | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  // flyTarget tells FitBounds (inside the map) where to fly after a search
  const [flyTarget, setFlyTarget] = useState<Place | null>(null);

  // navTarget: city/area navigation — fly there but no popover, no place upsert
  const [navTarget, setNavTarget] = useState<{ lat: number; lng: number; id: string } | null>(null);

  // Loading state for nearby-search after city navigation
  const [nearbyLoading, setNearbyLoading] = useState(false);

  const selectedPlace = selectedPlaceId
    ? resolvePlace(selectedPlaceId, customPlaces)
    : undefined;

  const dayPlaces = useMemo(() => {
    if (!selectedDay) return [];
    return selectedDay.stops
      .map((stop) => resolvePlace(stop.placeId, customPlaces))
      .filter((place): place is NonNullable<typeof place> => place !== undefined);
  }, [selectedDay, customPlaces]);

  const handleMarkerReady = useCallback(
    (group: MarkerClusterGroup, markersById: Map<string, L.Marker>) => {
      clusterRef.current = group;
      markersRef.current = markersById;
    },
    [],
  );

  const focusPlace = useCallback((placeId: string) => {
    const marker = markersRef.current.get(placeId);
    const group = clusterRef.current;
    if (!marker || !group) return;
    group.zoomToShowLayer(marker, () => {
      marker.openPopup?.();
    });
  }, []);

  useEffect(() => {
    if (!selectedPlaceId) return;
    const timer = window.setTimeout(() => focusPlace(selectedPlaceId), 50);
    return () => window.clearTimeout(timer);
  }, [selectedPlaceId, focusPlace, places, filters]);

  // Called when the user picks a result from the search dropdown
  const handlePlaceSelected = useCallback(
    (place: Place) => {
      upsertCustomPlaces([place]);
      setSelectedPlaceId(place.id);
      setFlyTarget(place);
    },
    [upsertCustomPlaces, setSelectedPlaceId],
  );

  // Called when user picks a city / area — fly there, load from both sources
  const handleNavigate = useCallback(
    (lat: number, lng: number, _name: string) => {
      setSelectedPlaceId(null);
      setNavTarget({ lat, lng, id: `nav-${lat}-${lng}` });
      setNearbyLoading(true);

      // Run Wikipedia (notable landmarks) + Overpass (venues) in parallel
      Promise.allSettled([
        fetchWikiPlaces(lat, lng, 10000, 30),   // Wikipedia: notable sights
        fetchNearbyPlaces(lat, lng, 5000, 25),  // Overpass: restaurants, hotels etc.
      ]).then(([wikiResult, overpassResult]) => {
        const combined: Place[] = [];
        const seen = new Set<string>();

        const addAll = (arr: Place[]) => {
          for (const p of arr) {
            if (!seen.has(p.id)) { seen.add(p.id); combined.push(p); }
          }
        };

        if (wikiResult.status === 'fulfilled') addAll(wikiResult.value);
        if (overpassResult.status === 'fulfilled') addAll(overpassResult.value);

        if (combined.length > 0) upsertCustomPlaces(combined);
      }).finally(() => setNearbyLoading(false));
    },
    [setSelectedPlaceId, upsertCustomPlaces],
  );

  return (
    <div
      className={['relative flex h-full min-h-0 flex-col', className]
        .filter(Boolean)
        .join(' ')}
    >
      {/* ── Toolbar (outside MapContainer — normal React DOM) ── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-bg-elevated px-3 py-2">
        <h2 className="shrink-0 font-display text-base font-semibold">Map</h2>
        <EstimateBadge />

        {/* Search bar — only in edit mode, lives here in the toolbar */}
        {!readOnly && (
          <div className="order-last min-w-0 flex-1 sm:order-none sm:max-w-xs">
            <PlaceSearch
              onPlaceSelected={handlePlaceSelected}
              onNavigate={handleNavigate}
            />
          </div>
        )}

        {/* Loading indicator while fetching nearby places */}
        {nearbyLoading && (
          <span className="flex items-center gap-1.5 text-xs text-fg-muted">
            <svg className="h-3.5 w-3.5 animate-spin text-accent" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"
                strokeDasharray="31.4 62.8" strokeLinecap="round" />
            </svg>
            Loading nearby places…
          </span>
        )}

        {/* Category filter chips */}
        <div
          className="flex flex-wrap gap-1"
          role="group"
          aria-label="Category filters"
        >
          <button
            type="button"
            onClick={() => setCategoryFilters([])}
            className={[
              'rounded-full px-2.5 py-0.5 text-xs font-medium transition',
              filters.length === 0
                ? 'bg-accent text-accent-fg'
                : 'bg-bg-muted text-fg-muted hover:bg-bg-muted/80',
            ].join(' ')}
          >
            All
          </button>
          {CATEGORIES.map((category) => {
            const active = filters.includes(category);
            return (
              <button
                key={category}
                type="button"
                onClick={() => toggleCategoryFilter(category)}
                className={[
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition',
                  active || filters.length === 0
                    ? 'bg-bg text-fg ring-1 ring-border'
                    : 'bg-bg-muted text-fg-muted opacity-50',
                  active ? 'ring-2 ring-accent' : '',
                ].join(' ')}
                aria-pressed={active}
                style={{ borderLeft: `3px solid ${CATEGORY_COLORS[category]}` }}
              >
                {CATEGORY_LABELS[category]}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Map (Leaflet) ── */}
      <div
        className={[
          'relative min-h-0 flex-1',
          isDark ? 'map-tiles-dark' : '',
        ].join(' ')}
      >
        <MapContainer
          center={[39.5, -8.9]}
          zoom={7}
          className="h-full w-full"
          zoomControl={false}
          scrollWheelZoom
          style={{ background: isDark ? '#1a2420' : '#dce8e0' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ZoomControl position="topright" />

          {/* FitBounds uses useMap() — must be inside MapContainer */}
          <FitBounds places={places} flyTarget={flyTarget} navTarget={navTarget} />

          <MarkerClusterLayer
            places={places}
            readOnly={readOnly}
            onMarkerReady={handleMarkerReady}
          />
          <DayRoutePolyline places={dayPlaces} />
        </MapContainer>

        {/* Place detail popover (absolutely positioned over the map) */}
        {selectedPlace ? (
          <PlacePopover
            place={selectedPlace}
            saved={trip.savedPlaceIds.includes(selectedPlace.id)}
            days={trip.days}
            readOnly={readOnly}
            onClose={() => setSelectedPlaceId(null)}
            onToggleSave={() => toggleSavedPlace(selectedPlace.id)}
            onAddToDay={(dayId) => addStopToDay(dayId, selectedPlace.id)}
            onFocusOnMap={() => focusPlace(selectedPlace.id)}
          />
        ) : null}
      </div>
    </div>
  );
}
