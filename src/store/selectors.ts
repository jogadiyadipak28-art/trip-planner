import { getPlace, PLACES_BY_ID } from '@/data/places';
import type { Place, Trip, TripDay } from '@/types/trip';
import { useTripStore } from '@/store/tripStore';

export function useAllPlaces(): Place[] {
  const customPlaces = useTripStore((s) => s.customPlaces);
  if (customPlaces.length === 0) {
    return [...PLACES_BY_ID.values()];
  }
  const map = new Map(PLACES_BY_ID);
  for (const place of customPlaces) {
    map.set(place.id, place);
  }
  return [...map.values()];
}

export function usePlaceMap(): ReadonlyMap<string, Place> {
  const customPlaces = useTripStore((s) => s.customPlaces);
  if (customPlaces.length === 0) return PLACES_BY_ID;
  const map = new Map(PLACES_BY_ID);
  for (const place of customPlaces) {
    map.set(place.id, place);
  }
  return map;
}

export function resolvePlace(
  placeId: string,
  customPlaces: Place[] = [],
): Place | undefined {
  return (
    getPlace(placeId) ?? customPlaces.find((place) => place.id === placeId)
  );
}

export function getSavedPlaces(trip: Trip, customPlaces: Place[] = []): Place[] {
  return trip.savedPlaceIds
    .map((id) => resolvePlace(id, customPlaces))
    .filter((place): place is Place => place !== undefined);
}

export function getDayStops(
  day: TripDay,
  customPlaces: Place[] = [],
): Place[] {
  return day.stops
    .map((stop) => resolvePlace(stop.placeId, customPlaces))
    .filter((place): place is Place => place !== undefined);
}

export function useSelectedDay(): TripDay | undefined {
  const trip = useTripStore((s) => s.trip);
  const selectedDayId = useTripStore((s) => s.selectedDayId);
  return trip.days.find((day) => day.id === selectedDayId) ?? trip.days[0];
}
